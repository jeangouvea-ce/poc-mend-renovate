import express from 'express';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { type RequestListener, type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import type { Config } from './config.ts';
import { log } from './logger.ts';
import { RateLimiter } from './rate-limit.ts';

class HttpError extends Error {
  readonly status: number;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
  }
}

const SECURITY_HEADERS: Record<string, string> = {
  'content-security-policy':
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; " +
    "form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
};

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage, maxBytes: number): Promise<Record<string, unknown>> {
  if (Number(request.headers['content-length'] ?? 0) > maxBytes) throw new HttpError(413, 'body_too_large');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > maxBytes) throw new HttpError(413, 'body_too_large');
    chunks.push(chunk);
  }
  let value: unknown;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'invalid_json');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'invalid_json');
  return value as Record<string, unknown>;
}

  async function serveFile(request: IncomingMessage, response: ServerResponse, pathname: string): Promise<void> {
    let decoded: string;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      throw new HttpError(400, 'bad_path');
    }
    const relative = decoded === '/' ? 'index.html' : decoded.slice(1);
    // Nada de arquivo oculto, mapa de código, byte nulo ou caminho para fora da pasta.
    if (/(^|[\\/])\.|\0|\.map$/i.test(relative)) throw new HttpError(404, 'not_found');
    const file = path.resolve(root, relative);
    const type = MIME[path.extname(file).toLowerCase()];
    if (!file.startsWith(root + path.sep) || !type) throw new HttpError(404, 'not_found');
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) throw new HttpError(404, 'not_found');
    response.writeHead(200, { 'content-type': type, 'content-length': info.size, 'cache-control': 'no-cache' });
    if (request.method === 'HEAD') response.end();
    else createReadStream(file).on('error', () => response.destroy()).pipe(response);
  }

import { DatabaseSync } from 'node:sqlite';
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
const root = path.resolve(import.meta.dirname, '../web');
const digest = (input: string) => createHash('sha256').update(input).digest();

export function createApp(config: Config, file: string): RequestListener {
  const db = new DatabaseSync(file);
  db.exec('CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,done INTEGER NOT NULL)');
  const attempts = new RateLimiter(5, 600000);
  const requests = new RateLimiter(120, 60000);
  let session = '';
  let expires = 0;

  async function route(req: IncomingMessage, res: ServerResponse) {
    const url = req.url ?? '';
    if (req.headers.host !== new URL(config.origin).host) throw new HttpError(403,'host');
    if (req.method === 'GET' && url === '/health') return sendJson(res,200,{ok:true});
    if (req.method === 'GET' && ['/', '/app.js','/style.css'].includes(url))
      return serveFile(req,res,url);

    if (!requests.take('local')) throw new HttpError(429,'limit');
    if (req.method !== 'GET') {
      if (req.headers.origin !== config.origin) throw new HttpError(403,'origin');
      if (req.headers['content-type'] !== 'application/json') throw new HttpError(415,'json_only');
    }
    const cookie = (value:string, age:number) =>
      res.setHeader('Set-Cookie', `ce_tasks=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}`);
    if (url === '/api/login' && req.method === 'POST') {
      if (!attempts.take('local')) throw new HttpError(429,'limit');
      const {password} = await readJson(req,2048);
      if (typeof password !== 'string' || !timingSafeEqual(digest(password),digest(config.password)))
        throw new HttpError(401,'invalid');
      attempts.clear('local');
      session = randomBytes(32).toString('hex');
      expires = Date.now()+3600000;
      cookie(session,3600);
      return sendJson(res,200,{ok:true});
    }
    function authorize() {
      if (!session || Date.now() >= expires || !req.headers.cookie?.split(/;\s*/).includes('ce_tasks='+session))
        throw new HttpError(401,'login_required');
    }
    authorize();
    if (url === '/api/logout' && req.method === 'POST') {
      session = '';
      cookie('',0);
      return sendJson(res,200,{ok:true});
    }
    const match = /^\/api\/tasks(?:\/([1-9]\d{0,14}))?$/.exec(url);
    if (!match) throw new HttpError(404,'missing');
    const id = Number(match[1]);
    if (!id && req.method === 'GET')
      return sendJson(res,200,db.prepare('SELECT * FROM tasks ORDER BY id DESC').all().map(row=>({...row,done:!!row.done})));
    if (id && req.method === 'DELETE') {
      if (!db.prepare('DELETE FROM tasks WHERE id=?').run(id).changes) throw new HttpError(404,'missing');
      return sendJson(res,200,{ok:true});
    }
    if (!(id && req.method === 'PATCH') && req.method !== (id ? 'PUT' : 'POST')) throw new HttpError(405,'method');
    const body = await readJson(req,4096);
    authorize();
    const {title,done} = body;
    const partial = req.method === 'PATCH';
    const hasTitle = Object.hasOwn(body,'title');
    const hasDone = Object.hasOwn(body,'done');
    if (Object.keys(body).length !== (partial ? 1 : 2) ||
        (partial ? !hasTitle && !hasDone : !hasTitle || !hasDone))
      throw new HttpError(400,'invalid');
    const text = typeof title === 'string' ? title.trim() : '';
    if (hasTitle && (typeof title !== 'string' || !text || title.length > 160 || /[\x00-\x1f]/.test(title)))
      throw new HttpError(400,'invalid');
    if (hasDone && typeof done !== 'boolean') throw new HttpError(400,'invalid');
    if (id) {
      const result = db.prepare('UPDATE tasks SET title=COALESCE(?,title),done=COALESCE(?,done) WHERE id=?')
        .run(hasTitle ? text : null,hasDone ? Number(done) : null,id);
      if (!result.changes) throw new HttpError(404,'missing');
    } else {
      if (Number(db.prepare('SELECT count(*) AS n FROM tasks').get()?.n)>=500) throw new HttpError(409,'full');
      db.prepare('INSERT INTO tasks(title,done) VALUES(?,?)').run(text,Number(done));
    }
    sendJson(res,id ? 200 : 201,{ok:true});
  }
  const app = express();
  app.disable('x-powered-by');
  app.disable('query parser');
  app.use((req,res) => {
    const requestId = randomUUID();
    for (const [name,value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name,value);
    res.setHeader('x-request-id',requestId);
    res.on('finish',()=>log('info','request',{requestId,method:req.method,status:res.statusCode}));
    route(req,res).catch(error=>{
      if (res.headersSent) return res.destroy();
      if (!req.complete) res.setHeader('connection','close');
      sendJson(res,error instanceof HttpError ? error.status : 500,{error:error instanceof HttpError ? error.message : 'internal_error'});
    });
  });
  return app;
}

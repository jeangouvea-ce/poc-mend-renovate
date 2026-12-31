import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { createApp } from '../src/server/app.ts';

test('Express por HTTP local com SQLite em memória', async t => {
  const config = { password: randomUUID(), origin: '' };
  const server = createServer(createApp(config, ':memory:'));
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  t.after(() => { server.close(); });
  const address = server.address();
  assert(address && typeof address !== 'string');
  const origin = config.origin = 'http://127.0.0.1:' + address.port;
  for (const path of ['/', '/style.css', '/app.js', '/health']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200);
    assert(!response.headers.has('x-powered-by'));
    assert(response.headers.get('content-security-policy'));
    assert((await response.text()).length > 0);
  }
  let cookie = '';
  const call = (method: string, path: string, body?: unknown) =>
    fetch(origin + '/api/' + path, {
      method, headers: { origin, cookie, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  assert.equal((await call('GET','tasks')).status,401);
  const login = await call('POST','login',{password:config.password});
  assert.equal(login.status,200);
  cookie = login.headers.get('set-cookie')!.split(';')[0]!;
  const task = {title:'Tarefa fictícia',done:false};
  assert.equal((await call('POST','tasks',task)).status,201);
  assert.equal((await call('PATCH','tasks/1',{done:true})).status,200);
  assert.deepEqual(await (await call('GET','tasks')).json(),[{...task,id:1,done:true}]);
  assert.equal((await call('DELETE','tasks/1')).status,200);
  assert.deepEqual(await (await call('GET','tasks')).json(),[]);
  assert.equal((await call('POST','logout')).status,200);
  assert.equal((await call('GET','tasks')).status,401);
});

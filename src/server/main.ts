import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { loadConfig } from './config.ts';
import { createApp } from './app.ts';

const config = loadConfig(process.env);
process.umask(0o077);
mkdirSync('data', {recursive:true});
const server = createServer(createApp(config, "data/tasks.sqlite"));
server.headersTimeout = 10000;
server.requestTimeout = 30000;
server.maxConnections = 100;
server.listen(8080, '127.0.0.1', () => console.info(config.origin));

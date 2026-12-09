import { GoogleGenAI } from '@google/genai';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAPER_FUSION_SYSTEM_PROMPT } from '../constants.ts';
import { createResearchApi } from './api.mjs';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8080);
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const types = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.svg', 'image/svg+xml'], ['.png', 'image/png'],
  ['.json', 'application/json'], ['.pdf', 'application/pdf'],
]);

const api = createResearchApi({
  systemPrompt: PAPER_FUSION_SYSTEM_PROMPT,
  developmentOrigin: process.env.DEVELOPMENT_ORIGIN,
  async generate(parts, config) {
    if (!process.env.GEMINI_API_KEY) throw new Error('Missing server configuration');
    const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const result = await client.models.generateContent({ model: 'gemini-2.5-flash', contents: { parts }, config });
    return result.text;
  },
});

async function serve(request, response) {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (pathname.startsWith('/api/')) return api(request, response);

  const filename = path.resolve(dist, `.${pathname === '/' ? '/index.html' : decodeURIComponent(pathname)}`);
  const info = filename.startsWith(dist) && await stat(filename).catch(() => null);
  if (!['GET', 'HEAD'].includes(request.method) || !info?.isFile()) {
    response.writeHead(404).end('Not found');
    return;
  }

  response.writeHead(200, { 'content-type': types.get(path.extname(filename)) || 'application/octet-stream' });
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  createReadStream(filename).on('error', () => response.destroy()).pipe(response);
}

createServer((request, response) => {
  serve(request, response).catch(() => {
    response.writeHead(400).end('Invalid request');
  });
}).listen(port, host, () => console.log(`Research Buddy listening at http://${host}:${port}`));

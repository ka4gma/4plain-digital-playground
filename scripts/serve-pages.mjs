// Servidor local que imita o GitHub Pages para conferir o build estático (`out/`) antes de publicar:
// serve sob um prefixo (BASE_PATH), resolve `/privacidade` → `privacidade.html`, `/` → `index.html` e responde 404.html com status 404.
// Uso: node scripts/serve-pages.mjs [porta]  (env BASE_PATH, padrão /4plain-digital-playground)
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const port = Number(process.argv[2] ?? 3103);
const base = (process.env.BASE_PATH ?? '/4plain-digital-playground').replace(/\/+$/, '');
const root = path.resolve('out');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  let rel = decodeURIComponent(url.pathname);
  const send = (file, status = 200) => {
    res.writeHead(status, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  };
  if (rel !== base && !rel.startsWith(`${base}/`)) return send(path.join(root, '404.html'), 404);
  rel = rel.slice(base.length) || '/';
  const target = path.join(root, rel);
  if (!target.startsWith(root)) return send(path.join(root, '404.html'), 404);
  const tryFiles = [target, `${target}.html`, path.join(target, 'index.html')];
  for (const f of tryFiles) if (existsSync(f) && statSync(f).isFile()) return send(f);
  return send(path.join(root, '404.html'), 404);
}).listen(port, '127.0.0.1', () => console.log(`pages-sim em http://127.0.0.1:${port}${base}/`));

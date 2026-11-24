import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const root=path.dirname(new URL(import.meta.url).pathname.replace(/^\//,''));
http.createServer((q,s)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,b)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'Content-Type':f.endsWith('.jpg')?'image/jpeg':'text/html; charset=utf-8'});s.end(b);});}).listen(5599,'127.0.0.1');

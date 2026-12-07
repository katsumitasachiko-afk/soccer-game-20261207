// A local-only development server. Node's standard library is the only dependency.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./game/', import.meta.url));
const option = process.argv.indexOf('--port');
const port = option < 0 ? 8080 : Number(process.argv[option + 1]);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port.');
const mime: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg' };

createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
    const target = resolve(root, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    if (!target.startsWith(root.endsWith(sep) ? root : root + sep)) { res.writeHead(403).end(); return; }
    if (!statSync(target).isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': (mime[extname(target)] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    createReadStream(target).pipe(res);
  } catch { res.writeHead(404).end('File not found'); }
}).listen(port, '127.0.0.1', () => console.log(`ROOFLIGHT RALLY at http://127.0.0.1:${port}`));

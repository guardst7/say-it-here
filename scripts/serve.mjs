import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('../dist/', import.meta.url)));
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
};

export async function serve(port = 0, basePath = '/', directory = root) {
  const assetRoot = resolve(directory);
  const server = createServer(async (request, response) => {
    try {
      if (!['GET', 'HEAD'].includes(request.method)) {
        response.writeHead(405, { Allow: 'GET, HEAD' }).end();
        return;
      }
      const url = new URL(request.url, 'http://localhost');
      const decoded = decodeURIComponent(url.pathname);
      if (!decoded.startsWith(basePath)) { response.writeHead(404).end(); return; }
      const assetPath = '/' + decoded.slice(basePath.length);
      const filename = resolve(assetRoot, '.' + (assetPath === '/' ? '/index.html' : assetPath));
      if (!filename.startsWith(assetRoot + sep)) { response.writeHead(404).end(); return; }
      const asset = await stat(filename);
      if (!asset.isFile() || !mime[extname(filename)]) { response.writeHead(404).end(); return; }
      response.writeHead(200, {
        'Content-Type': mime[extname(filename)],
        'Content-Length': asset.size,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
      });
      if (request.method === 'HEAD') response.end();
      else createReadStream(filename).on('error', () => response.destroy()).pipe(response);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolveListen);
  });
  return { server, origin: 'http://127.0.0.1:' + server.address().port };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const { origin } = await serve(Number(process.env.PORT || 4173));
  console.log('Say It Here local preview: ' + origin);
}

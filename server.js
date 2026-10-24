import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC_DIR = fileURLToPath(new URL('./public/', import.meta.url));

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

/**
 * Maps a request URL to a file inside PUBLIC_DIR, or null if it escapes it.
 */
export function resolvePublicPath(urlPath) {
  const pathname = decodeURIComponent(urlPath.split('?')[0]);
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = normalize(join(PUBLIC_DIR, relative));
  return filePath.startsWith(PUBLIC_DIR) ? filePath : null;
}

function send(res, status, body, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': contentType });
  res.end(body);
}

export async function handleRequest(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'Method Not Allowed');
    return;
  }
  let filePath;
  try {
    filePath = resolvePublicPath(req.url ?? '/');
  } catch {
    send(res, 400, 'Bad Request');
    return;
  }
  if (!filePath) {
    send(res, 403, 'Forbidden');
    return;
  }
  try {
    const content = await readFile(filePath);
    const type = MIME_TYPES[extname(filePath)] ?? 'application/octet-stream';
    send(res, 200, req.method === 'HEAD' ? undefined : content, type);
  } catch {
    send(res, 404, 'Not Found');
  }
}

export function startServer(port, host) {
  const server = createServer((req, res) => {
    handleRequest(req, res).catch(() => send(res, 500, 'Internal Server Error'));
  });
  server.listen(port, host, () => {
    console.log(`neon-drop running at http://${host}:${port}/`);
  });
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  startServer(Number(process.env.PORT) || 3000, process.env.HOST || '0.0.0.0');
}

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { resolvePublicPath, startServer } from '../server.js';

let server;
let base;

before(async () => {
  server = startServer(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

test('serves the game page with security headers', async () => {
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.ok(res.headers.get('content-security-policy'));
  assert.match(await res.text(), /NEON DROP/);
});

test('serves scripts with the right type', async () => {
  const res = await fetch(`${base}/tetris.js?v=1`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /javascript/);
});

test('answers HEAD without a body', async () => {
  const res = await fetch(`${base}/style.css`, { method: 'HEAD' });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), '');
});

test('rejects unknown files, bad encodings and other methods', async () => {
  assert.equal((await fetch(`${base}/missing.js`)).status, 404);
  assert.equal((await fetch(`${base}/%E0%A4%A`)).status, 400);
  assert.equal((await fetch(`${base}/`, { method: 'POST' })).status, 405);
});

test('blocks path traversal', () => {
  assert.equal(resolvePublicPath('/../server.js'), null);
  assert.equal(resolvePublicPath('/%2e%2e/package.json'), null);
  assert.ok(resolvePublicPath('/index.html').endsWith('index.html'));
});

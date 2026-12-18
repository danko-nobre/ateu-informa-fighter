// Tests for server.js: routing, content types, caching and path safety.
// Run with: npm run test:server
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

let server, port;

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
    s.on('error', reject);
  });
}

// Sends the path exactly as given (no URL normalization), like a raw client would.
function get(urlPath, headers = {}) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: urlPath, headers }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
    }).on('error', reject);
  });
}

before(async () => {
  port = await freePort();
  server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), K_SERVICE: '' },
    stdio: ['ignore', 'pipe', 'inherit']
  });
  // Wait for the "listening" log line
  await new Promise((resolve, reject) => {
    server.stdout.on('data', d => { if (d.toString().includes('listening')) resolve(); });
    server.on('exit', code => reject(new Error(`server exited with code ${code}`)));
  });
});

after(() => server.kill());

test('GET /healthz answers ok', async () => {
  const res = await get('/healthz');
  assert.equal(res.status, 200);
  assert.equal(res.body, 'ok');
});

test('GET / serves the game page, revalidated on every visit', async () => {
  const res = await get('/');
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'text/html; charset=utf-8');
  assert.equal(res.headers['cache-control'], 'no-cache');
  assert.match(res.headers.etag, /^"[\w-]+"$/);
  assert.match(res.body, /<canvas id="gameCanvas"/);
});

test('a matching If-None-Match gets 304 with no body', async () => {
  const { headers } = await get('/');
  const res = await get('/', { 'If-None-Match': headers.etag });
  assert.equal(res.status, 304);
  assert.equal(res.body, '');
  assert.equal(res.headers.etag, headers.etag);
});

test('a stale If-None-Match gets the full file', async () => {
  const res = await get('/', { 'If-None-Match': '"something-else"' });
  assert.equal(res.status, 200);
  assert.ok(res.body.length > 0);
});

test('assets with ?v= are cached for a year', async () => {
  const res = await get('/logo.png?v=7');
  assert.equal(res.status, 200);
  assert.equal(res.headers['cache-control'], 'public, max-age=31536000, immutable');
});

test('assets without ?v= are revalidated', async () => {
  const res = await get('/css/tailwind.css');
  assert.equal(res.status, 200);
  assert.equal(res.headers['cache-control'], 'no-cache');
});

test('HTML is never cached long, even with ?v=', async () => {
  const res = await get('/index.html?v=3');
  assert.equal(res.headers['cache-control'], 'no-cache');
});

test('files get the right content type', async () => {
  const cases = {
    '/css/base.css': 'text/css; charset=utf-8',
    '/js/main.js': 'application/javascript; charset=utf-8',
    '/logo.png': 'image/png',
    '/stages/praca_vermelha/background.jpg': 'image/jpeg',
    '/audio/announcer/round_um.mp3': 'audio/mpeg'
  };
  for (const [url, type] of Object.entries(cases)) {
    const res = await get(url);
    assert.equal(res.status, 200, url);
    assert.equal(res.headers['content-type'], type, url);
  }
});

test('unknown paths are 404', async () => {
  assert.equal((await get('/nope.png')).status, 404);
  assert.equal((await get('/sprites/fighters/nobody.png')).status, 404);
});

test('paths cannot escape public/', async () => {
  for (const url of ['/../server.js', '/../../etc/passwd', '/sprites/../../server.js', '/%2e%2e/server.js', '/..%2fserver.js']) {
    const res = await get(url);
    assert.equal(res.status, 404, url);
    assert.doesNotMatch(res.body, /createServer/, url);
  }
});

test('byte ranges are served with 206, for streaming audio', async () => {
  const full = await get('/css/base.css');
  assert.equal(full.headers['accept-ranges'], 'bytes');
  const size = Buffer.byteLength(full.body);

  const first = await get('/css/base.css', { Range: 'bytes=0-9' });
  assert.equal(first.status, 206);
  assert.equal(first.headers['content-range'], `bytes 0-9/${size}`);
  assert.equal(first.body, full.body.slice(0, 10));

  const open = await get('/css/base.css', { Range: 'bytes=10-' });
  assert.equal(open.status, 206);
  assert.equal(open.body, full.body.slice(10));

  const last = await get('/css/base.css', { Range: 'bytes=-5' });
  assert.equal(last.status, 206);
  assert.equal(last.body, full.body.slice(-5));
});

test('a range past the end of the file is 416', async () => {
  const res = await get('/css/base.css', { Range: 'bytes=999999999-' });
  assert.equal(res.status, 416);
  assert.match(res.headers['content-range'], /^bytes \*\/\d+$/);
});

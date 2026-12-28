import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const DIST_ASSETS_DIR = path.join(ROOT_DIR, "apps", "game", "dist", "assets");

let server;
let port;

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer().listen(0, "127.0.0.1", () => {
      const addr = s.address();
      const chosen = typeof addr === "object" && addr ? addr.port : 0;
      s.close(() => resolve(chosen));
    });
    s.on("error", reject);
  });
}

function get(urlPath, headers = {}) {
  return new Promise((resolve, reject) => {
    http
      .get({ host: "127.0.0.1", port, path: urlPath, headers }, (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () =>
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString(),
          }),
        );
      })
      .on("error", reject);
  });
}

before(async () => {
  port = await freePort();
  server = spawn(process.execPath, [path.join(ROOT_DIR, "server", "index.mjs")], {
    env: { ...process.env, PORT: String(port), K_SERVICE: "" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await new Promise((resolve, reject) => {
    server.stdout.on("data", (d) => {
      if (d.toString().includes("listening")) resolve();
    });
    server.on("exit", (code) => reject(new Error(`server exited with code ${code}`)));
  });
});

after(() => server.kill());

test("GET /healthz answers ok", async () => {
  const res = await get("/healthz");
  assert.equal(res.status, 200);
  assert.equal(res.body, "ok");
});

test("GET / serves the game page, revalidated on every visit", async () => {
  const res = await get("/");
  assert.equal(res.status, 200);
  assert.equal(res.headers["content-type"], "text/html; charset=utf-8");
  assert.equal(res.headers["cache-control"], "no-cache");
  assert.match(res.headers.etag, /^"[\w-]+"$/);
  assert.match(res.body, /<div id="root"><\/div>/);
});

test("a matching If-None-Match gets 304 with no body", async () => {
  const { headers } = await get("/");
  const res = await get("/", { "If-None-Match": headers.etag });
  assert.equal(res.status, 304);
  assert.equal(res.body, "");
  assert.equal(res.headers.etag, headers.etag);
});

test("a stale If-None-Match gets the full file", async () => {
  const res = await get("/", { "If-None-Match": '"something-else"' });
  assert.equal(res.status, 200);
  assert.ok(res.body.length > 0);
});

test("assets with ?v= are cached for a year", async () => {
  const res = await get("/logo.png?v=7");
  assert.equal(res.status, 200);
  assert.equal(res.headers["cache-control"], "public, max-age=31536000, immutable");
});

test("Vite hashed assets under /assets/ are cached for a year", async () => {
  const jsFile = fs.readdirSync(DIST_ASSETS_DIR).find((f) => f.endsWith(".js"));
  assert.ok(jsFile, "expected a built JS asset in dist/assets");
  const res = await get(`/assets/${jsFile}`);
  assert.equal(res.status, 200);
  assert.equal(res.headers["cache-control"], "public, max-age=31536000, immutable");
});

test("assets without ?v= outside /assets/ are revalidated", async () => {
  const res = await get("/logo.png");
  assert.equal(res.status, 200);
  assert.equal(res.headers["cache-control"], "no-cache");
});

test("HTML is never cached long, even with ?v=", async () => {
  const res = await get("/index.html?v=3");
  assert.equal(res.headers["cache-control"], "no-cache");
});

test("files get the right content type", async () => {
  const cssFile = fs.readdirSync(DIST_ASSETS_DIR).find((f) => f.endsWith(".css"));
  const jsFile = fs.readdirSync(DIST_ASSETS_DIR).find((f) => f.endsWith(".js"));
  const cases = {
    [`/assets/${cssFile}`]: "text/css; charset=utf-8",
    [`/assets/${jsFile}`]: "application/javascript; charset=utf-8",
    "/logo.png": "image/png",
    "/sprites/fighters/pedro.webp": "image/webp",
    "/stages/praca_vermelha/background.webp": "image/webp",
    "/audio/announcer/round_um.mp3": "audio/mpeg",
  };
  for (const [url, type] of Object.entries(cases)) {
    const res = await get(url);
    assert.equal(res.status, 200, url);
    assert.equal(res.headers["content-type"], type, url);
  }
});

test("unknown paths are 404", async () => {
  assert.equal((await get("/nope.png")).status, 404);
  assert.equal((await get("/sprites/fighters/nobody.png")).status, 404);
});

test("paths cannot escape dist/", async () => {
  for (const url of [
    "/../server/index.mjs",
    "/../../etc/passwd",
    "/sprites/../../server/index.mjs",
    "/%2e%2e/server/index.mjs",
    "/..%2fserver/index.mjs",
  ]) {
    const res = await get(url);
    assert.equal(res.status, 404, url);
    assert.doesNotMatch(res.body, /createServer/, url);
  }
});

test("byte ranges are served with 206, for streaming audio", async () => {
  const cssFile = fs.readdirSync(DIST_ASSETS_DIR).find((f) => f.endsWith(".css"));
  const target = `/assets/${cssFile}`;
  const full = await get(target);
  assert.equal(full.headers["accept-ranges"], "bytes");
  const size = Buffer.byteLength(full.body);

  const first = await get(target, { Range: "bytes=0-9" });
  assert.equal(first.status, 206);
  assert.equal(first.headers["content-range"], `bytes 0-9/${size}`);
  assert.equal(first.body, full.body.slice(0, 10));

  const open = await get(target, { Range: "bytes=10-" });
  assert.equal(open.status, 206);
  assert.equal(open.body, full.body.slice(10));

  const last = await get(target, { Range: "bytes=-5" });
  assert.equal(last.status, 206);
  assert.equal(last.body, full.body.slice(-5));
});

test("a range past the end of the file is 416", async () => {
  const cssFile = fs.readdirSync(DIST_ASSETS_DIR).find((f) => f.endsWith(".css"));
  const res = await get(`/assets/${cssFile}`, { Range: "bytes=999999999-" });
  assert.equal(res.status, 416);
  assert.match(res.headers["content-range"], /^bytes \*\/\d+$/);
});

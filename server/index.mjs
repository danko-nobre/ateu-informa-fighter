import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST_DIR = path.join(ROOT_DIR, "apps", "game", "dist");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
};

function resolveFilePath(urlPath) {
  if (urlPath === "/" || urlPath === "/index.html") {
    return path.join(DIST_DIR, "index.html");
  }
  const normalized = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, "");
  const resolved = path.resolve(DIST_DIR, normalized.replace(/^[/\\]+/, ""));
  if (!resolved.startsWith(DIST_DIR + path.sep) && resolved !== DIST_DIR) {
    return null;
  }
  return resolved;
}

function isImmutableAsset(urlPath, query, ext) {
  if (ext === ".html") return false;
  return urlPath.startsWith("/assets/") || /(^|&)v=/.test(query);
}

const server = http.createServer((req, res) => {
  const [urlPath = "/", query = ""] = (req.url || "/").split("?");

  if (urlPath === "/healthz") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("ok");
    return;
  }

  const filePath = resolveFilePath(urlPath);
  if (!filePath) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const etag = '"' + crypto.createHash("sha1").update(data).digest("base64url") + '"';
    const headers = {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": isImmutableAsset(urlPath, query, ext)
        ? "public, max-age=31536000, immutable"
        : "no-cache",
      ETag: etag,
      "Accept-Ranges": "bytes",
    };

    if (req.headers["if-none-match"] === etag) {
      res.writeHead(304, headers);
      res.end();
      return;
    }

    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
    if (range && (range[1] || range[2])) {
      const size = data.length;
      let start;
      let end;
      if (range[1]) {
        start = Number(range[1]);
        end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      } else {
        start = Math.max(0, size - Number(range[2]));
        end = size - 1;
      }
      if (start >= size || start > end) {
        res.writeHead(416, { ...headers, "Content-Range": `bytes */${size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        ...headers,
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Length": end - start + 1,
      });
      res.end(data.subarray(start, end + 1));
      return;
    }

    res.writeHead(200, { ...headers, "Content-Length": data.length });
    res.end(data);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Ateu Informa Fighter II listening on http://${HOST}:${PORT}`);
});

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { Plugin } from "vite";

const WEBP_PREFIXES = ["sprites/fighters/", "sprites/fx/", "stages/"] as const;
const WEBP_EXACT = new Set<string>(["sprites/portraits.png"]);
const JPEG_PREFIXES = ["stages/"] as const;
const STAGE_BG_PATTERN = /^stages\/([^/]+)\/background\.(png|jpe?g|webp)$/i;
const STAGE_BG_URL_PATTERN = /^\/stages\/([^/]+)\/background\.webp$/i;
const STAGE_BG_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"] as const;

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

const WEBP_OPTIONS = {
  quality: 90,
  alphaQuality: 96,
  effort: 4,
} as const;

const STAGE_BG_WEBP_OPTIONS = {
  quality: 86,
  effort: 4,
} as const;

const JPEG_OPTIONS = {
  quality: 84,
  mozjpeg: true,
} as const;

function walkFiles(dir: string, baseDir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, baseDir));
    } else {
      results.push(path.relative(baseDir, full).replaceAll("\\", "/"));
    }
  }
  return results;
}

function findStageBackgroundSource(
  publicDir: string,
  stageFolder: string,
): { filePath: string; ext: string } | null {
  for (const ext of STAGE_BG_EXTENSIONS) {
    const candidate = path.join(publicDir, "stages", stageFolder, `background${ext}`);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return { filePath: candidate, ext };
    }
  }
  return null;
}

function shouldConvertToWebp(relPath: string): boolean {
  const lower = relPath.toLowerCase();
  if (!lower.endsWith(".png")) return false;
  if (WEBP_EXACT.has(lower)) return true;
  return WEBP_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

function shouldOptimizeJpeg(relPath: string): boolean {
  const lower = relPath.toLowerCase();
  if (!lower.endsWith(".jpg") && !lower.endsWith(".jpeg")) return false;
  return JPEG_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

export function optimizePublicAssets(): Plugin {
  let isBuild = false;
  let resolvedBase = "/";
  let resolvedOutDir = "";
  let resolvedPublicDir = "";

  return {
    name: "optimize-public-assets",
    config(_userConfig, env) {
      if (env.command !== "build") return undefined;
      return {
        build: {
          copyPublicDir: false,
        },
      };
    },
    configResolved(config) {
      isBuild = config.command === "build";
      resolvedBase = config.base.endsWith("/") ? config.base.slice(0, -1) : config.base;
      resolvedOutDir = path.resolve(config.root, config.build.outDir);
      resolvedPublicDir = config.publicDir ? path.resolve(config.root, config.publicDir) : "";
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || !resolvedPublicDir) {
          next();
          return;
        }
        const rawPath = req.url.split("?")[0] ?? "";
        const relUrl =
          resolvedBase && rawPath.startsWith(resolvedBase)
            ? rawPath.slice(resolvedBase.length)
            : rawPath;
        const match = STAGE_BG_URL_PATTERN.exec(relUrl);
        if (!match?.[1]) {
          next();
          return;
        }
        const found = findStageBackgroundSource(resolvedPublicDir, match[1]);
        if (!found) {
          next();
          return;
        }
        res.statusCode = 200;
        res.setHeader("Content-Type", MIME_BY_EXT[found.ext] ?? "application/octet-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.end(fs.readFileSync(found.filePath));
      });
    },
    async closeBundle() {
      if (!isBuild || !resolvedOutDir || !resolvedPublicDir || !fs.existsSync(resolvedPublicDir)) {
        return;
      }

      const relFiles = walkFiles(resolvedPublicDir, resolvedPublicDir);
      const handledStageFolders = new Set<string>();
      let optimizedCount = 0;
      let totalBefore = 0;
      let totalAfter = 0;

      await Promise.all(
        relFiles.map(async (relPath) => {
          const srcPath = path.join(resolvedPublicDir, relPath);
          const stageBgMatch = STAGE_BG_PATTERN.exec(relPath);

          if (stageBgMatch?.[1]) {
            const folder = stageBgMatch[1];
            if (handledStageFolders.has(folder)) return;
            handledStageFolders.add(folder);

            const preferred = findStageBackgroundSource(resolvedPublicDir, folder);
            if (!preferred) return;

            const webpDst = path.join(resolvedOutDir, "stages", folder, "background.webp");
            fs.mkdirSync(path.dirname(webpDst), { recursive: true });
            const raw = fs.readFileSync(preferred.filePath);
            if (preferred.ext === ".webp") {
              const optimized = await sharp(raw).webp(STAGE_BG_WEBP_OPTIONS).toBuffer();
              const chosen = optimized.length < raw.length ? optimized : raw;
              fs.writeFileSync(webpDst, chosen);
              totalBefore += raw.length;
              totalAfter += chosen.length;
            } else {
              await sharp(raw).webp(STAGE_BG_WEBP_OPTIONS).toFile(webpDst);
              totalBefore += raw.length;
              totalAfter += fs.statSync(webpDst).size;
            }
            optimizedCount++;
            return;
          }

          const dstPath = path.join(resolvedOutDir, relPath);
          fs.mkdirSync(path.dirname(dstPath), { recursive: true });

          if (shouldConvertToWebp(relPath)) {
            const before = fs.statSync(srcPath).size;
            const webpDst = dstPath.replace(/\.png$/i, ".webp");
            await sharp(srcPath).webp(WEBP_OPTIONS).toFile(webpDst);
            const after = fs.statSync(webpDst).size;
            optimizedCount++;
            totalBefore += before;
            totalAfter += after;
            return;
          }

          if (shouldOptimizeJpeg(relPath)) {
            const raw = fs.readFileSync(srcPath);
            const optimized = await sharp(raw).jpeg(JPEG_OPTIONS).toBuffer();
            const chosen = optimized.length < raw.length ? optimized : raw;
            fs.writeFileSync(dstPath, chosen);
            optimizedCount++;
            totalBefore += raw.length;
            totalAfter += chosen.length;
            return;
          }

          fs.copyFileSync(srcPath, dstPath);
        }),
      );

      if (optimizedCount > 0 && totalBefore > 0) {
        const beforeMb = (totalBefore / (1024 * 1024)).toFixed(2);
        const afterMb = (totalAfter / (1024 * 1024)).toFixed(2);
        const savedPct = Math.round(((totalBefore - totalAfter) / totalBefore) * 100);
        console.log(
          `[optimize-assets] ${optimizedCount} assets in dist: ${beforeMb} MB -> ${afterMb} MB (-${savedPct}%)`,
        );
      }
    },
  };
}

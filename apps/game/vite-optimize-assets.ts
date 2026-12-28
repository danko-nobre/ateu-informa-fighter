import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { Plugin } from "vite";

const WEBP_PREFIXES = ["sprites/fighters/", "sprites/fx/"] as const;
const WEBP_EXACT = new Set<string>([
  "sprites/portraits.png",
  "stages/vale_do_nilo/pescador_cameo.png",
]);
const JPEG_PREFIXES = ["stages/"] as const;

const WEBP_OPTIONS = {
  quality: 90,
  alphaQuality: 96,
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
  let resolvedOutDir = "";
  let resolvedPublicDir = "";

  return {
    name: "optimize-public-assets",
    apply: "build",
    config() {
      return {
        build: {
          copyPublicDir: false,
        },
      };
    },
    configResolved(config) {
      resolvedOutDir = path.resolve(config.root, config.build.outDir);
      resolvedPublicDir = config.publicDir ? path.resolve(config.root, config.publicDir) : "";
    },
    async closeBundle() {
      if (!resolvedOutDir || !resolvedPublicDir || !fs.existsSync(resolvedPublicDir)) return;

      const relFiles = walkFiles(resolvedPublicDir, resolvedPublicDir);
      let optimizedCount = 0;
      let totalBefore = 0;
      let totalAfter = 0;

      await Promise.all(
        relFiles.map(async (relPath) => {
          const srcPath = path.join(resolvedPublicDir, relPath);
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

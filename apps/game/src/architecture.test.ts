import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url));

function listSourceFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listSourceFiles(full));
    } else if (
      (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) &&
      !entry.name.endsWith(".test.ts")
    ) {
      results.push(full);
    }
  }
  return results;
}

function readImports(filePath: string): string[] {
  const source = fs.readFileSync(filePath, "utf8");
  const matches = [
    ...source.matchAll(/^\s*import\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/gm),
  ];
  return matches.map((m) => m[1] ?? "");
}

function rel(filePath: string): string {
  return path.relative(SRC_DIR, filePath).replaceAll("\\", "/");
}

describe("architecture boundaries", () => {
  it("keeps src/game pure (no DOM, Solid, render, platform, app, setTimeout or Math.random)", () => {
    const files = listSourceFiles(path.join(SRC_DIR, "game"));
    const violations: string[] = [];

    for (const file of files) {
      const source = fs.readFileSync(file, "utf8");
      const imports = readImports(file);
      for (const spec of imports) {
        if (
          spec.startsWith("solid-js") ||
          spec.includes("/ui/") ||
          spec.includes("/render/") ||
          spec.includes("/platform/") ||
          spec.includes("/app/")
        ) {
          violations.push(`${rel(file)} imports forbidden module "${spec}"`);
        }
      }
      if (/\b(window|document|localStorage|AudioContext|setTimeout|setInterval)\b/.test(source)) {
        violations.push(`${rel(file)} references browser/timer global`);
      }
      if (/\bMath\.random\b/.test(source)) {
        violations.push(`${rel(file)} calls Math.random directly instead of injected rng`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps src/render independent of Solid, UI, app wiring, DOM globals and Math.random", () => {
    const files = listSourceFiles(path.join(SRC_DIR, "render"));
    const violations: string[] = [];

    for (const file of files) {
      const source = fs.readFileSync(file, "utf8");
      for (const spec of readImports(file)) {
        if (spec.startsWith("solid-js") || spec.includes("/ui/") || spec.includes("/app/")) {
          violations.push(`${rel(file)} imports forbidden module "${spec}"`);
        }
      }
      if (/\b(window|document|localStorage|Math\.random)\b/.test(source)) {
        violations.push(`${rel(file)} accesses browser global or Math.random directly`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps src/ui independent of src/render", () => {
    const files = listSourceFiles(path.join(SRC_DIR, "ui"));
    const violations: string[] = [];

    for (const file of files) {
      for (const spec of readImports(file)) {
        if (spec.includes("/render/")) {
          violations.push(`${rel(file)} imports render module "${spec}"`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("isolates browser audio APIs inside src/platform/audio", () => {
    const files = listSourceFiles(SRC_DIR);
    const violations: string[] = [];

    for (const file of files) {
      const relative = rel(file);
      if (relative.startsWith("platform/audio/")) continue;
      const source = fs.readFileSync(file, "utf8");
      if (/\bnew\s+(?:Audio|AudioContext|OfflineAudioContext)\b/.test(source)) {
        violations.push(`${relative} instantiates browser audio API outside platform/audio/`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("isolates localStorage inside src/platform/storage.ts", () => {
    const files = listSourceFiles(SRC_DIR);
    const violations: string[] = [];

    for (const file of files) {
      const relative = rel(file);
      if (relative === "platform/storage.ts") continue;
      const source = fs.readFileSync(file, "utf8");
      if (/\blocalStorage\b/.test(source)) {
        violations.push(`${relative} accesses localStorage outside platform/storage.ts`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("forbids citing specs/ inside src/", () => {
    const files = listSourceFiles(SRC_DIR);
    const violations: string[] = [];

    for (const file of files) {
      const source = fs.readFileSync(file, "utf8");
      if (/\bspecs\//.test(source)) {
        violations.push(`${rel(file)} cites specs/`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps apps/game independent of apps/lab", () => {
    const files = listSourceFiles(SRC_DIR);
    const violations: string[] = [];

    for (const file of files) {
      for (const spec of readImports(file)) {
        if (spec.includes("@ateu-informa-fighter/lab") || spec.includes("/lab/")) {
          violations.push(`${rel(file)} imports lab module "${spec}"`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});

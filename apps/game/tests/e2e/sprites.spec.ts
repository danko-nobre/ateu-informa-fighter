import { expect, test } from "./fixtures";

interface CellAudit {
  cellIndex: number;
  opaquePixels: number;
  borderLeakPixels: number;
  minY: number;
  maxY: number;
  height: number;
  edgePixels: number;
  smoothAlphaEdgePixels: number;
  greenSpillPixels: number;
  magentaSpillPixels: number;
}

interface SheetAudit {
  key: string;
  width: number;
  height: number;
  cellSize: number;
  cells: CellAudit[];
}

const STANDING_GROUND_CELLS = [0, 1, 2, 3, 6, 8, 9, 11, 15] as const;
const AIRBORNE_CELLS = [4, 5] as const;

test("all fighter spritesheets pass standardized 4x4 quality, alignment, anti-alias and chroma-spill checks", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(() => window.__game?.loadAllSprites());

  const canvasImageRendering = await page
    .locator("#gameCanvas")
    .evaluate((el) => getComputedStyle(el).imageRendering);
  expect(canvasImageRendering).not.toBe("pixelated");

  const audits = await page.evaluate((): SheetAudit[] => {
    const sprites = window.__game?.sprites ?? {};
    const results: SheetAudit[] = [];

    for (const [key, img] of Object.entries(sprites)) {
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      const cellSize = Math.floor(width / 4);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx || cellSize <= 0) continue;
      ctx.drawImage(img, 0, 0);

      const cells: CellAudit[] = [];

      for (let idx = 0; idx < 16; idx++) {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const data = ctx.getImageData(col * cellSize, row * cellSize, cellSize, cellSize).data;

        let opaquePixels = 0;
        let borderLeakPixels = 0;
        let minY = cellSize;
        let maxY = -1;
        let edgePixels = 0;
        let smoothAlphaEdgePixels = 0;
        let greenSpillPixels = 0;
        let magentaSpillPixels = 0;

        for (let y = 0; y < cellSize; y++) {
          for (let x = 0; x < cellSize; x++) {
            const o = (y * cellSize + x) * 4;
            const r = data[o] ?? 0;
            const g = data[o + 1] ?? 0;
            const b = data[o + 2] ?? 0;
            const a = data[o + 3] ?? 0;

            if (a > 40) {
              opaquePixels++;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              if (
                (col > 0 && x === 0) ||
                (col < 3 && x === cellSize - 1) ||
                (row > 0 && y === 0) ||
                (row < 3 && y === cellSize - 1)
              ) {
                borderLeakPixels++;
              }
            }

            if (a < 16) continue;

            const touchesTransparent =
              (x > 0 && (data[o - 4 + 3] ?? 0) < 16) ||
              (x < cellSize - 1 && (data[o + 4 + 3] ?? 0) < 16) ||
              (y > 0 && (data[o - cellSize * 4 + 3] ?? 0) < 16) ||
              (y < cellSize - 1 && (data[o + cellSize * 4 + 3] ?? 0) < 16);

            if (touchesTransparent) {
              edgePixels++;
              if (a <= 239) smoothAlphaEdgePixels++;

              if (a >= 40) {
                const maxRB = r > b ? r : b;
                const minRB = r < b ? r : b;
                if (g - maxRB > 48 && g > 110) greenSpillPixels++;
                if (minRB - g > 48 && r > 110 && b > 110) magentaSpillPixels++;
              }
            }
          }
        }

        cells.push({
          cellIndex: idx,
          opaquePixels,
          borderLeakPixels,
          minY,
          maxY,
          height: maxY >= minY ? maxY - minY + 1 : 0,
          edgePixels,
          smoothAlphaEdgePixels,
          greenSpillPixels,
          magentaSpillPixels,
        });
      }

      results.push({ key, width, height, cellSize, cells });
    }

    return results;
  });

  expect(audits.length).toBeGreaterThanOrEqual(10);

  for (const sheet of audits) {
    expect(sheet.width, `${sheet.key} min width`).toBeGreaterThanOrEqual(1024);
    expect(sheet.width % 4, `${sheet.key} width divisible by 4`).toBe(0);
    expect(sheet.height, `${sheet.key} square spritesheet`).toBe(sheet.width);

    const cellSize = sheet.cellSize;
    const areaScale = (cellSize / 256) ** 2;

    const idleCell = sheet.cells[0];
    expect(idleCell, `${sheet.key} idle cell`).toBeDefined();
    const idleHeight = idleCell?.height ?? 0;
    const idleHeightRatio = idleHeight / cellSize;
    expect(idleHeightRatio, `${sheet.key} idle height ratio min`).toBeGreaterThanOrEqual(0.62);
    expect(idleHeightRatio, `${sheet.key} idle height ratio max`).toBeLessThanOrEqual(0.98);

    let totalEdge = 0;
    let totalSmoothEdge = 0;
    let totalGreenSpill = 0;
    let totalMagentaSpill = 0;

    for (const cell of sheet.cells) {
      const tag = `${sheet.key}#${cell.cellIndex}`;
      expect(cell.opaquePixels, `${tag} non-empty`).toBeGreaterThan(500 * areaScale);
      expect(cell.borderLeakPixels, `${tag} border leak within tolerance`).toBeLessThanOrEqual(
        Math.round(cellSize * 0.15),
      );

      totalEdge += cell.edgePixels;
      totalSmoothEdge += cell.smoothAlphaEdgePixels;
      totalGreenSpill += cell.greenSpillPixels;
      totalMagentaSpill += cell.magentaSpillPixels;
    }

    const standingBottoms: number[] = [];
    for (const idx of STANDING_GROUND_CELLS) {
      const cell = sheet.cells[idx];
      expect(cell, `${sheet.key}#${idx}`).toBeDefined();
      if (!cell) continue;
      const bottomRatio = cell.maxY / cellSize;
      standingBottoms.push(bottomRatio);
      expect(bottomRatio, `${sheet.key}#${idx} ground baseline min`).toBeGreaterThanOrEqual(0.84);
      expect(bottomRatio, `${sheet.key}#${idx} ground baseline max`).toBeLessThanOrEqual(0.995);

      const heightRatio = cell.height / idleHeight;
      expect(heightRatio, `${sheet.key}#${idx} scale min`).toBeGreaterThanOrEqual(0.75);
      expect(heightRatio, `${sheet.key}#${idx} scale max`).toBeLessThanOrEqual(1.25);
    }

    const baselineSpread = Math.max(...standingBottoms) - Math.min(...standingBottoms);
    expect(baselineSpread, `${sheet.key} standing baseline consistency`).toBeLessThanOrEqual(0.08);

    for (const idx of AIRBORNE_CELLS) {
      const cell = sheet.cells[idx];
      expect(cell, `${sheet.key}#${idx}`).toBeDefined();
      if (!cell) continue;
      expect(cell.maxY / cellSize, `${sheet.key}#${idx} airborne elevation`).toBeLessThanOrEqual(
        0.95,
      );
    }

    const smoothRatio = totalEdge > 0 ? totalSmoothEdge / totalEdge : 0;
    const greenSpillRatio = totalEdge > 0 ? totalGreenSpill / totalEdge : 0;
    const magentaSpillRatio = totalEdge > 0 ? totalMagentaSpill / totalEdge : 0;

    expect(smoothRatio, `${sheet.key} smooth anti-aliased edge ratio`).toBeGreaterThanOrEqual(0.08);
    expect(greenSpillRatio, `${sheet.key} green chroma spill ratio`).toBeLessThan(0.005);
    expect(magentaSpillRatio, `${sheet.key} magenta chroma spill ratio`).toBeLessThan(0.005);
  }
});

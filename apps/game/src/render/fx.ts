import { getSpriteCellSize, isImageReady, type RenderAssets } from "./assets-types";

const MAX_TINT_CACHE = 64;
const tintedVfxCache = new Map<string, HTMLCanvasElement>();

function getOrBakeTintedVfx(
  buffer: HTMLCanvasElement,
  img: HTMLImageElement,
  col: number,
  row: number,
  cols: number,
  rows: number,
  color: string,
  addWhiteCore: boolean,
): HTMLCanvasElement | null {
  const key = `${img.src}|${col}|${row}|${cols}|${rows}|${color}|${addWhiteCore ? 1 : 0}`;
  const cached = tintedVfxCache.get(key);
  if (cached) return cached;

  const bufW = buffer.width;
  const bufH = buffer.height;
  const out = buffer.ownerDocument.createElement("canvas");
  out.width = bufW;
  out.height = bufH;
  const outCtx = out.getContext("2d");
  const bufferCtx = buffer.getContext("2d");
  if (!outCtx || !bufferCtx) return null;

  const cell = getSpriteCellSize(img, cols, rows);
  outCtx.imageSmoothingEnabled = true;
  outCtx.drawImage(img, col * cell.w, row * cell.h, cell.w, cell.h, 0, 0, bufW, bufH);
  outCtx.globalCompositeOperation = "source-atop";
  outCtx.fillStyle = color;
  outCtx.fillRect(0, 0, bufW, bufH);
  outCtx.globalCompositeOperation = "source-over";

  if (addWhiteCore) {
    bufferCtx.globalCompositeOperation = "source-over";
    bufferCtx.clearRect(0, 0, bufW, bufH);
    bufferCtx.imageSmoothingEnabled = true;
    bufferCtx.drawImage(img, col * cell.w, row * cell.h, cell.w, cell.h, 0, 0, bufW, bufH);
    bufferCtx.globalCompositeOperation = "source-atop";
    bufferCtx.fillStyle = "#ffffff";
    bufferCtx.fillRect(0, 0, bufW, bufH);
    bufferCtx.globalCompositeOperation = "source-over";
    outCtx.globalCompositeOperation = "lighter";
    outCtx.globalAlpha = 0.42;
    outCtx.drawImage(buffer, 0, 0);
    outCtx.globalAlpha = 1;
    outCtx.globalCompositeOperation = "source-over";
  }

  if (tintedVfxCache.size >= MAX_TINT_CACHE) {
    const oldest = tintedVfxCache.keys().next().value;
    if (oldest !== undefined) tintedVfxCache.delete(oldest);
  }
  tintedVfxCache.set(key, out);
  return out;
}

export function drawTintedVfxCell(
  ctx: CanvasRenderingContext2D,
  buffer: HTMLCanvasElement,
  img: HTMLImageElement | undefined,
  col: number,
  row: number,
  cols: number,
  rows: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  color: string,
  alpha = 1,
  addWhiteCore = true,
): boolean {
  if (!isImageReady(img)) return false;
  const baked = getOrBakeTintedVfx(buffer, img, col, row, cols, rows, color, addWhiteCore);
  if (!baked) return false;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(baked, 0, 0, baked.width, baked.height, dx, dy, dw, dh);
  ctx.restore();
  return true;
}

export function drawCacatuaFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  frameIdx: number,
  size: number,
): boolean {
  if (!isImageReady(img)) return false;
  const clamped = ((frameIdx % 8) + 8) % 8;
  const col = clamped % 4;
  const row = Math.floor(clamped / 4);
  const cellW = img.naturalWidth / 4;
  const sy = row === 0 ? img.naturalHeight * 0.188 : img.naturalHeight * 0.528;
  const sh = img.naturalHeight * 0.3;
  const drawH = size * 1.2;
  ctx.drawImage(img, col * cellW, sy, cellW, sh, -size / 2, -drawH / 2, size, drawH);
  return true;
}

export function drawGoldenFrogFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  frameIdx: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): boolean {
  if (!isImageReady(img)) return false;
  const clamped = ((frameIdx % 8) + 8) % 8;
  const col = clamped % 4;
  const row = Math.floor(clamped / 4);
  const cellW = img.naturalWidth / 4;
  const sy = row === 0 ? img.naturalHeight * 0.28 : img.naturalHeight * 0.553;
  const sh = img.naturalHeight * 0.2;
  ctx.drawImage(img, col * cellW, sy, cellW, sh, dx, dy, dw, dh);
  return true;
}

export interface ParticleLike {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly color: string;
  readonly alpha: number;
}

export function drawGoldenCoin(
  ctx: CanvasRenderingContext2D,
  assets: RenderAssets,
  x: number,
  y: number,
  tick: number,
  radius = 22,
): void {
  const spinRatio = Math.max(0.28, Math.abs(Math.cos(tick * 0.22)));
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (isImageReady(assets.fxProps)) {
    const cell = getSpriteCellSize(assets.fxProps, 4, 4);
    const size = radius * 2.45;
    ctx.scale(spinRatio, 1);
    ctx.drawImage(
      assets.fxProps,
      2 * cell.w,
      2 * cell.h,
      cell.w,
      cell.h,
      -size / 2,
      -size / 2,
      size,
      size,
    );
    ctx.restore();
    return;
  }
  const spinW = radius * spinRatio;
  ctx.fillStyle = "#facc15";
  ctx.strokeStyle = "#92400e";
  ctx.lineWidth = Math.max(3, Math.round(radius * 0.18));
  ctx.beginPath();
  ctx.ellipse(0, 0, spinW, radius, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (spinW > radius * 0.55) {
    ctx.font = `900 ${Math.round(radius * 0.9)}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#92400e";
    ctx.fillText("$", 0, 1);
  }
  ctx.restore();
}

export function drawEnergyOrb(
  ctx: CanvasRenderingContext2D,
  assets: RenderAssets,
  x: number,
  y: number,
  dir: number,
  tick: number,
  fxCol: 0 | 1 | 2,
  orbSize: number,
  label: string,
  textColor: string,
  fontSize = 13,
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  if (isImageReady(assets.fxPowers)) {
    const cell = getSpriteCellSize(assets.fxPowers, 4, 4);
    const srcCol = fxCol === 0 ? 2 : fxCol === 1 ? 3 : 0;
    const srcRow = fxCol === 2 ? 1 : 0;
    ctx.save();
    ctx.scale(dir || 1, 1);
    const pulse = 1 + Math.sin(tick * 0.5) * 0.05;
    ctx.scale(pulse, pulse);
    ctx.drawImage(
      assets.fxPowers,
      srcCol * cell.w,
      srcRow * cell.h,
      cell.w,
      cell.h,
      -orbSize / 2,
      -orbSize / 2,
      orbSize,
      orbSize,
    );
    ctx.restore();
  }

  if (label) {
    ctx.font = `900 ${fontSize}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#09090b";
    ctx.strokeText(label, 0, 1);
    ctx.fillStyle = textColor;
    ctx.fillText(label, 0, 1);
  }

  ctx.restore();
}

export function drawParticleList(
  ctx: CanvasRenderingContext2D,
  particles: readonly ParticleLike[],
): void {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.alpha));
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

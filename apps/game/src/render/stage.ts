import { ARENA_HEIGHT, ARENA_WIDTH, GROUND_Y } from "../game/constants";
import type { GameState, StageId } from "../game/types";
import { isImageReady, type RenderAssets } from "./assets-types";

const STAGE_PANORAMA_THRESHOLD = 1.92;
const STAGE_STANDARD_SCALE = 1.06;
const STAGE_STANDARD_MAX_X = 22;
const STAGE_PANORAMA_MAX_X = 115;
const STAGE_VERTICAL_HEADROOM = 20;
const STAGE_VERTICAL_MAX_Y = 16;
const STAGE_FLOOR_HORIZON_RATIO = 0.74;
const STAGE_FLOOR_PARALLAX_DEPTH = 1.12;
const STAGE_PARALLAX_EASE_X = 0.08;
const STAGE_PARALLAX_EASE_Y = 0.11;
const STAGE_JUMP_RANGE = 180;

export interface StageParallax {
  readonly x: number;
  readonly y: number;
}

let smoothParallaxX = 0;
let smoothParallaxY = 0;

export function updateStageParallax(state: Readonly<GameState>): StageParallax {
  if (state.phase === "menu" || state.phase === "tower") {
    smoothParallaxX = 0;
    smoothParallaxY = 0;
    return { x: 0, y: 0 };
  }

  const focusX = state.p1.x * 0.65 + state.p2.x * 0.35;
  const targetX = Math.max(-1, Math.min(1, (focusX - ARENA_WIDTH * 0.5) / (ARENA_WIDTH * 0.42)));
  const highestY = Math.min(state.p1.y, state.p2.y);
  const jumpHeight = Math.max(0, GROUND_Y - highestY);
  const targetY = Math.max(0, Math.min(1, jumpHeight / STAGE_JUMP_RANGE));

  smoothParallaxX += (targetX - smoothParallaxX) * STAGE_PARALLAX_EASE_X;
  smoothParallaxY += (targetY - smoothParallaxY) * STAGE_PARALLAX_EASE_Y;

  return { x: smoothParallaxX, y: smoothParallaxY };
}

export function resolveStage(state: Readonly<GameState>): StageId {
  if (state.stagePreference !== "auto") return state.stagePreference;
  return state.p2.opp?.stage ?? "kremlin";
}

function drawTopHudScrim(ctx: CanvasRenderingContext2D, alpha = 0.45): void {
  const tg = ctx.createLinearGradient(0, 0, 0, 96);
  tg.addColorStop(0, `rgba(0,0,0,${alpha})`);
  tg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, ARENA_WIDTH, 96);
}

function drawOlavismoAmbient(ctx: CanvasRenderingContext2D, tick: number): void {
  ctx.save();
  const lampFlicker = 0.24 + Math.sin(tick * 0.17) * 0.05 + Math.sin(tick * 0.43) * 0.025;
  const bulbGlow = ctx.createRadialGradient(348, 122, 6, 348, 122, 130);
  bulbGlow.addColorStop(0, `rgba(253, 224, 71, ${lampFlicker})`);
  bulbGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
  ctx.fillStyle = bulbGlow;
  ctx.fillRect(200, 0, 300, 260);

  const deskGlow = ctx.createRadialGradient(398, 286, 8, 398, 286, 115);
  deskGlow.addColorStop(0, `rgba(251, 191, 36, ${lampFlicker + 0.08})`);
  deskGlow.addColorStop(1, "rgba(251, 191, 36, 0)");
  ctx.fillStyle = deskGlow;
  ctx.fillRect(270, 170, 260, 230);

  for (let i = 0; i < 14; i++) {
    const phase = (tick * 0.45 + i * 37) % 180;
    const t = phase / 180;
    const x = 660 + ((i * 53) % 240) - t * 90;
    const y = 78 + ((i * 29) % 130) + t * 95;
    ctx.fillStyle = `rgba(254, 240, 138, ${Math.sin(t * Math.PI) * 0.42})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }

  for (let s = 0; s < 5; s++) {
    const age = (tick * 0.7 + s * 28) % 140;
    const t = age / 140;
    const sx = 330 + s * 16 + Math.sin(tick * 0.06 + s) * 14;
    const sy = 318 - t * 145;
    ctx.fillStyle = `rgba(226, 232, 240, ${Math.sin(t * Math.PI) * 0.14})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 8 + t * 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const FISHERMAN_BG_LINES = [
  "entre esses dois eu vou pescar...",
  "haddad é neoliberal...",
  "vamos ter maturidade...",
  "gravando vídeo pro líder...",
] as const;

export function drawNileFishermanCameo(
  ctx: CanvasRenderingContext2D,
  tick: number,
  assets: RenderAssets,
  x: number,
  y: number,
  size = 112,
): void {
  const img = assets.nileFisherman;
  if (!isImageReady(img)) return;

  ctx.save();
  const bob = Math.sin(tick * 0.05) * 1.2;

  ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 2, size * 0.3, size * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  const rippleX = x - size * 0.32;
  const rippleY = y - size * 0.02;
  for (let r = 0; r < 2; r++) {
    const phase = ((tick * 0.9 + r * 35) % 70) / 70;
    ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - phase) * 0.55})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(rippleX, rippleY, 5 + phase * 18, 2 + phase * 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));
  ctx.scale(-1, 1);
  ctx.drawImage(img, -size / 2, -size + 6, size, size);
  ctx.restore();

  const cycle = tick % 420;
  if (cycle < 150) {
    const fade = cycle < 18 ? cycle / 18 : cycle > 132 ? (150 - cycle) / 18 : 1;
    const text = FISHERMAN_BG_LINES[Math.floor(tick / 420) % FISHERMAN_BG_LINES.length] ?? "";
    ctx.save();
    ctx.globalAlpha = fade * 0.88;
    ctx.font = "700 9.5px monospace";
    const tw = ctx.measureText(text).width;
    const bw = tw + 14;
    const bh = 18;
    const bx = Math.round(x - bw / 2);
    const by = Math.round(y - size - 16);
    ctx.fillStyle = "rgba(9, 13, 22, 0.84)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, by + bh / 2 + 0.5);
    ctx.restore();
  }

  ctx.restore();
}

function drawNileAmbient(ctx: CanvasRenderingContext2D, tick: number, assets: RenderAssets): void {
  ctx.save();
  const sunPulse = 0.12 + Math.sin(tick * 0.04) * 0.04;
  const sunGrad = ctx.createRadialGradient(820, 60, 10, 820, 60, 260);
  sunGrad.addColorStop(0, `rgba(254, 240, 138, ${sunPulse})`);
  sunGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
  ctx.fillStyle = sunGrad;
  ctx.fillRect(540, 0, 420, 320);

  for (let i = 0; i < 20; i++) {
    const x = ARENA_WIDTH - ((tick * (1.2 + (i % 3) * 0.45) + i * 71) % (ARENA_WIDTH + 60)) + 30;
    const y = 130 + ((i * 43) % 270) + Math.sin(tick * 0.05 + i) * 6;
    ctx.fillStyle = "rgba(253, 224, 71, 0.24)";
    ctx.fillRect(x, y, 4 + (i % 4) * 2, 1.5);
  }
  ctx.restore();

  drawNileFishermanCameo(ctx, tick, assets, 276, 372, 108);
}

function drawEsquerdismoAmbient(ctx: CanvasRenderingContext2D, tick: number): void {
  ctx.save();
  const rgbHue = (tick * 2.4) % 360;
  const pcGlow = ctx.createRadialGradient(382, 322, 10, 382, 322, 125);
  pcGlow.addColorStop(0, `hsla(${rgbHue}, 95%, 60%, 0.28)`);
  pcGlow.addColorStop(1, `hsla(${rgbHue}, 95%, 60%, 0)`);
  ctx.fillStyle = pcGlow;
  ctx.fillRect(240, 200, 280, 210);

  const jetX = ((tick * 1.45) % (ARENA_WIDTH + 240)) - 120;
  const jetY = 72 + Math.sin(tick * 0.02) * 8;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(jetX - 85, jetY + 12);
  ctx.lineTo(jetX, jetY);
  ctx.stroke();
  ctx.fillStyle = "rgba(248, 250, 252, 0.72)";
  ctx.beginPath();
  ctx.moveTo(jetX + 8, jetY - 1);
  ctx.lineTo(jetX - 5, jetY - 4);
  ctx.lineTo(jetX - 3, jetY + 3);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 9; i++) {
    const x = ((tick * (0.9 + (i % 3) * 0.3) + i * 117) % (ARENA_WIDTH + 40)) - 20;
    const y = 110 + ((i * 59 + tick * 0.55) % 260);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(tick * 0.08 + i) * 0.6);
    ctx.fillStyle = i % 2 === 0 ? "rgba(239, 68, 68, 0.45)" : "rgba(250, 204, 21, 0.45)";
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
  ctx.restore();
}

function drawCovardismoAmbient(ctx: CanvasRenderingContext2D, tick: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 12, 355, 360);
  ctx.clip();
  ctx.strokeStyle = "rgba(186, 230, 253, 0.28)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 34; i++) {
    const rx = ((i * 31 + tick * 3.6) % 380) - 10;
    const ry = ((i * 53 + tick * 11.5) % 380) - 20;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 8, ry + 22);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  const blink = 0.45 + Math.sin(tick * 0.18) * 0.45;
  const signGlow = ctx.createRadialGradient(632, 128, 8, 632, 128, 92);
  signGlow.addColorStop(0, `rgba(239, 68, 68, ${blink * 0.42})`);
  signGlow.addColorStop(1, "rgba(239, 68, 68, 0)");
  ctx.fillStyle = signGlow;
  ctx.fillRect(530, 40, 210, 180);

  if (Math.floor(tick / 24) % 2 === 0) {
    ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
    ctx.fillRect(640, 234, 42, 24);
  }

  for (let b = 0; b < 7; b++) {
    const h = 4 + Math.abs(Math.sin(tick * 0.22 + b * 0.9)) * 18;
    ctx.fillStyle = b % 2 === 0 ? "rgba(56, 189, 248, 0.65)" : "rgba(168, 85, 247, 0.65)";
    ctx.fillRect(566 + b * 7, 254 - h / 2, 4, h);
  }

  for (let s = 0; s < 3; s++) {
    const age = (tick * 0.6 + s * 32) % 96;
    const t = age / 96;
    const sx = 362 + s * 18 + Math.sin(tick * 0.08 + s) * 5;
    const sy = 294 - t * 44;
    ctx.fillStyle = `rgba(226, 232, 240, ${Math.sin(t * Math.PI) * 0.22})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 3 + t * 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawKremlinAmbient(ctx: CanvasRenderingContext2D, tick: number): void {
  ctx.save();
  const sweepA = Math.sin(tick * 0.022) * 0.32;
  const sweepB = Math.cos(tick * 0.019) * 0.28;
  for (const beam of [
    { x: 220, angle: sweepA, color: "rgba(239, 68, 68, 0.08)" },
    { x: 740, angle: sweepB, color: "rgba(250, 204, 21, 0.07)" },
  ]) {
    ctx.save();
    ctx.translate(beam.x, 385);
    ctx.rotate(beam.angle);
    ctx.fillStyle = beam.color;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-95, -420);
    ctx.lineTo(95, -420);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < 28; i++) {
    const x = ((i * 73 + tick * (0.7 + (i % 3) * 0.35)) % (ARENA_WIDTH + 20)) - 10;
    const y = ((i * 41 + tick * (1.1 + (i % 4) * 0.25)) % 390) - 10;
    ctx.fillStyle = i % 5 === 0 ? "rgba(250, 204, 21, 0.36)" : "rgba(255, 255, 255, 0.38)";
    ctx.beginPath();
    ctx.arc(x, y, i % 4 === 0 ? 2.2 : 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStageImageWithParallax(
  ctx: CanvasRenderingContext2D,
  bg: HTMLImageElement,
  stage: StageId,
  tick: number,
  assets: RenderAssets,
  ambientFx: boolean,
  parallax: StageParallax,
): void {
  const aspect =
    bg.naturalWidth > 0 && bg.naturalHeight > 0
      ? bg.naturalWidth / bg.naturalHeight
      : ARENA_WIDTH / ARENA_HEIGHT;
  const horizonY = Math.round(ARENA_HEIGHT * STAGE_FLOOR_HORIZON_RATIO);
  const drawH = ARENA_HEIGHT + STAGE_VERTICAL_HEADROOM;
  const isPanorama = aspect > STAGE_PANORAMA_THRESHOLD;
  const drawW = isPanorama
    ? Math.round(drawH * aspect)
    : Math.round(ARENA_WIDTH * STAGE_STANDARD_SCALE);
  const availX = Math.max(0, (drawW - ARENA_WIDTH) * 0.5);
  const maxShiftX = isPanorama
    ? Math.min(STAGE_PANORAMA_MAX_X, availX * 0.85)
    : Math.min(STAGE_STANDARD_MAX_X, availX * 0.85);
  const baseLeft = (ARENA_WIDTH - drawW) * 0.5;
  const baseTop = -STAGE_VERTICAL_HEADROOM;

  const upperShiftX = -parallax.x * maxShiftX;
  const upperShiftY = parallax.y * STAGE_VERTICAL_MAX_Y;
  const floorShiftX = Math.max(-availX, Math.min(availX, upperShiftX * STAGE_FLOOR_PARALLAX_DEPTH));

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, ARENA_WIDTH, horizonY + 2);
  ctx.clip();
  ctx.drawImage(bg, baseLeft + upperShiftX, baseTop + upperShiftY, drawW, drawH);

  if (ambientFx) {
    ctx.save();
    ctx.translate(baseLeft + upperShiftX, baseTop + upperShiftY);
    ctx.scale(drawW / ARENA_WIDTH, drawH / ARENA_HEIGHT);
    if (stage === "olavismo") drawOlavismoAmbient(ctx, tick);
    else if (stage === "nile") drawNileAmbient(ctx, tick, assets);
    else if (stage === "esquerdismo") drawEsquerdismoAmbient(ctx, tick);
    else if (stage === "covardismo") drawCovardismoAmbient(ctx, tick);
    else if (stage === "kremlin") drawKremlinAmbient(ctx, tick);
    ctx.restore();
  }
  ctx.restore();

  const srcFloorY = Math.round(bg.naturalHeight * STAGE_FLOOR_HORIZON_RATIO);
  const srcFloorH = bg.naturalHeight - srcFloorY;
  const dstFloorH = ARENA_HEIGHT - horizonY;
  ctx.save();
  ctx.drawImage(
    bg,
    0,
    srcFloorY,
    bg.naturalWidth,
    srcFloorH,
    baseLeft + floorShiftX,
    horizonY,
    drawW,
    dstFloorH,
  );
  ctx.restore();
}

export function drawStage(
  ctx: CanvasRenderingContext2D,
  stage: StageId,
  tick: number,
  assets: RenderAssets,
  ambientFx = true,
  parallax: StageParallax = { x: 0, y: 0 },
): void {
  const stageImageMap: Partial<Record<StageId, HTMLImageElement>> = {
    olavismo: assets.olavismoStage,
    nile: assets.nileStage,
    esquerdismo: assets.esquerdismoStage,
    covardismo: assets.covardismoStage,
    kremlin: assets.pracaStage,
  };

  const bg = stageImageMap[stage];
  if (bg && isImageReady(bg)) {
    drawStageImageWithParallax(ctx, bg, stage, tick, assets, ambientFx, parallax);
    drawTopHudScrim(ctx, 0.45);
    return;
  }

  const offsetX = -parallax.x * STAGE_STANDARD_MAX_X;
  const offsetY = parallax.y * STAGE_VERTICAL_MAX_Y;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, ARENA_WIDTH, 385);
  ctx.clip();
  ctx.translate(ARENA_WIDTH * 0.5 + offsetX, ARENA_HEIGHT * 0.5 + offsetY);
  ctx.scale(STAGE_STANDARD_SCALE, STAGE_STANDARD_SCALE);
  ctx.translate(-ARENA_WIDTH * 0.5, -ARENA_HEIGHT * 0.5);

  ctx.fillStyle = "#f4f4f5";
  ctx.fillRect(0, 0, ARENA_WIDTH, 405);

  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = 1;
  for (let x = 0; x <= ARENA_WIDTH; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 405);
    ctx.stroke();
  }
  for (let y = 0; y <= 405; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA_WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(offsetX * STAGE_FLOOR_PARALLAX_DEPTH, 0);
  ctx.fillStyle = "#d4d4d8";
  ctx.fillRect(-48, 383, ARENA_WIDTH + 96, 4);
  ctx.fillStyle = "#e4e4e7";
  ctx.fillRect(-48, 387, ARENA_WIDTH + 96, ARENA_HEIGHT - 387);

  ctx.strokeStyle = "#d4d4d8";
  for (let x = -280; x <= ARENA_WIDTH + 280; x += 64) {
    ctx.beginPath();
    ctx.moveTo(ARENA_WIDTH / 2 + (x - ARENA_WIDTH / 2) * 0.55, 387);
    ctx.lineTo(x, ARENA_HEIGHT);
    ctx.stroke();
  }
  for (let y = 415; y < ARENA_HEIGHT; y += 34) {
    ctx.beginPath();
    ctx.moveTo(-48, y);
    ctx.lineTo(ARENA_WIDTH + 48, y);
    ctx.stroke();
  }

  ctx.restore();
  drawTopHudScrim(ctx, 0.55);
}

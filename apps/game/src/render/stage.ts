import { ARENA_HEIGHT, ARENA_WIDTH } from "../game/constants";
import type { GameState, StageId } from "../game/types";
import { isImageReady, type RenderAssets } from "./assets-types";

const STAGE_PANORAMA_THRESHOLD = 1.92;
const STAGE_STANDARD_SCALE = 1.06;
const STAGE_STANDARD_MAX_X = 22;
const STAGE_PANORAMA_MAX_X = 115;
const STAGE_CAMERA_EASE_X = 0.08;

const STAGE_GROUND_LIFT: Readonly<Partial<Record<StageId, number>>> = {
  esquerdismo: 38,
  kremlin: 26,
};

let smoothCameraX = 0;

export function updateStageCameraX(state: Readonly<GameState>): number {
  if (state.phase === "menu" || state.phase === "tower" || state.phase === "intro") {
    smoothCameraX = 0;
    return 0;
  }

  const focusX = state.p1.x * 0.65 + state.p2.x * 0.35;
  const targetX = Math.max(-1, Math.min(1, (focusX - ARENA_WIDTH * 0.5) / (ARENA_WIDTH * 0.42)));
  smoothCameraX += (targetX - smoothCameraX) * STAGE_CAMERA_EASE_X;

  return smoothCameraX;
}

export function resolveStage(state: Readonly<GameState>): StageId {
  if (state.stagePreference !== "auto") return state.stagePreference;
  return state.p2.opp?.stage ?? "kremlin";
}

function drawTopHudScrim(ctx: CanvasRenderingContext2D, alpha = 0.45, viewportPadX = 0): void {
  const tg = ctx.createLinearGradient(0, 0, 0, 96);
  tg.addColorStop(0, `rgba(0,0,0,${alpha})`);
  tg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = tg;
  ctx.fillRect(-viewportPadX, 0, ARENA_WIDTH + viewportPadX * 2, 96);
}

const OLAVISMO_BULB_FRAMES = [0, 3, 2, 1, 2, 3] as const;

function drawOlavismoAmbient(
  ctx: CanvasRenderingContext2D,
  tick: number,
  assets: RenderAssets,
  drawW: number,
  drawH: number,
): void {
  ctx.save();
  const lampFlicker = 0.24 + Math.sin(tick * 0.17) * 0.05 + Math.sin(tick * 0.43) * 0.025;
  const bulbCenterX = drawW * 0.555;
  const bulbTopY = 14;
  const bulbW = 240;
  const bulbH = 120;
  const bulbGlowY = bulbTopY + bulbH * 0.72;
  const bulbGlow = ctx.createRadialGradient(bulbCenterX, bulbGlowY, 6, bulbCenterX, bulbGlowY, 130);
  bulbGlow.addColorStop(0, `rgba(253, 224, 71, ${lampFlicker})`);
  bulbGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
  ctx.fillStyle = bulbGlow;
  ctx.fillRect(bulbCenterX - 135, 0, 270, 260);

  const deskX = drawW * 0.518;
  const deskY = drawH * 0.535;
  const deskGlow = ctx.createRadialGradient(deskX, deskY, 8, deskX, deskY, 125);
  deskGlow.addColorStop(0, `rgba(251, 191, 36, ${lampFlicker + 0.08})`);
  deskGlow.addColorStop(1, "rgba(251, 191, 36, 0)");
  ctx.fillStyle = deskGlow;
  ctx.fillRect(deskX - 130, deskY - 130, 260, 260);

  const animImg = assets.olavismoAnim;
  if (isImageReady(animImg)) {
    const cellW = animImg.naturalWidth * 0.5;
    const cellH = animImg.naturalHeight * 0.5;
    const halfCellH = cellH * 0.5;

    const bulbFrame =
      OLAVISMO_BULB_FRAMES[Math.floor(tick / 14) % OLAVISMO_BULB_FRAMES.length] ?? 0;
    const bCol = bulbFrame % 2;
    const bRow = Math.floor(bulbFrame / 2);
    const cordX = bulbFrame === 0 || bulbFrame === 3 ? bulbCenterX + 7 : bulbCenterX - 7;
    ctx.strokeStyle = "#181210";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cordX, 0);
    ctx.lineTo(cordX, bulbTopY + 8);
    ctx.stroke();
    ctx.drawImage(
      animImg,
      bCol * cellW,
      bRow * cellH,
      cellW,
      halfCellH,
      bulbCenterX - bulbW * 0.5,
      bulbTopY,
      bulbW,
      bulbH,
    );

    const smokeFrame = Math.floor(tick / 12) % 4;
    const sCol = smokeFrame % 2;
    const sRow = Math.floor(smokeFrame / 2);
    const smokeX = drawW * 0.435;
    const smokeBottomY = drawH * 0.625;
    const smokeW = 118;
    const smokeH = 92;
    ctx.save();
    ctx.globalAlpha = 0.64 + Math.sin(tick * 0.08) * 0.1;
    ctx.drawImage(
      animImg,
      sCol * cellW,
      sRow * cellH + halfCellH,
      cellW,
      halfCellH,
      smokeX - smokeW * 0.5,
      smokeBottomY - smokeH,
      smokeW,
      smokeH,
    );
    ctx.restore();
  }

  for (let i = 0; i < 16; i++) {
    const phase = (tick * 0.45 + i * 37) % 180;
    const t = phase / 180;
    const x = drawW * 0.72 + ((i * 53) % (drawW * 0.22)) - t * 110;
    const y = drawH * 0.14 + ((i * 29) % (drawH * 0.24)) + t * 95;
    ctx.fillStyle = `rgba(254, 240, 138, ${Math.sin(t * Math.PI) * 0.42})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 2), 0, Math.PI * 2);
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

function drawNileAmbient(
  ctx: CanvasRenderingContext2D,
  tick: number,
  assets: RenderAssets,
  bg: HTMLImageElement,
  drawW: number,
  drawH: number,
): void {
  ctx.save();
  const riverLeft = drawW * 0.04;
  const riverRight = drawW * 0.32;
  const riverTop = drawH * 0.56;
  const riverBottom = drawH * 0.738;
  const riverW = riverRight - riverLeft;
  const riverH = riverBottom - riverTop;
  const bands = 18;
  const srcLeft = bg.naturalWidth * 0.04;
  const srcW = bg.naturalWidth * 0.28;
  const srcTop = bg.naturalHeight * 0.56;
  const srcH = bg.naturalHeight * 0.178;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(drawW * 0.12, riverTop);
  ctx.lineTo(drawW * 0.26, riverTop);
  ctx.lineTo(riverRight, riverBottom);
  ctx.lineTo(riverLeft, riverBottom);
  ctx.closePath();
  ctx.clip();

  for (let b = 0; b < bands; b++) {
    const t0 = b / bands;
    const t1 = (b + 1) / bands;
    const sy = srcTop + t0 * srcH;
    const sh = Math.max(1, (t1 - t0) * srcH + 0.6);
    const dy = riverTop + t0 * riverH;
    const dh = (t1 - t0) * riverH + 0.6;
    const amp = 1.1 + t0 * 2.4;
    const shift = Math.sin(tick * 0.065 + b * 0.85) * amp;
    ctx.drawImage(bg, srcLeft, sy, srcW, sh, riverLeft + shift, dy, riverW, dh);
  }

  for (let g = 0; g < 14; g++) {
    const rowT = (g + 0.5) / 14;
    const gy = riverTop + rowT * riverH;
    const wave = Math.sin(tick * 0.09 + g * 1.3);
    const gx = drawW * 0.178 + Math.sin(tick * 0.04 + g * 2.1) * (10 + rowT * 18);
    const gw = 12 + rowT * 26 + wave * 6;
    const alpha = 0.14 + Math.max(0, wave) * 0.24;
    ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
    ctx.fillRect(gx - gw * 0.5, gy, gw, 1.4 + rowT * 1.1);
  }
  ctx.restore();

  const sunPulse = 0.12 + Math.sin(tick * 0.04) * 0.04;
  const sunX = drawW * 0.19;
  const sunY = drawH * 0.16;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  sunGrad.addColorStop(0, `rgba(254, 240, 138, ${sunPulse})`);
  sunGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
  ctx.fillStyle = sunGrad;
  ctx.fillRect(sunX - 260, 0, 520, 340);

  for (let i = 0; i < 20; i++) {
    const x = drawW - ((tick * (1.2 + (i % 3) * 0.45) + i * 71) % (drawW + 60)) + 30;
    const y = drawH * 0.24 + ((i * 43) % (drawH * 0.48)) + Math.sin(tick * 0.05 + i) * 6;
    ctx.fillStyle = "rgba(253, 224, 71, 0.24)";
    ctx.fillRect(x, y, 4 + (i % 4) * 2, 1.5);
  }
  ctx.restore();

  drawNileFishermanCameo(ctx, tick, assets, drawW * 0.305, drawH * 0.725, 96);
}

function drawEsquerdismoAmbient(
  ctx: CanvasRenderingContext2D,
  tick: number,
  assets: RenderAssets,
  drawW: number,
  drawH: number,
): void {
  ctx.save();
  const animImg = assets.esquerdismoAnim;
  if (isImageReady(animImg)) {
    const cellW = animImg.naturalWidth * 0.5;
    const cellH = animImg.naturalHeight * 0.5;
    const syOff = cellH * 0.275;
    const sh = cellH * 0.415;

    const drawBanner = (
      frame: number,
      leftX: number,
      leftY: number,
      rightX: number,
      rightY: number,
      heightScale: number,
    ): void => {
      const col = frame % 2;
      const row = Math.floor(frame / 2);
      const dx = rightX - leftX;
      const dy = rightY - leftY;
      const span = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const h = span * 0.405 * heightScale;
      ctx.save();
      ctx.translate(leftX, leftY);
      ctx.rotate(angle);
      ctx.drawImage(animImg, col * cellW, row * cellH + syOff, cellW, sh, 0, 0, span, h);
      ctx.restore();
    };

    const f1 = Math.floor(tick / 12) % 4;
    const f2 = Math.floor((tick + 18) / 12) % 4;
    drawBanner(f1, drawW * 0.276, drawH * 0.276, drawW * 0.506, drawH * 0.378, 0.92);
    drawBanner(f2, drawW * 0.55, drawH * 0.4, drawW * 0.654, drawH * 0.442, 0.95);
  }

  const rgbHue = (tick * 2.4) % 360;
  const pcX = drawW * 0.382;
  const pcY = drawH * 0.7;
  const pcGlow = ctx.createRadialGradient(pcX, pcY, 10, pcX, pcY, 130);
  pcGlow.addColorStop(0, `hsla(${rgbHue}, 95%, 60%, 0.26)`);
  pcGlow.addColorStop(1, `hsla(${rgbHue}, 95%, 60%, 0)`);
  ctx.fillStyle = pcGlow;
  ctx.fillRect(pcX - 140, pcY - 110, 280, 210);

  const jetX = ((tick * 1.45) % (drawW + 240)) - 120;
  const jetY = drawH * 0.13 + Math.sin(tick * 0.02) * 8;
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

  for (let i = 0; i < 11; i++) {
    const x = ((tick * (0.9 + (i % 3) * 0.3) + i * 117) % (drawW + 40)) - 20;
    const y = drawH * 0.2 + ((i * 59 + tick * 0.55) % (drawH * 0.5));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(tick * 0.08 + i) * 0.6);
    ctx.fillStyle = i % 2 === 0 ? "rgba(239, 68, 68, 0.45)" : "rgba(250, 204, 21, 0.45)";
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
  ctx.restore();
}

function drawCovardismoAmbient(
  ctx: CanvasRenderingContext2D,
  tick: number,
  assets: RenderAssets,
  drawW: number,
  drawH: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, drawH * 0.02, drawW * 0.365, drawH * 0.73);
  ctx.clip();
  ctx.strokeStyle = "rgba(186, 230, 253, 0.28)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 36; i++) {
    const rx = ((i * 31 + tick * 3.6) % (drawW * 0.39)) - 10;
    const ry = ((i * 53 + tick * 11.5) % (drawH * 0.76)) - 20;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 8, ry + 22);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  const blink = 0.45 + Math.sin(tick * 0.18) * 0.45;
  const signX = drawW * 0.648;
  const signY = drawH * 0.258;
  const signGlow = ctx.createRadialGradient(signX, signY, 8, signX, signY, 96);
  signGlow.addColorStop(0, `rgba(239, 68, 68, ${blink * 0.42})`);
  signGlow.addColorStop(1, "rgba(239, 68, 68, 0)");
  ctx.fillStyle = signGlow;
  ctx.fillRect(signX - 105, signY - 90, 210, 180);

  for (let b = 0; b < 7; b++) {
    const h = 4 + Math.abs(Math.sin(tick * 0.22 + b * 0.9)) * 18;
    ctx.fillStyle = b % 2 === 0 ? "rgba(56, 189, 248, 0.65)" : "rgba(168, 85, 247, 0.65)";
    ctx.fillRect(drawW * 0.583 + b * 8, drawH * 0.515 - h / 2, 4, h);
  }

  const animImg = assets.covardismoAnim;
  if (isImageReady(animImg)) {
    const cellW = animImg.naturalWidth * 0.5;
    const cellH = animImg.naturalHeight * 0.5;
    const halfH = cellH * 0.5;

    const batFrame = Math.floor(tick / 24) % 4;
    const bCol = batFrame % 2;
    const bRow = Math.floor(batFrame / 2);
    const batW = drawW * 0.056;
    const batH = batW * 0.6;
    const batX = drawW * 0.679 - batW * 0.5;
    const batY = drawH * 0.516 - batH * 0.5;
    ctx.drawImage(
      animImg,
      bCol * cellW + cellW * 0.14,
      bRow * cellH + halfH * 0.2,
      cellW * 0.72,
      halfH * 0.72,
      batX,
      batY,
      batW,
      batH,
    );

    const steamFrame = Math.floor(tick / 12) % 4;
    const sCol = steamFrame % 2;
    const sRow = Math.floor(steamFrame / 2);
    const steamW = 54;
    const steamH = 68;
    ctx.save();
    ctx.globalAlpha = 0.62 + Math.sin(tick * 0.08) * 0.1;
    ctx.drawImage(
      animImg,
      sCol * cellW + cellW * 0.2,
      sRow * cellH + halfH,
      cellW * 0.6,
      halfH,
      drawW * 0.376 - steamW * 0.5,
      drawH * 0.605 - steamH,
      steamW,
      steamH,
    );
    ctx.restore();
  }
  ctx.restore();
}

function drawKremlinAmbient(
  ctx: CanvasRenderingContext2D,
  tick: number,
  assets: RenderAssets,
  drawW: number,
  drawH: number,
): void {
  ctx.save();
  const animImg = assets.pracaAnim;
  if (isImageReady(animImg)) {
    const cellW = animImg.naturalWidth * 0.5;
    const cellH = animImg.naturalHeight * 0.5;
    const halfH = cellH * 0.5;

    const brFrame = Math.floor(tick / 10) % 4;
    const brCol = brFrame % 2;
    const brRow = Math.floor(brFrame / 2);
    const brW = drawW * 0.255;
    const brH = brW / 1.64;
    ctx.drawImage(
      animImg,
      brCol * cellW + cellW * 0.186,
      brRow * cellH + halfH * 0.195,
      cellW * 0.602,
      halfH * 0.735,
      drawW * 0.103,
      drawH * 0.068,
      brW,
      brH,
    );

    const sovFrame = Math.floor((tick + 15) / 10) % 4;
    const sovCol = sovFrame % 2;
    const sovRow = Math.floor(sovFrame / 2);
    const sovW = drawW * 0.255;
    const sovH = sovW / 1.61;
    ctx.drawImage(
      animImg,
      sovCol * cellW + cellW * 0.222,
      sovRow * cellH + halfH + halfH * 0.095,
      cellW * 0.592,
      halfH * 0.735,
      drawW * 0.896 - sovW,
      drawH * 0.068,
      sovW,
      sovH,
    );
  }

  const sweepA = Math.sin(tick * 0.022) * 0.32;
  const sweepB = Math.cos(tick * 0.019) * 0.28;
  for (const beam of [
    { x: drawW * 0.28, angle: sweepA, color: "rgba(239, 68, 68, 0.07)" },
    { x: drawW * 0.72, angle: sweepB, color: "rgba(250, 204, 21, 0.06)" },
  ]) {
    ctx.save();
    ctx.translate(beam.x, drawH * 0.72);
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
    const x = ((i * 73 + tick * (0.7 + (i % 3) * 0.35)) % (drawW + 20)) - 10;
    const y = ((i * 41 + tick * (1.1 + (i % 4) * 0.25)) % (drawH * 0.72)) - 10;
    ctx.fillStyle = i % 5 === 0 ? "rgba(250, 204, 21, 0.36)" : "rgba(255, 255, 255, 0.38)";
    ctx.beginPath();
    ctx.arc(x, y, i % 4 === 0 ? 2.2 : 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStageImage(
  ctx: CanvasRenderingContext2D,
  bg: HTMLImageElement,
  stage: StageId,
  tick: number,
  assets: RenderAssets,
  ambientFx: boolean,
  cameraX: number,
  viewportPadX: number,
): void {
  const aspect =
    bg.naturalWidth > 0 && bg.naturalHeight > 0
      ? bg.naturalWidth / bg.naturalHeight
      : ARENA_WIDTH / ARENA_HEIGHT;
  const drawH = ARENA_HEIGHT;
  const isPanorama = aspect > STAGE_PANORAMA_THRESHOLD;
  const visibleW = ARENA_WIDTH + viewportPadX * 2;
  const drawW = isPanorama
    ? Math.max(Math.round(drawH * aspect), Math.ceil(visibleW))
    : Math.max(Math.round(ARENA_WIDTH * STAGE_STANDARD_SCALE), Math.ceil(visibleW));
  const availX = Math.max(0, (drawW - visibleW) * 0.5);
  const maxShiftX = isPanorama
    ? Math.min(STAGE_PANORAMA_MAX_X, availX * 0.85)
    : Math.min(STAGE_STANDARD_MAX_X, availX * 0.85);
  const baseLeft = (ARENA_WIDTH - drawW) * 0.5;
  const shiftX = -cameraX * maxShiftX;
  const liftY = STAGE_GROUND_LIFT[stage] ?? 0;
  const drawY = -liftY;

  ctx.drawImage(bg, baseLeft + shiftX, drawY, drawW, drawH);

  if (liftY > 0 && bg.naturalHeight > 0) {
    const stripSrcY = Math.floor(bg.naturalHeight * 0.92);
    const stripSrcH = bg.naturalHeight - stripSrcY;
    ctx.drawImage(
      bg,
      0,
      stripSrcY,
      bg.naturalWidth,
      stripSrcH,
      baseLeft + shiftX,
      drawY + drawH - 2,
      drawW,
      liftY + 4,
    );
  }

  if (ambientFx) {
    ctx.save();
    ctx.translate(baseLeft + shiftX, drawY);
    if (stage === "olavismo") {
      drawOlavismoAmbient(ctx, tick, assets, drawW, drawH);
    } else if (stage === "nile") {
      drawNileAmbient(ctx, tick, assets, bg, drawW, drawH);
    } else if (stage === "esquerdismo") {
      drawEsquerdismoAmbient(ctx, tick, assets, drawW, drawH);
    } else if (stage === "covardismo") {
      drawCovardismoAmbient(ctx, tick, assets, drawW, drawH);
    } else if (stage === "kremlin") {
      drawKremlinAmbient(ctx, tick, assets, drawW, drawH);
    }
    ctx.restore();
  }
}

export function drawStage(
  ctx: CanvasRenderingContext2D,
  stage: StageId,
  tick: number,
  assets: RenderAssets,
  ambientFx = true,
  cameraX = 0,
  viewportPadX = 0,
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
    drawStageImage(ctx, bg, stage, tick, assets, ambientFx, cameraX, viewportPadX);
    drawTopHudScrim(ctx, 0.45, viewportPadX);
    return;
  }

  const offsetX = -cameraX * STAGE_STANDARD_MAX_X;
  const spanPad = Math.ceil(viewportPadX) + 48;

  ctx.save();
  ctx.translate(offsetX, 0);

  ctx.fillStyle = "#f4f4f5";
  ctx.fillRect(-spanPad, 0, ARENA_WIDTH + spanPad * 2, 387);

  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = 1;
  for (let x = -spanPad; x <= ARENA_WIDTH + spanPad; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 387);
    ctx.stroke();
  }
  for (let y = 0; y <= 387; y += 48) {
    ctx.beginPath();
    ctx.moveTo(-spanPad, y);
    ctx.lineTo(ARENA_WIDTH + spanPad, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#d4d4d8";
  ctx.fillRect(-spanPad, 383, ARENA_WIDTH + spanPad * 2, 4);
  ctx.fillStyle = "#e4e4e7";
  ctx.fillRect(-spanPad, 387, ARENA_WIDTH + spanPad * 2, ARENA_HEIGHT - 387);

  ctx.strokeStyle = "#d4d4d8";
  for (let x = -280 - spanPad; x <= ARENA_WIDTH + 280 + spanPad; x += 64) {
    ctx.beginPath();
    ctx.moveTo(ARENA_WIDTH / 2 + (x - ARENA_WIDTH / 2) * 0.55, 387);
    ctx.lineTo(x, ARENA_HEIGHT);
    ctx.stroke();
  }
  for (let y = 415; y < ARENA_HEIGHT; y += 34) {
    ctx.beginPath();
    ctx.moveTo(-spanPad, y);
    ctx.lineTo(ARENA_WIDTH + spanPad, y);
    ctx.stroke();
  }

  ctx.restore();
  drawTopHudScrim(ctx, 0.55, viewportPadX);
}

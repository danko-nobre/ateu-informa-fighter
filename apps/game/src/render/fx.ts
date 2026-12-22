import { isImageReady, type RenderAssets } from "./assets-types";

const FX_CELL = 256;

export interface ParticleLike {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly color: string;
  readonly alpha: number;
}

export function drawGoldenCoin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  radius = 22,
): void {
  const spinW = Math.max(radius * 0.36, radius * Math.abs(Math.cos(tick * 0.28)));
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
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
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(Math.round(x), Math.round(y));

  if (isImageReady(assets.fxAtlas)) {
    ctx.save();
    ctx.scale(dir || 1, 1);
    const pulse = 1 + Math.sin(tick * 0.5) * 0.05;
    ctx.scale(pulse, pulse);
    ctx.drawImage(
      assets.fxAtlas,
      fxCol * FX_CELL,
      FX_CELL,
      FX_CELL,
      FX_CELL,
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

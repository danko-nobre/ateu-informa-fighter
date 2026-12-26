export const HUD_FONT = '"Bahnschrift", "DIN Condensed", "Arial Narrow", "Impact", sans-serif';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function traceSlantedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  skew: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + skew, y);
  ctx.lineTo(x + w + skew, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
}

export function traceChamferRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

export function drawBadgeText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = "center",
): void {
  ctx.save();
  ctx.font = `italic 900 ${size}px ${HUD_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawHudText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = "left",
  italic = false,
  maxWidth?: number,
): void {
  ctx.save();
  ctx.font = `${italic ? "italic " : ""}900 ${size}px ${HUD_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, Math.round(size * 0.2));
  ctx.strokeStyle = "#07090f";
  if (maxWidth !== undefined) {
    ctx.strokeText(text, x, y, maxWidth);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y, maxWidth);
  } else {
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  ctx.restore();
}

export function drawNameplate(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  align: "left" | "right",
  accentColor: string,
  size = 15,
  maxWidth = 304,
): void {
  ctx.save();
  ctx.font = `italic 900 ${size}px ${HUD_FONT}`;
  const textW = Math.min(ctx.measureText(label).width, maxWidth);
  const padX = 12;
  const boxW = textW + padX * 2 + 6;
  const boxH = size + 7;
  const skew = align === "left" ? 6 : -6;
  const bx = align === "left" ? x : x - boxW;
  const by = y - boxH / 2;

  traceSlantedRect(ctx, bx, by, boxW, boxH, skew);
  ctx.fillStyle = "rgba(9, 11, 16, 0.9)";
  ctx.fill();

  ctx.save();
  traceSlantedRect(ctx, bx, by, boxW, boxH, skew);
  ctx.clip();
  const barX = align === "left" ? bx : bx + boxW - 6;
  traceSlantedRect(ctx, barX, by, 6, boxH, skew);
  ctx.fillStyle = accentColor;
  ctx.fill();
  ctx.restore();

  traceSlantedRect(ctx, bx, by, boxW, boxH, skew);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f8fafc";
  const textX = align === "left" ? bx + padX + 4 + skew * 0.5 : bx + boxW - padX - 4 + skew * 0.5;
  ctx.fillText(label, textX, y + 0.5, maxWidth);
  ctx.restore();
}

export interface LifeBarOptions {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly ratio: number;
  readonly displayRatio?: number;
  readonly fillFrom: "left" | "right";
  readonly skew: number;
  readonly tick: number;
  readonly accentStart: string;
  readonly accentEnd: string;
}

export function drawArcadeLifeBar(ctx: CanvasRenderingContext2D, opts: LifeBarOptions): void {
  const { x, y, w, h, skew, fillFrom, tick } = opts;
  const curr = clamp01(opts.ratio);
  const disp = clamp01(opts.displayRatio ?? curr);
  const danger = curr > 0 && curr <= 0.28;

  ctx.save();
  traceSlantedRect(ctx, x, y, w, h, skew);
  ctx.fillStyle = "#0b0f18";
  ctx.fill();

  ctx.save();
  traceSlantedRect(ctx, x, y, w, h, skew);
  ctx.clip();

  ctx.fillStyle = "rgba(127, 29, 29, 0.42)";
  ctx.fillRect(x - Math.abs(skew), y, w + Math.abs(skew) * 2, h);

  const dispW = disp * w;
  const currW = curr * w;

  if (dispW > currW) {
    const dx = fillFrom === "right" ? x + (w - dispW) : x;
    traceSlantedRect(ctx, dx, y, dispW, h, skew);
    ctx.fillStyle = "#f97316";
    ctx.fill();
  }

  if (currW > 0) {
    const cx = fillFrom === "right" ? x + (w - currW) : x;
    const grad = ctx.createLinearGradient(x + Math.min(0, skew), y, x + w + Math.max(0, skew), y);
    if (danger) {
      const pulse = Math.floor(tick / 8) % 2 === 0;
      grad.addColorStop(0, pulse ? "#ef4444" : "#dc2626");
      grad.addColorStop(1, pulse ? "#f97316" : "#b91c1c");
    } else {
      grad.addColorStop(0, opts.accentStart);
      grad.addColorStop(1, opts.accentEnd);
    }
    traceSlantedRect(ctx, cx, y, currW, h, skew);
    ctx.fillStyle = grad;
    ctx.fill();

    const hiH = Math.max(3, h * 0.28);
    const hiSkew = skew * (hiH / h);
    const topShift = skew - hiSkew;
    traceSlantedRect(ctx, cx + topShift, y, currW, hiH, hiSkew);
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.fill();
  }

  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const gx = x + (w / 4) * i;
    ctx.beginPath();
    ctx.moveTo(gx + skew, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  ctx.restore();

  traceSlantedRect(ctx, x, y, w, h, skew);
  ctx.strokeStyle = danger && Math.floor(tick / 8) % 2 === 0 ? "#fca5a5" : "#e2e8f0";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export interface MeterBarOptions {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly ratio: number;
  readonly fillFrom: "left" | "right";
  readonly skew: number;
  readonly tick: number;
  readonly color: string;
  readonly maxColor: string;
  readonly tag: string;
}

export function drawArcadeMeterBar(ctx: CanvasRenderingContext2D, opts: MeterBarOptions): void {
  const { x, y, w, h, skew, fillFrom, tick } = opts;
  const ratio = clamp01(opts.ratio);
  const isFull = ratio >= 1;

  ctx.save();
  traceSlantedRect(ctx, x, y, w, h, skew);
  ctx.fillStyle = "#0b0f18";
  ctx.fill();

  ctx.save();
  traceSlantedRect(ctx, x, y, w, h, skew);
  ctx.clip();

  const fillW = ratio * w;
  if (fillW > 0) {
    const fx = fillFrom === "right" ? x + (w - fillW) : x;
    traceSlantedRect(ctx, fx, y, fillW, h, skew);
    ctx.fillStyle =
      isFull && opts.maxColor !== opts.color
        ? Math.floor(tick / 6) % 2 === 0
          ? opts.maxColor
          : "#facc15"
        : opts.color;
    ctx.fill();

    const hiH = Math.max(2, h * 0.35);
    const hiSkew = skew * (hiH / h);
    const topShift = skew - hiSkew;
    traceSlantedRect(ctx, fx + topShift, y, fillW, hiH, hiSkew);
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    ctx.fill();
  }
  ctx.restore();

  traceSlantedRect(ctx, x, y, w, h, skew);
  ctx.strokeStyle = isFull ? "#fef08a" : "rgba(148, 163, 184, 0.72)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (opts.tag) {
    const tagX = fillFrom === "left" ? x - 6 : x + w + 8;
    drawHudText(
      ctx,
      opts.tag,
      tagX,
      y + h / 2,
      10,
      isFull ? "#facc15" : "#cbd5e1",
      fillFrom === "left" ? "right" : "left",
      true,
    );
  }
  ctx.restore();
}

export function drawCenterShield(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  topW: number,
  bottomW: number,
  h: number,
  borderColor: string,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - topW / 2, topY);
  ctx.lineTo(cx + topW / 2, topY);
  ctx.lineTo(cx + bottomW / 2, topY + h);
  ctx.lineTo(cx - bottomW / 2, topY + h);
  ctx.closePath();

  const grad = ctx.createLinearGradient(cx, topY, cx, topY + h);
  grad.addColorStop(0, "rgba(23, 29, 43, 0.96)");
  grad.addColorStop(1, "rgba(9, 11, 16, 0.98)");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export function drawRoundPips(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wins: number,
  total: number,
  dir: 1 | -1,
): void {
  const pipW = 18;
  const pipH = 8;
  const gap = 6;
  for (let i = 0; i < total; i++) {
    const px = dir === 1 ? x + i * (pipW + gap) : x - (i + 1) * pipW - i * gap;
    const filled = i < wins;
    ctx.save();
    traceSlantedRect(ctx, px, y, pipW, pipH, dir === 1 ? -5 : 5);
    ctx.fillStyle = filled ? "#facc15" : "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.strokeStyle = filled ? "#fef08a" : "#64748b";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawComboBadge(
  ctx: CanvasRenderingContext2D,
  combo: number,
  x: number,
  y: number,
  align: "left" | "right" = "left",
): void {
  if (combo < 2) return;
  ctx.save();
  const bx = align === "left" ? x : x - 118;
  traceSlantedRect(ctx, bx, y - 16, 118, 34, 8);
  ctx.fillStyle = "rgba(9, 11, 16, 0.9)";
  ctx.fill();

  ctx.save();
  traceSlantedRect(ctx, bx, y - 16, 118, 34, 8);
  ctx.clip();
  traceSlantedRect(ctx, bx, y - 16, 8, 34, 8);
  ctx.fillStyle = "#ef4444";
  ctx.fill();
  ctx.restore();

  traceSlantedRect(ctx, bx, y - 16, 118, 34, 8);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawHudText(ctx, String(combo), bx + 46, y + 1, 28, "#facc15", "center", true);
  drawHudText(ctx, "HITS!", bx + 88, y + 3, 14, "#f8fafc", "center", true);
  ctx.restore();
}

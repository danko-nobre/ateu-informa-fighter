import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  GROUND_Y,
  QTE_WINDOW_TICKS,
  STAGE_WIDTH,
} from "../game/constants";
import type {
  BurnoutGagEntity,
  CockatooEntity,
  ConspiracyWebEntity,
  Fighter,
  HistoryRewriteEntity,
  HitBurst,
  JetEntity,
  Particle,
  PodiumRantEntity,
  Projectile,
  ScreenCrack,
  ShockwaveEntity,
  StampedeEntity,
  TankEntity,
  TelegraphLine,
  VortexEntity,
} from "../game/types";
import { getSpriteCellSize, isImageReady, type RenderAssets } from "./assets-types";
import {
  drawCacatuaFrame,
  drawEnergyOrb,
  drawGoldenCoin,
  drawGoldenFrogFrame,
  drawParticleList,
  drawTintedVfxCell,
} from "./fx";
import { drawHudText, HUD_FONT, traceChamferRect, traceSlantedRect } from "./hud-primitives";

function drawProjectileLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  color: string,
  fontSize = 12,
): void {
  if (!text) return;
  ctx.font = `900 ${fontSize}px monospace`;
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#090b10";
  ctx.strokeText(text, 0, y);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, y);
}

function drawPowerCell(
  ctx: CanvasRenderingContext2D,
  assets: RenderAssets,
  col: number,
  row: number,
  size: number,
): boolean {
  if (!isImageReady(assets.fxPowers)) return false;
  const cell = getSpriteCellSize(assets.fxPowers, 4, 4);
  ctx.drawImage(
    assets.fxPowers,
    col * cell.w,
    row * cell.h,
    cell.w,
    cell.h,
    -size / 2,
    -size / 2,
    size,
    size,
  );
  return true;
}

function drawPropCell(
  ctx: CanvasRenderingContext2D,
  assets: RenderAssets,
  col: number,
  row: number,
  size: number,
): boolean {
  if (!isImageReady(assets.fxProps)) return false;
  const cell = getSpriteCellSize(assets.fxProps, 4, 4);
  ctx.drawImage(
    assets.fxProps,
    col * cell.w,
    row * cell.h,
    cell.w,
    cell.h,
    -size / 2,
    -size / 2,
    size,
    size,
  );
  return true;
}

export function drawJets(
  ctx: CanvasRenderingContext2D,
  jets: readonly JetEntity[],
  assets: RenderAssets,
): void {
  if (!isImageReady(assets.fxPowers)) return;
  const cell = getSpriteCellSize(assets.fxPowers, 4, 4);
  for (const jet of jets) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(Math.round(jet.x), Math.round(jet.y));
    ctx.scale(Math.sign(jet.vx) || 1, 1);
    ctx.drawImage(assets.fxPowers, 0, 0, cell.w, cell.h, -86, -86, 172, 172);
    ctx.restore();
  }
}

export function drawFishingTide(
  ctx: CanvasRenderingContext2D,
  tideTimer: number,
  tick: number,
): void {
  const fade = Math.min(1, tideTimer / 28);
  ctx.save();
  ctx.globalAlpha = fade * 0.72;
  const waterTop = GROUND_Y - 26;
  const grad = ctx.createLinearGradient(0, waterTop, 0, ARENA_HEIGHT);
  grad.addColorStop(0, "rgba(56, 189, 248, 0.45)");
  grad.addColorStop(0.4, "rgba(14, 165, 233, 0.65)");
  grad.addColorStop(1, "rgba(3, 105, 161, 0.85)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-240, ARENA_HEIGHT);
  for (let x = -240; x <= STAGE_WIDTH + 240; x += 40) {
    const waveY = waterTop + Math.sin(x * 0.03 + tick * 0.16) * 8;
    ctx.lineTo(x, waveY);
  }
  ctx.lineTo(STAGE_WIDTH + 240, ARENA_HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(224, 242, 254, 0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = -240; x <= STAGE_WIDTH + 240; x += 36) {
    const waveY = waterTop + Math.sin(x * 0.03 + tick * 0.16) * 8;
    if (x === -240) ctx.moveTo(x, waveY);
    else ctx.lineTo(x, waveY);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawProjectiles(
  ctx: CanvasRenderingContext2D,
  projectiles: readonly Projectile[],
  tick: number,
  assets: RenderAssets,
  fighters?: { readonly p1: Readonly<Fighter>; readonly p2: Readonly<Fighter> },
): void {
  const powersReady = isImageReady(assets.fxPowers);
  const pescadorFxReady = isImageReady(assets.pescadorMmtFx);
  for (const pr of projectiles) {
    if (pr.isHook && fighters) {
      const owner = pr.owner === "p1" ? fighters.p1 : fighters.p2;
      const rodX = owner.x + owner.facing * 52;
      const rodY = owner.y - 122;
      ctx.save();
      ctx.strokeStyle = "rgba(224, 242, 254, 0.9)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(rodX, rodY);
      ctx.lineTo(pr.x, pr.y);
      ctx.stroke();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(rodX, rodY);
      ctx.lineTo(pr.x, pr.y);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(Math.round(pr.x), Math.round(pr.y));
    const dir = Math.sign(pr.vx) || 1;

    if (pr.kind === "missile") {
      ctx.rotate(Math.atan2(pr.vy, pr.vx));
      drawPowerCell(ctx, assets, 1, 0, 84);
    } else if (pr.kind === "hmissile") {
      ctx.scale(dir, 1);
      drawPowerCell(ctx, assets, 1, 0, 88);
    } else if (pr.kind === "book") {
      ctx.rotate(tick * 0.22 * dir);
      drawPropCell(ctx, assets, 0, 0, 76);
    } else if (pr.kind === "templar_tome") {
      ctx.save();
      ctx.rotate(tick * 0.2 * dir);
      if (!drawPropCell(ctx, assets, 1, 0, 74)) {
        ctx.fillStyle = "#7f1d1d";
        ctx.fillRect(-24, -27, 42, 54);
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -38, "#fef08a", 11);
    } else if (pr.kind === "crepe_scroll") {
      ctx.save();
      ctx.rotate(tick * 0.24 * dir);
      if (!drawPropCell(ctx, assets, 3, 1, 78)) {
        ctx.fillStyle = "#d97706";
        ctx.fillRect(-24, -24, 48, 48);
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -40, "#fde68a", 11);
    } else if (pr.kind === "shock_bolt") {
      const pulse = 1 + Math.sin(tick * 0.65) * 0.09;
      const flightAngle = Math.atan2(pr.vy, Math.abs(pr.vx) || 0.01);
      ctx.save();
      ctx.scale(dir * pulse, pulse);
      ctx.rotate(flightAngle + Math.PI / 4 + Math.sin(tick * 0.9) * 0.08);
      if (!drawPowerCell(ctx, assets, 2, 1, 86)) {
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.lineTo(24, 0);
        ctx.stroke();
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -38, "#fef08a", 11);
    } else if (pr.kind === "scorpion_hook") {
      const hookDir = pr.hookReturning ? -dir : dir;
      ctx.save();
      ctx.scale(hookDir, 1);
      if (pescadorFxReady) {
        const halfW = assets.pescadorMmtFx.naturalWidth / 2;
        const halfH = assets.pescadorMmtFx.naturalHeight / 2;
        ctx.drawImage(assets.pescadorMmtFx, 0, 0, halfW, halfH, -52, -46, 104, 92);
      } else {
        drawPowerCell(ctx, assets, 1, 1, 88);
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -36, "#7dd3fc", 12);
    } else if (pr.kind === "bobber_trap") {
      const bob = pr.trapArmed ? Math.sin(tick * 0.25) * 3 : 0;
      const pulse = pr.trapArmed ? 1 + Math.sin(tick * 0.45) * 0.08 : 1;
      ctx.save();
      ctx.translate(0, bob);
      ctx.scale(pulse, pulse);
      if (pescadorFxReady) {
        const halfW = assets.pescadorMmtFx.naturalWidth / 2;
        const halfH = assets.pescadorMmtFx.naturalHeight / 2;
        ctx.drawImage(assets.pescadorMmtFx, halfW, 0, halfW, halfH, -38, -42, 76, 76);
      } else {
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      if (pr.trapArmed) {
        drawProjectileLabel(ctx, pr.text, -44, "#38bdf8", 11);
      }
    } else if (pr.kind === "pelegao_fish") {
      const angle = Math.atan2(pr.vy, Math.abs(pr.vx) || 1) * 0.55;
      ctx.save();
      ctx.scale(dir, 1);
      ctx.rotate(angle);
      if (pescadorFxReady) {
        const halfW = assets.pescadorMmtFx.naturalWidth / 2;
        const halfH = assets.pescadorMmtFx.naturalHeight / 2;
        ctx.drawImage(assets.pescadorMmtFx, 0, halfH, halfW, halfH, -44, -44, 88, 88);
      } else {
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -42, "#bae6fd", 11);
    } else if (pr.kind === "mate_splash") {
      const pulse = 1 + Math.sin(tick * 0.45) * 0.08;
      ctx.save();
      if (pr.trapArmed && isImageReady(assets.fxUniques)) {
        const cell = getSpriteCellSize(assets.fxUniques, 2, 2);
        ctx.scale(pulse, 0.46);
        ctx.drawImage(assets.fxUniques, 0, 0, cell.w, cell.h, -62, -74, 124, 124);
      } else {
        ctx.scale(dir * pulse, pulse);
        if (!drawPowerCell(ctx, assets, 3, 1, 90)) {
          ctx.fillStyle = "#22c55e";
          ctx.beginPath();
          ctx.ellipse(0, 0, 24, 15, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -42, "#86efac", 11);
    } else if (pr.kind === "backstab_knife") {
      ctx.save();
      ctx.rotate(Math.atan2(pr.vy, pr.vx) + Math.PI / 4);
      if (!drawPropCell(ctx, assets, 3, 0, 62)) {
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(-20, -4, 40, 8);
      }
      ctx.restore();
    } else if (pr.kind === "poop") {
      const flightAngle = Math.atan2(pr.vy, Math.abs(pr.vx) || 0.01);
      const wobble = Math.sin(tick * 0.45) * 0.08;
      ctx.save();
      ctx.scale(dir, 1);
      ctx.rotate(flightAngle + 0.35 + wobble);
      if (isImageReady(assets.deputadoReelsFx)) {
        const halfW = assets.deputadoReelsFx.naturalWidth / 2;
        const halfH = assets.deputadoReelsFx.naturalHeight / 2;
        ctx.drawImage(assets.deputadoReelsFx, 0, 0, halfW, halfH, -44, -44, 88, 88);
      } else {
        ctx.fillStyle = "#78350f";
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -44, "#fde68a", 11);
    } else if (pr.kind === "pipe_smoke") {
      const pulse = 1 + Math.sin(tick * 0.32) * 0.08;
      ctx.save();
      ctx.scale(dir * pulse, pulse);
      if (!drawPowerCell(ctx, assets, 2, 3, 96)) {
        ctx.fillStyle = "rgba(120, 113, 108, 0.52)";
        ctx.beginPath();
        ctx.arc(-28, 4, 22, 0, Math.PI * 2);
        ctx.arc(0, -4, 28, 0, Math.PI * 2);
        ctx.arc(26, 2, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -44, "#f5f5f4", 12);
    } else if (pr.kind === "fake_mustang") {
      const bounce = Math.sin(tick * 0.65) * 2;
      ctx.save();
      ctx.translate(0, bounce);
      ctx.scale(dir, 1);
      if (!drawPropCell(ctx, assets, 0, 2, 144)) {
        ctx.fillStyle = "#64748b";
        ctx.fillRect(-52, -16, 104, 28);
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -40, "#facc15", 13);
    } else if (pr.kind === "guitar_note") {
      const pulse = 1 + Math.sin(tick * 0.42) * 0.1;
      ctx.save();
      ctx.scale(pulse, pulse);
      ctx.rotate(Math.sin(tick * 0.3) * 0.14);
      if (!drawPowerCell(ctx, assets, 3, 3, 72)) {
        drawProjectileLabel(ctx, pr.text, 4, "#facc15", 26);
      }
      ctx.restore();
    } else if (pr.kind === "shopee_box") {
      ctx.save();
      ctx.rotate(Math.sin(tick * 0.25) * 0.14);
      if (!drawPropCell(ctx, assets, 1, 2, 82)) {
        ctx.fillStyle = "#c27838";
        ctx.fillRect(-26, -24, 52, 48);
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -42, "#fb923c", 11);
    } else if (pr.kind === "mustang_part") {
      ctx.save();
      ctx.rotate(tick * 0.35 * dir);
      if (!drawPropCell(ctx, assets, 0, 1, 66)) {
        ctx.fillStyle = "#64748b";
        ctx.fillRect(-20, -10, 40, 20);
      }
      ctx.restore();
    } else if (pr.kind === "mega_wave") {
      const pulse = 1 + Math.sin(tick * 0.4) * 0.08;
      ctx.save();
      ctx.scale(dir * pulse, pulse);
      if (!drawPowerCell(ctx, assets, 1, 3, 96)) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(-10, 0, 24, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -44, "#fde047", 12);
    } else if (pr.kind === "cancel_tweet") {
      ctx.save();
      ctx.rotate(Math.sin(tick * 0.22) * 0.08);
      if (!drawPropCell(ctx, assets, 2, 1, 96)) {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(-44, -22, 88, 44);
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -42, "#fb7185", 11);
    } else if (pr.kind === "rgb_keyboard") {
      ctx.save();
      ctx.rotate(tick * 0.26 * dir);
      if (!drawPropCell(ctx, assets, 1, 3, 96)) {
        ctx.fillStyle = "#18181b";
        ctx.fillRect(-36, -13, 72, 26);
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -36, "#e879f9", 11);
    } else if (pr.kind === "ratio_spam") {
      const pulse = 1 + Math.sin(tick * 0.4) * 0.07;
      ctx.save();
      ctx.scale(pulse, pulse);
      ctx.rotate(Math.sin(tick * 0.28) * 0.08);
      if (!drawPowerCell(ctx, assets, 0, 2, 96)) {
        ctx.fillStyle = "#581c87";
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2.5;
        ctx.fillRect(-36, -13, 72, 26);
        ctx.strokeRect(-36, -13, 72, 26);
      }
      ctx.restore();
    } else if (pr.kind === "ban") {
      const pulse = 1 + Math.sin(tick * 0.45) * 0.08;
      ctx.save();
      ctx.scale(dir * pulse, pulse);
      ctx.rotate(Math.sin(tick * 0.5) * 0.14);
      if (!drawPowerCell(ctx, assets, 1, 2, 124)) {
        ctx.restore();
        drawEnergyOrb(ctx, assets, pr.x, pr.y, dir, tick, 1, 116, pr.text, "#ffffff", 16);
        continue;
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -56, "#fef08a", 16);
    } else if (pr.kind === "ice") {
      const pulse = 1 + Math.sin(tick * 0.38) * 0.07;
      ctx.save();
      ctx.scale(dir * pulse, pulse);
      ctx.rotate(Math.PI / 4 + Math.sin(tick * 0.3) * 0.08);
      if (!drawPowerCell(ctx, assets, 2, 2, 96)) {
        ctx.restore();
        drawEnergyOrb(ctx, assets, pr.x, pr.y, dir, tick, 0, 92, pr.text, "#ffffff", 13);
        continue;
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -44, "#a5f3fc", 12);
    } else if (pr.kind === "sectario") {
      const pulse = 1 + Math.sin(tick * 0.45) * 0.09;
      ctx.save();
      ctx.scale(dir * pulse, pulse);
      if (!drawPowerCell(ctx, assets, 3, 2, 118)) {
        ctx.restore();
        drawEnergyOrb(ctx, assets, pr.x, pr.y, dir, tick, 1, 116, pr.text, "#ffffff", 16);
        continue;
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -52, "#fef08a", 15);
    } else if (pr.kind === "clarity_bolt") {
      const pulse = 1 + Math.sin(tick * 0.48) * 0.08;
      ctx.save();
      ctx.scale(dir * pulse, pulse);
      if (!drawGoldenFrogFrame(ctx, assets.goldenFrogAtlas, 7, -64, -56, 128, 112)) {
        ctx.restore();
        drawEnergyOrb(ctx, assets, pr.x, pr.y, dir, tick, 0, 94, pr.text, "#fef08a", 13);
        continue;
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, -38, "#fef08a", 12);
    } else if (pr.kind === "golden_frog") {
      const hopY = -Math.abs(Math.sin(tick * 0.28)) * 28;
      const frogFrame = Math.floor(tick / 10) % 2 === 1 ? 5 : 3;
      ctx.save();
      ctx.translate(0, hopY);
      ctx.fillStyle = "rgba(250, 204, 21, 0.24)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 86, 66, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.scale(dir, 1);
      if (!drawGoldenFrogFrame(ctx, assets.goldenFrogAtlas, frogFrame, -93, -82, 186, 164)) {
        ctx.restore();
        drawEnergyOrb(ctx, assets, pr.x, pr.y, dir, tick, 1, 126, pr.text, "#fef08a", 16);
        continue;
      }
      ctx.restore();
      drawProjectileLabel(ctx, pr.text, hopY - 84, "#fde047", 16);
    } else if (pr.kind === "golden_coin") {
      ctx.save();
      ctx.rotate(tick * 0.16 * dir);
      if (!drawPropCell(ctx, assets, 1, 1, 60)) {
        ctx.restore();
        drawGoldenCoin(ctx, assets, pr.x, pr.y, tick, 24);
        continue;
      }
      ctx.restore();
    } else if (powersReady) {
      const fxCol: 0 | 1 | 2 = pr.kind === "rant" ? 0 : 2;
      ctx.restore();
      drawEnergyOrb(
        ctx,
        assets,
        pr.x,
        pr.y,
        dir,
        tick,
        fxCol,
        92,
        pr.text,
        pr.kind === "rant" ? "#fef08a" : "#ffffff",
        13,
      );
      continue;
    }
    ctx.restore();
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: readonly Particle[]): void {
  drawParticleList(
    ctx,
    particles.map((pt) => ({
      x: pt.x,
      y: pt.y,
      size: pt.size,
      color: pt.color,
      alpha: pt.life / pt.maxLife,
    })),
  );
}

export function drawHitBursts(
  ctx: CanvasRenderingContext2D,
  bursts: readonly HitBurst[],
  assets: RenderAssets,
): void {
  for (const hb of bursts) {
    const progress = 1 - hb.life / Math.max(1, hb.maxLife);
    const alpha = Math.max(0, 1 - progress * progress);
    const isHeavy = hb.kind === "heavy";
    const isBlock = hb.kind === "block";
    const outerColor = isBlock
      ? "#38bdf8"
      : hb.owner === "p2"
        ? "#ef4444"
        : hb.owner === "p1"
          ? "#facc15"
          : isHeavy
            ? "#facc15"
            : "#ef4444";
    const impactRow = isBlock ? 2 : isHeavy ? 1 : 0;
    const impactCol = Math.min(3, Math.floor(progress * 4));
    const impactSize = isHeavy ? 148 : isBlock ? 156 : 104;

    ctx.save();
    ctx.translate(Math.round(hb.x), Math.round(hb.y));
    ctx.scale(isBlock ? -hb.facing : hb.facing, 1);

    if (
      drawTintedVfxCell(
        ctx,
        assets.vfxTintBuffer,
        assets.vfxImpacts,
        impactCol,
        impactRow,
        4,
        4,
        -impactSize / 2,
        -impactSize / 2,
        impactSize,
        impactSize,
        outerColor,
        alpha,
        true,
      )
    ) {
      ctx.restore();
      continue;
    }

    const maxR = isHeavy ? 68 : isBlock ? 46 : 42;
    const r = 12 + progress * maxR;
    const rays = isHeavy ? 10 : 6;
    const coreColor = isBlock ? "#e0f2fe" : "#ffffff";

    ctx.globalAlpha = alpha;
    if (progress < 0.35) {
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(0, 0, (1 - progress / 0.35) * (isHeavy ? 28 : 16), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = outerColor;
    ctx.lineWidth = Math.max(1.5, (1 - progress) * (isHeavy ? 7 : 4.5));
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = coreColor;
    ctx.lineWidth = Math.max(1.2, (1 - progress) * (isHeavy ? 4.5 : 3));
    ctx.lineCap = "round";
    for (let i = 0; i < rays; i++) {
      const angle = (i / rays) * Math.PI * 2 + (isBlock ? Math.PI / 6 : 0.2 * hb.facing);
      const inner = r * 0.45;
      const outer = r * (isHeavy ? 1.42 : 1.18);
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ctx.stroke();
    }

    ctx.restore();
  }
}

export function drawVortex(
  ctx: CanvasRenderingContext2D,
  vortex: Readonly<VortexEntity>,
  tick: number,
  assets: RenderAssets,
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(Math.round(vortex.x), Math.round(vortex.y));
  const pulse = 1 + Math.sin(tick * 0.32) * 0.09;
  ctx.scale(pulse, pulse);
  ctx.rotate(tick * 0.14);
  if (drawPowerCell(ctx, assets, 0, 3, 192)) {
    ctx.restore();
    return;
  }
  const rad = 45 + Math.sin(tick * 0.4) * 14;
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, rad + 36, tick * 0.15, tick * 0.15 + Math.PI * 1.5);
  ctx.stroke();
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, rad, -tick * 0.2, -tick * 0.2 + Math.PI * 1.4);
  ctx.stroke();
  ctx.fillStyle = "rgba(220,38,38,0.24)";
  ctx.beginPath();
  ctx.arc(0, 0, rad + 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShockwaves(
  ctx: CanvasRenderingContext2D,
  shockwaves: readonly ShockwaveEntity[],
  tick: number,
  assets: RenderAssets,
): void {
  for (const sw of shockwaves) {
    const outerColor = sw.color ?? "#ef4444";
    const innerColor = sw.drainColor ?? (sw.color ? "#f5d0fe" : "#fef08a");
    const telegraph = sw.telegraph ?? 0;
    const maxTelegraph = Math.max(1, sw.maxTelegraph ?? 24);

    if (telegraph > 0) {
      const charge = 1 - telegraph / maxTelegraph;
      const pulse = 0.55 + 0.45 * Math.sin(tick * 0.65);
      const rx = sw.maxR;
      const ry = sw.maxR * 0.28;
      const vfxFrame = Math.min(3, Math.floor(charge * 4));

      ctx.save();
      ctx.translate(Math.round(sw.x), Math.round(sw.y - 4));

      ctx.fillStyle = outerColor;
      ctx.globalAlpha = 0.1 + charge * 0.16;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * charge, ry * charge, 0, 0, Math.PI * 2);
      ctx.fill();

      drawTintedVfxCell(
        ctx,
        assets.vfxTintBuffer,
        assets.vfxAoe,
        vfxFrame,
        0,
        4,
        4,
        -rx,
        -ry * 1.5,
        rx * 2,
        ry * 3,
        outerColor,
        0.55 + pulse * 0.35,
        true,
      );

      ctx.globalAlpha = 0.65 + pulse * 0.35;
      ctx.strokeStyle = charge > 0.72 ? "#facc15" : outerColor;
      ctx.lineWidth = 2.5 + charge * 2;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -tick * 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = innerColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(8, rx * charge), Math.max(3, ry * charge), 0, 0, Math.PI * 2);
      ctx.stroke();

      drawHudText(
        ctx,
        sw.drainMeter ? "⚠ DEBUFF EM ÁREA!" : "⚠ ÁREA!",
        0,
        -ry - 20,
        12,
        charge > 0.7 ? "#fef08a" : innerColor,
        "center",
        true,
      );
      ctx.restore();
      continue;
    }

    const blastProgress = Math.max(0, Math.min(1, sw.r / Math.max(1, sw.maxR)));
    const alpha = Math.max(0, 1 - blastProgress);
    const vfxFrame = Math.min(3, Math.floor(blastProgress * 4));
    const blastW = sw.maxR * 2;
    const blastH = sw.maxR * 1.1;

    ctx.save();
    ctx.translate(Math.round(sw.x), Math.round(sw.y - 6));

    if (sw.color === "#22c55e" && isImageReady(assets.fxUniques)) {
      const cell = getSpriteCellSize(assets.fxUniques, 2, 2);
      const geyserH = 190 + blastProgress * 70;
      const geyserW = 196;
      ctx.save();
      ctx.globalAlpha = Math.min(1, alpha * 1.15);
      ctx.drawImage(
        assets.fxUniques,
        0,
        0,
        cell.w,
        cell.h,
        -geyserW / 2,
        -geyserH + 14,
        geyserW,
        geyserH,
      );
      ctx.restore();
    }

    drawTintedVfxCell(
      ctx,
      assets.vfxTintBuffer,
      assets.vfxAoe,
      vfxFrame,
      1,
      4,
      4,
      -blastW / 2,
      -blastH * 0.78,
      blastW,
      blastH,
      outerColor,
      alpha * 0.92,
      true,
    );

    if (sw.drainMeter) {
      drawTintedVfxCell(
        ctx,
        assets.vfxTintBuffer,
        assets.vfxAoe,
        vfxFrame,
        3,
        4,
        4,
        -blastW * 0.42,
        -blastH * 0.9,
        blastW * 0.84,
        blastH * 0.95,
        innerColor,
        alpha * 0.85,
        false,
      );
    }

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(0, 0, sw.r, sw.r * 0.28, 0, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = innerColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, sw.r * 0.85, sw.r * 0.22, 0, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }
}

const CONSPIRACY_PINS = [
  { x: 185, y: 122, label: "FORO DE SP" },
  { x: 430, y: 92, label: "GEORGE SOROS" },
  { x: 645, y: 186, label: "GRAMSCISMO" },
  { x: 825, y: 118, label: "FETO NA PEPSI" },
  { x: 1075, y: 96, label: "TERRA PLANA?" },
] as const;

export function drawConspiracyWeb(
  ctx: CanvasRenderingContext2D,
  web: Readonly<ConspiracyWebEntity>,
  tick: number,
  assets: RenderAssets,
): void {
  const fade = Math.min(1, web.timer / 24);
  ctx.save();
  ctx.globalAlpha = fade * 0.88;

  ctx.fillStyle = "rgba(18, 10, 16, 0.32)";
  ctx.fillRect(-300, 0, STAGE_WIDTH + 600, ARENA_HEIGHT);

  ctx.strokeStyle = "rgba(239, 68, 68, 0.72)";
  ctx.lineWidth = 2;
  for (let i = 0; i < CONSPIRACY_PINS.length; i++) {
    const a = CONSPIRACY_PINS[i];
    const b = CONSPIRACY_PINS[(i + 1) % CONSPIRACY_PINS.length];
    const c = CONSPIRACY_PINS[(i + 2) % CONSPIRACY_PINS.length];
    if (!a || !b || !c) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
  }

  for (const pin of CONSPIRACY_PINS) {
    ctx.fillStyle = "#fef3c7";
    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 2;
    ctx.fillRect(pin.x - 52, pin.y - 12, 104, 22);
    ctx.strokeRect(pin.x - 52, pin.y - 12, 104, 22);
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(pin.x, pin.y - 12, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1c1917";
    ctx.font = "900 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText(pin.label, pin.x, pin.y + 3);
  }

  for (const td of web.tendrils) {
    if (td.delay > 0) continue;
    if (td.telegraph > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(tick * 0.7);
      ctx.fillStyle = `rgba(239, 68, 68, ${0.25 + pulse * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(td.x, GROUND_Y, 44, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.font = "900 12px monospace";
      ctx.textAlign = "center";
      ctx.fillText("⚠ CONSPIRAÇÃO!", td.x, GROUND_Y - 18);
    } else if (td.active > 0) {
      const ratio = Math.min(1, td.active / 12);
      const height = 210 * ratio;
      if (isImageReady(assets.fxProps)) {
        const cell = getSpriteCellSize(assets.fxProps, 4, 4);
        const w = 156;
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(
          assets.fxProps,
          2 * cell.w,
          0,
          cell.w,
          cell.h,
          td.x - w / 2,
          GROUND_Y - height + 14,
          w,
          height,
        );
        ctx.restore();
      } else {
        ctx.strokeStyle = "#dc2626";
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(td.x, GROUND_Y);
        ctx.quadraticCurveTo(td.x - 24, GROUND_Y - height * 0.45, td.x + 12, GROUND_Y - height);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

export function drawHistoryRewrite(
  ctx: CanvasRenderingContext2D,
  rewrite: Readonly<HistoryRewriteEntity>,
): void {
  const fade = Math.min(1, rewrite.timer / 24);
  ctx.save();
  ctx.globalAlpha = fade * 0.9;

  ctx.fillStyle = "rgba(245, 222, 179, 0.24)";
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  ctx.strokeStyle = "rgba(120, 53, 15, 0.55)";
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 86, ARENA_WIDTH - 36, ARENA_HEIGHT - 104);

  ctx.fillStyle = "rgba(254, 243, 199, 0.92)";
  ctx.strokeStyle = "#991b1b";
  ctx.lineWidth = 3;
  ctx.fillRect(ARENA_WIDTH / 2 - 340, 102, 680, 54);
  ctx.strokeRect(ARENA_WIDTH / 2 - 340, 102, 680, 54);

  ctx.textAlign = "center";
  ctx.fillStyle = "#991b1b";
  ctx.font = "900 13px monospace";
  ctx.fillText("REGISTRO HISTÓRICO OFICIAL • FONTE: CONFIA NO PAI", ARENA_WIDTH / 2, 122);
  ctx.fillStyle = "#1c1917";
  ctx.font = "900 12px monospace";
  ctx.fillText(
    '"NÃO ENCONTRAMOS EVIDÊNCIAS DE QUE ESSE PERSONAGEM PARTICIPOU DA LUTA."',
    ARENA_WIDTH / 2,
    144,
  );
  ctx.restore();
}

export function drawTanks(
  ctx: CanvasRenderingContext2D,
  tanks: readonly TankEntity[],
  assets: RenderAssets,
): void {
  const ready = isImageReady(assets.fxProps);
  const cell = ready ? getSpriteCellSize(assets.fxProps, 4, 4) : null;
  for (const tk of tanks) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(Math.round(tk.x), Math.round(tk.y));
    ctx.scale(Math.sign(tk.vx) || 1, 1);
    if (ready && cell) {
      ctx.drawImage(assets.fxProps, 3 * cell.w, 2 * cell.h, cell.w, cell.h, -84, -124, 168, 168);
      ctx.restore();
      continue;
    }
    ctx.fillStyle = "#1c1917";
    ctx.fillRect(-48, -22, 96, 22);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 3;
    ctx.strokeRect(-48, -22, 96, 22);
    ctx.fillStyle = "#3f4f26";
    ctx.fillRect(-42, -42, 84, 22);
    ctx.strokeRect(-42, -42, 84, 22);
    ctx.restore();
  }
}

export function drawCockatoos(
  ctx: CanvasRenderingContext2D,
  cockatoos: readonly CockatooEntity[],
  tick: number,
  assets: RenderAssets,
): void {
  if (!isImageReady(assets.cacatuaAtlas)) return;
  for (const ck of cockatoos) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(Math.round(ck.x), Math.round(ck.y));
    ctx.scale(Math.sign(ck.vx) || 1, 1);
    const wingFrame = Math.floor(tick / 4) % 8;
    drawCacatuaFrame(ctx, assets.cacatuaAtlas, wingFrame, 216);
    ctx.restore();
  }
}

export function drawStampede(
  ctx: CanvasRenderingContext2D,
  stampede: readonly StampedeEntity[],
  tick: number,
  assets: RenderAssets,
): void {
  for (const st of stampede) {
    const img = assets.ensureSprite(st.sheetKey);
    const meta = assets.spriteMeta[st.sheetKey];
    if (!isImageReady(img)) continue;
    const cell = getSpriteCellSize(img, meta.cols, meta.rows);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(
      Math.round(st.x),
      Math.round(st.y - Math.abs(Math.sin(tick * 0.4 + st.x * 0.05)) * 18),
    );
    ctx.scale(Math.sign(st.vx) || 1, 1);
    const frame = Math.floor(tick / 5) % 2;
    ctx.drawImage(img, frame * cell.w, 0, cell.w, cell.h, -54, -104, 108, 108);
    ctx.restore();
  }
}

const CRACK_POINTS: readonly (readonly [number, number])[] = [
  [ARENA_WIDTH / 2, 0],
  [ARENA_WIDTH / 2 - 22, 108],
  [ARENA_WIDTH / 2 + 28, 218],
  [ARENA_WIDTH / 2 - 26, 344],
  [ARENA_WIDTH / 2 + 18, 448],
  [ARENA_WIDTH / 2 - 8, ARENA_HEIGHT],
];

function traceCrackSide(ctx: CanvasRenderingContext2D, side: "left" | "right"): void {
  ctx.beginPath();
  if (side === "left") {
    ctx.moveTo(0, 0);
    for (const [px, py] of CRACK_POINTS) ctx.lineTo(px, py);
    ctx.lineTo(0, ARENA_HEIGHT);
  } else {
    ctx.moveTo(ARENA_WIDTH, 0);
    for (const [px, py] of CRACK_POINTS) ctx.lineTo(px, py);
    ctx.lineTo(ARENA_WIDTH, ARENA_HEIGHT);
  }
  ctx.closePath();
}

function traceCrackSeam(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  CRACK_POINTS.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
}

function drawKeycapCanvas(
  ctx: CanvasRenderingContext2D,
  label: string,
  cx: number,
  cy: number,
  w: number,
  h: number,
  highlight: boolean,
): void {
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.save();
  ctx.fillStyle = "#090b10";
  ctx.beginPath();
  ctx.roundRect(x, y + 3, w, h, 5);
  ctx.fill();
  ctx.fillStyle = highlight ? "#facc15" : "#1e293b";
  ctx.strokeStyle = highlight ? "#fef08a" : "#94a3b8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h - 2, 4.5);
  ctx.fill();
  ctx.stroke();
  ctx.font = `900 13px ${HUD_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = highlight ? "#090b10" : "#f8fafc";
  ctx.fillText(label, cx, cy);
  ctx.restore();
}

export function drawScreenCrack(
  ctx: CanvasRenderingContext2D,
  crack: Readonly<ScreenCrack>,
  tick: number,
  assets: RenderAssets,
): void {
  const progress = crack.qteNeeded > 0 ? Math.min(1, crack.qteHits / crack.qteNeeded) : 0;
  const inQte = !crack.resolved && crack.qteTimer > 0;
  const severity = inQte ? 1 - progress * 0.65 : crack.invertedTimer > 0 ? 0.55 : 0.2;
  const wobble = Math.sin(tick * 0.45) * 2.5 * severity;
  const gap = (inQte ? 20 : 12) * severity + Math.abs(wobble);
  const drop = (inQte ? 18 : 10) * severity;
  const tilt = (inQte ? 0.038 : 0.02) * severity;
  const chroma = Math.round((inQte ? 7 : 4) * severity);

  const snap = assets.crackBuffer;
  const snapCtx = snap.getContext("2d");
  if (snapCtx && ctx.canvas.width > 0 && ctx.canvas.height > 0) {
    snapCtx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    snapCtx.drawImage(ctx.canvas, 0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    ctx.save();
    ctx.fillStyle = "#05070d";
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    const seamGlow = ctx.createLinearGradient(ARENA_WIDTH / 2 - 48, 0, ARENA_WIDTH / 2 + 48, 0);
    seamGlow.addColorStop(0, "rgba(239, 68, 68, 0)");
    seamGlow.addColorStop(0.5, "rgba(239, 68, 68, 0.55)");
    seamGlow.addColorStop(1, "rgba(34, 211, 238, 0)");
    ctx.fillStyle = seamGlow;
    ctx.fillRect(ARENA_WIDTH / 2 - 48, 0, 96, ARENA_HEIGHT);

    const drawHalf = (side: "left" | "right") => {
      const sign = side === "left" ? -1 : 1;
      const pivotX = side === "left" ? 0 : ARENA_WIDTH;
      ctx.save();
      ctx.translate(pivotX + sign * gap, ARENA_HEIGHT + drop * (side === "right" ? 1.15 : 0.9));
      ctx.rotate(sign * tilt);
      ctx.translate(-pivotX, -ARENA_HEIGHT);
      traceCrackSide(ctx, side);
      ctx.clip();
      ctx.drawImage(snap, 0, 0);

      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.24;
      ctx.drawImage(snap, -chroma, 0);
      ctx.globalAlpha = 0.2;
      ctx.drawImage(snap, chroma, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;

      ctx.fillStyle = side === "left" ? "rgba(239, 68, 68, 0.14)" : "rgba(34, 211, 238, 0.12)";
      ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

      traceCrackSeam(ctx);
      ctx.strokeStyle = side === "left" ? "#ef4444" : "#22d3ee";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    };

    drawHalf("left");
    drawHalf("right");
    ctx.restore();
  }

  ctx.save();
  if (inQte) {
    const pw = 368;
    const ph = 104;
    const px = ARENA_WIDTH / 2 - pw / 2;
    const py = 102;
    const pulse = tick % 12 < 6;

    traceChamferRect(ctx, px, py, pw, ph, 12);
    ctx.fillStyle = "rgba(9, 11, 16, 0.92)";
    ctx.fill();
    ctx.strokeStyle = pulse ? "#ef4444" : "#facc15";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    drawHudText(ctx, "PARTIDO RACHANDO!!", ARENA_WIDTH / 2, py + 20, 18, "#ef4444", "center", true);

    const bounceY = pulse ? -2 : 1;
    drawHudText(ctx, "APERTE", ARENA_WIDTH / 2 - 96, py + 48, 12, "#e2e8f0", "right", true);
    drawKeycapCanvas(ctx, "J", ARENA_WIDTH / 2 - 66, py + 48 + bounceY, 34, 24, pulse);
    drawHudText(ctx, "OU", ARENA_WIDTH / 2 - 30, py + 48, 11, "#94a3b8", "center", false);
    drawKeycapCanvas(ctx, "ESPAÇO", ARENA_WIDTH / 2 + 42, py + 48 + bounceY, 86, 24, pulse);

    const barX = px + 22;
    const barY = py + 70;
    const barW = pw - 44;
    const barH = 12;
    traceSlantedRect(ctx, barX, barY, barW, barH, 5);
    ctx.fillStyle = "#1e293b";
    ctx.fill();
    if (progress > 0) {
      ctx.save();
      traceSlantedRect(ctx, barX, barY, barW, barH, 5);
      ctx.clip();
      const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0, "#facc15");
      grad.addColorStop(1, "#22c55e");
      ctx.fillStyle = grad;
      ctx.fillRect(barX, barY, barW * progress, barH);
      ctx.restore();
    }
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 1.6;
    traceSlantedRect(ctx, barX, barY, barW, barH, 5);
    ctx.stroke();

    for (let s = 1; s < crack.qteNeeded; s++) {
      const sx = barX + (barW / crack.qteNeeded) * s;
      ctx.strokeStyle = "rgba(9, 11, 16, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx + 3, barY);
      ctx.lineTo(sx - 3, barY + barH);
      ctx.stroke();
    }

    const timeRatio = Math.max(0, Math.min(1, crack.qteTimer / QTE_WINDOW_TICKS));
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(barX, barY + barH + 5, barW * timeRatio, 3.5);
  } else if (crack.invertedTimer > 0) {
    const pillW = 310;
    const pillH = 26;
    const pillX = ARENA_WIDTH / 2 - pillW / 2;
    const pillY = 92;
    traceSlantedRect(ctx, pillX, pillY, pillW, pillH, 7);
    ctx.fillStyle = "rgba(9, 11, 16, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.stroke();
    drawHudText(
      ctx,
      "⇄ INVERTIDO  •  ✕ XINGAR / ULTIMATE",
      ARENA_WIDTH / 2,
      pillY + 13.5,
      12,
      "#fca5a5",
      "center",
      true,
    );
  }
  ctx.restore();
}

export function drawPodiumRantBack(
  ctx: CanvasRenderingContext2D,
  rant: Readonly<PodiumRantEntity>,
  tick: number,
  assets: RenderAssets,
): void {
  const fade = Math.min(1, rant.timer / 16, (rant.maxTimer - rant.timer + 1) / 10);
  ctx.save();
  ctx.globalAlpha = fade;

  const frameW = 216;
  const frameH = 340;
  const frameX = Math.max(18, Math.min(STAGE_WIDTH - frameW - 18, rant.x - frameW / 2));
  const frameY = Math.max(76, rant.y - frameH + 14);

  ctx.fillStyle = "rgba(37, 99, 235, 0.14)";
  ctx.strokeStyle = "rgba(244, 63, 94, 0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(frameX, frameY, frameW, frameH, 16);
  ctx.fill();
  ctx.stroke();

  if (isImageReady(assets.deputadoReelsFx)) {
    const halfW = assets.deputadoReelsFx.naturalWidth / 2;
    const halfH = assets.deputadoReelsFx.naturalHeight / 2;
    const ringX = rant.x - rant.facing * 68;
    const pulse = 1 + Math.sin(tick * 0.25) * 0.04;
    ctx.save();
    ctx.translate(ringX, rant.y - 115);
    ctx.scale(pulse, pulse);
    ctx.drawImage(assets.deputadoReelsFx, halfW, halfH, halfW, halfH, -88, -110, 176, 220);
    ctx.restore();
  }

  ctx.restore();
}

export function drawPodiumRantFront(
  ctx: CanvasRenderingContext2D,
  rant: Readonly<PodiumRantEntity>,
  tick: number,
  assets: RenderAssets,
): void {
  const fade = Math.min(1, rant.timer / 16, (rant.maxTimer - rant.timer + 1) / 10);
  ctx.save();
  ctx.globalAlpha = fade;

  if (isImageReady(assets.deputadoReelsFx)) {
    const halfW = assets.deputadoReelsFx.naturalWidth / 2;
    const halfH = assets.deputadoReelsFx.naturalHeight / 2;
    ctx.save();
    ctx.translate(Math.round(rant.x + rant.facing * 8), Math.round(rant.y + 8));
    ctx.scale(rant.facing, 1);
    ctx.drawImage(assets.deputadoReelsFx, 0, halfH, halfW, halfH, -78, -148, 156, 156);
    ctx.restore();
  }

  const frameW = 216;
  const frameH = 340;
  const frameX = Math.max(18, Math.min(STAGE_WIDTH - frameW - 18, rant.x - frameW / 2));
  const frameY = Math.max(76, rant.y - frameH + 14);

  if (isImageReady(assets.fxUniques)) {
    const cell = getSpriteCellSize(assets.fxUniques, 2, 2);
    ctx.drawImage(
      assets.fxUniques,
      cell.w,
      cell.h,
      cell.w,
      cell.h,
      frameX - 36,
      frameY - 12,
      frameW + 72,
      frameH + 24,
    );
  }

  const blink = tick % 18 < 10;

  ctx.fillStyle = "rgba(9, 11, 16, 0.85)";
  ctx.beginPath();
  ctx.roundRect(frameX + 10, frameY + 10, 108, 22, 6);
  ctx.fill();
  ctx.fillStyle = blink ? "#ef4444" : "#991b1b";
  ctx.beginPath();
  ctx.arc(frameX + 22, frameY + 21, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "900 11px monospace";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("REELS 9:16", frameX + 33, frameY + 21);

  const views = (180 + Math.floor((rant.maxTimer - rant.timer) * 1.4)).toString();
  ctx.fillStyle = "rgba(9, 11, 16, 0.85)";
  ctx.beginPath();
  ctx.roundRect(frameX + frameW - 76, frameY + 10, 66, 22, 6);
  ctx.fill();
  ctx.fillStyle = "#f43f5e";
  ctx.textAlign = "right";
  ctx.fillText(`${views}M ♥`, frameX + frameW - 16, frameY + 21);

  ctx.restore();
}

export function drawBurnoutGag(
  ctx: CanvasRenderingContext2D,
  gag: Readonly<BurnoutGagEntity>,
  assets: RenderAssets,
): void {
  const img = assets.ensureSprite("capitao_burnout");
  const meta = assets.spriteMeta.capitao_burnout;
  if (!isImageReady(img)) return;
  const cell = getSpriteCellSize(img, meta.cols, meta.rows);
  const alpha = Math.min(1, gag.timer / 16);
  const frameIdx = !gag.stabbed ? 7 : gag.timer > 36 ? 13 : 14;
  const col = frameIdx % meta.cols;
  const row = Math.floor(frameIdx / meta.cols);
  const size = 148;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.translate(Math.round(gag.x), Math.round(gag.y));
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(gag.facing, 1);
  ctx.drawImage(img, col * cell.w, row * cell.h, cell.w, cell.h, -size / 2, -size + 6, size, size);
  if (gag.stabbed && isImageReady(assets.fxProps)) {
    const propCell = getSpriteCellSize(assets.fxProps, 4, 4);
    ctx.save();
    ctx.translate(-14, -64);
    ctx.rotate(Math.PI / 4 + 0.35);
    ctx.drawImage(assets.fxProps, 3 * propCell.w, 0, propCell.w, propCell.h, -24, -24, 48, 48);
    ctx.restore();
  }
  ctx.restore();
}

export function drawTelegraphLines(
  ctx: CanvasRenderingContext2D,
  telegraphs: readonly TelegraphLine[],
  tick: number,
  cameraX = 0,
): void {
  for (const tg of telegraphs) {
    const progress = 1 - tg.timer / Math.max(1, tg.maxTimer);
    const lineReach = Math.min(1, progress / 0.48);
    const lockPhase = Math.max(0, (progress - 0.48) / 0.52);
    const pulse = 0.6 + Math.sin(tick * 0.6) * 0.4;

    const endX = tg.startX + (tg.targetX - tg.startX) * lineReach;
    const endY = tg.startY + (tg.targetY - tg.startY) * lineReach;

    ctx.save();
    ctx.globalAlpha = 0.35 + pulse * 0.45;
    ctx.strokeStyle = lockPhase > 0.72 ? "#facc15" : tg.color;
    ctx.lineWidth = 2 + lockPhase * 2.2;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -tick * 2.5;
    ctx.beginPath();
    ctx.moveTo(tg.startX, tg.startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    const badgeX = Math.max(cameraX + 24, Math.min(cameraX + ARENA_WIDTH - 24, tg.startX));
    const badgeY = Math.max(88, Math.min(GROUND_Y - 24, tg.startY));
    ctx.globalAlpha = 0.88 + pulse * 0.12;
    traceChamferRect(ctx, badgeX - 15, badgeY - 15, 30, 30, 6);
    ctx.fillStyle = "rgba(9, 11, 16, 0.9)";
    ctx.fill();
    ctx.strokeStyle = lockPhase > 0.65 ? "#facc15" : tg.color;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    drawHudText(ctx, "!", badgeX, badgeY + 1, 18, "#fef08a", "center", true);

    if (lineReach >= 0.95) {
      const reticleR = 24 - lockPhase * 11;
      ctx.save();
      ctx.translate(tg.targetX, tg.targetY);
      ctx.rotate(tick * 0.14);
      ctx.strokeStyle = lockPhase > 0.7 ? "#facc15" : tg.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(7, reticleR), 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (reticleR + 5), Math.sin(a) * (reticleR + 5));
        ctx.lineTo(
          Math.cos(a) * Math.max(4, reticleR - 4),
          Math.sin(a) * Math.max(4, reticleR - 4),
        );
        ctx.stroke();
      }
      ctx.restore();
    }

    if (lockPhase > 0.78) {
      const flash = (lockPhase - 0.78) / 0.22;
      ctx.globalAlpha = flash * 0.85;
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, 6 + flash * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

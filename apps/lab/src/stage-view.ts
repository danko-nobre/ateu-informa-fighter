import { ARENA_HEIGHT, ARENA_WIDTH, GROUND_Y } from "@ateu-informa-fighter/game/game/constants";
import {
  getFighterHurtbox,
  getFighterMeleeSpec,
  getMeleeHitbox,
} from "@ateu-informa-fighter/game/game/frame-data";
import type { Afterimage, Fighter } from "@ateu-informa-fighter/game/game/types";
import { getFighterVfxAnchor, type VfxAnchor } from "@ateu-informa-fighter/game/game/vfx-anchors";
import type { RenderAssets } from "@ateu-informa-fighter/game/render/assets-types";
import { drawEnergyOrb, drawTintedVfxCell } from "@ateu-informa-fighter/game/render/fx";
import { drawAfterimages, drawFighterSprite } from "@ateu-informa-fighter/game/render/sprites";
import { drawStage } from "@ateu-informa-fighter/game/render/stage";
import type { LabBackdrop } from "./presets";

export interface LabRenderOptions {
  readonly backdrop: LabBackdrop;
  readonly zoom: number;
  readonly showGuides: boolean;
  readonly showVfx: boolean;
  readonly anchorOverride?: Partial<VfxAnchor>;
  readonly afterimages: readonly Afterimage[];
}

function drawStudioBackdrop(ctx: CanvasRenderingContext2D, backdrop: LabBackdrop): void {
  ctx.fillStyle = "#0d1015";
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  if (backdrop === "grid") {
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= ARENA_WIDTH; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ARENA_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= ARENA_HEIGHT; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(ARENA_WIDTH, y);
      ctx.stroke();
    }
  }

  ctx.fillStyle = "rgba(255,255,255,0.04)";
  ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, ARENA_HEIGHT - GROUND_Y);
  ctx.strokeStyle = "rgba(250,204,21,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(ARENA_WIDTH, GROUND_Y);
  ctx.stroke();
}

function drawStatePreviewVfx(
  ctx: CanvasRenderingContext2D,
  fighter: Readonly<Fighter>,
  tick: number,
  assets: RenderAssets,
  anchorOverride?: Partial<VfxAnchor>,
): void {
  if (fighter.state === "block" || fighter.state === "crouch_block") {
    const crouched = fighter.state === "crouch_block";
    const blockX = fighter.x + fighter.facing * 32;
    const blockY = fighter.y - (crouched ? 74 : 112);
    const col = Math.floor(tick / 6) % 4;
    ctx.save();
    ctx.translate(Math.round(blockX), Math.round(blockY));
    ctx.scale(fighter.facing, 1);
    drawTintedVfxCell(
      ctx,
      assets.vfxTintBuffer,
      assets.vfxImpacts,
      col,
      2,
      4,
      4,
      -78,
      -78,
      156,
      156,
      "#38bdf8",
      0.92,
      true,
    );
    ctx.restore();
    return;
  }

  if (fighter.state === "special") {
    const anchor = getFighterVfxAnchor(fighter, "special", anchorOverride);
    const sx = fighter.x + fighter.facing * anchor.offsetX;
    const sy = fighter.y + anchor.offsetY;
    drawEnergyOrb(
      ctx,
      assets,
      sx,
      sy,
      fighter.facing,
      tick,
      fighter.isPlayer ? 0 : 2,
      Math.round(88 * anchor.scaleX),
      "",
      "#fef08a",
    );
  }
}

function drawTechnicalGuides(
  ctx: CanvasRenderingContext2D,
  fighter: Readonly<Fighter>,
  anchorOverride?: Partial<VfxAnchor>,
): void {
  const hurt = getFighterHurtbox(fighter);
  const hurtW = Math.round(hurt.right - hurt.left);
  const hurtH = Math.round(hurt.bottom - hurt.top);

  ctx.save();
  ctx.strokeStyle = "rgba(56,189,248,0.85)";
  ctx.fillStyle = "rgba(56,189,248,0.12)";
  ctx.lineWidth = 2;
  ctx.fillRect(hurt.left, hurt.top, hurtW, hurtH);
  ctx.strokeRect(hurt.left, hurt.top, hurtW, hurtH);

  const melee = getFighterMeleeSpec(fighter, fighter.state);
  if (melee) {
    const hit = getMeleeHitbox(fighter, melee, anchorOverride);
    const width = hit.right - hit.left;
    const height = hit.bottom - hit.top;
    ctx.fillStyle = "rgba(239,68,68,0.22)";
    ctx.strokeStyle = "rgba(239,68,68,0.95)";
    ctx.lineWidth = 2;
    ctx.fillRect(hit.left, hit.top, width, height);
    ctx.strokeRect(hit.left, hit.top, width, height);
    ctx.font = "bold 11px monospace";
    ctx.fillStyle = "#fca5a5";
    ctx.textAlign = "center";
    ctx.fillText(
      `HITBOX ${Math.round(width)}x${Math.round(height)} • ${melee.damage}dmg • F${melee.activeStart}-${melee.activeEnd}/${melee.duration}`,
      hit.left + width / 2,
      hit.top - 6,
    );
  } else if (fighter.state === "special") {
    const anchor = getFighterVfxAnchor(fighter, "special", anchorOverride);
    const sx = fighter.x + fighter.facing * anchor.offsetX;
    const sy = fighter.y + anchor.offsetY;
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy);
    ctx.lineTo(sx + 12, sy);
    ctx.moveTo(sx, sy - 12);
    ctx.lineTo(sx, sy + 12);
    ctx.stroke();
  }

  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fighter.x - 14, fighter.y);
  ctx.lineTo(fighter.x + 14, fighter.y);
  ctx.moveTo(fighter.x, fighter.y - 14);
  ctx.lineTo(fighter.x, fighter.y + 14);
  ctx.stroke();

  ctx.font = "bold 12px monospace";
  ctx.fillStyle = "#38bdf8";
  ctx.textAlign = "center";
  ctx.fillText(`HURTBOX ${hurtW}x${hurtH}`, fighter.x, hurt.top - 8);
  ctx.restore();
}

export function renderLabStage(
  ctx: CanvasRenderingContext2D,
  fighter: Readonly<Fighter>,
  tick: number,
  assets: RenderAssets,
  options: LabRenderOptions,
): void {
  ctx.save();
  ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  if (options.backdrop === "kremlin" || options.backdrop === "training") {
    drawStage(ctx, options.backdrop, tick, assets);
  } else {
    drawStudioBackdrop(ctx, options.backdrop);
  }

  ctx.save();
  if (options.zoom !== 1) {
    const pivotX = fighter.x;
    const pivotY = GROUND_Y - 70;
    ctx.translate(pivotX, pivotY);
    ctx.scale(options.zoom, options.zoom);
    ctx.translate(-pivotX, -pivotY);
  }

  drawAfterimages(ctx, options.afterimages, assets);
  drawFighterSprite(ctx, fighter, tick, assets, {
    forceSlash: options.showVfx,
    anchorOverride: options.anchorOverride,
  });

  if (options.showVfx) {
    drawStatePreviewVfx(ctx, fighter, tick, assets, options.anchorOverride);
  }

  if (options.showGuides) {
    drawTechnicalGuides(ctx, fighter, options.anchorOverride);
  }

  ctx.restore();
  ctx.restore();
}

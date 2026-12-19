import { ARENA_HEIGHT, ARENA_WIDTH, GROUND_Y } from "@ateu-informa-fighter/game/game/constants";
import type { Afterimage, Fighter } from "@ateu-informa-fighter/game/game/types";
import type { RenderAssets } from "@ateu-informa-fighter/game/render/assets-types";
import { drawAfterimages, drawFighterSprite } from "@ateu-informa-fighter/game/render/sprites";
import { drawStage } from "@ateu-informa-fighter/game/render/stage";
import type { LabBackdrop } from "./presets";

export interface LabRenderOptions {
  readonly backdrop: LabBackdrop;
  readonly zoom: number;
  readonly showGuides: boolean;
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

function drawTechnicalGuides(ctx: CanvasRenderingContext2D, fighter: Readonly<Fighter>): void {
  ctx.save();
  ctx.strokeStyle = "rgba(56,189,248,0.85)";
  ctx.fillStyle = "rgba(56,189,248,0.12)";
  ctx.lineWidth = 2;
  ctx.fillRect(fighter.x - fighter.w / 2, fighter.y - fighter.h, fighter.w, fighter.h);
  ctx.strokeRect(fighter.x - fighter.w / 2, fighter.y - fighter.h, fighter.w, fighter.h);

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
  ctx.fillText(`HURTBOX ${fighter.w}x${fighter.h}`, fighter.x, fighter.y - fighter.h - 8);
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
    drawStage(ctx, options.backdrop, assets);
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
  drawFighterSprite(ctx, fighter, tick, assets);

  if (options.showGuides) {
    drawTechnicalGuides(ctx, fighter);
  }

  ctx.restore();
  ctx.restore();
}

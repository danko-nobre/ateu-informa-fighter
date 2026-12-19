import { ARENA_HEIGHT, ARENA_WIDTH } from "../game/constants";
import type { GameState, StageId } from "../game/types";
import { isImageReady, type RenderAssets } from "./assets-types";

export function resolveStage(state: Readonly<GameState>): StageId {
  if (state.stagePreference === "kremlin") return "kremlin";
  if (state.stagePreference === "training") return "training";
  return state.p2.opp?.stage ?? "kremlin";
}

export function drawStage(
  ctx: CanvasRenderingContext2D,
  stage: StageId,
  assets: RenderAssets,
): void {
  if (stage === "kremlin" && isImageReady(assets.pracaStage)) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(assets.pracaStage, 0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    const tg = ctx.createLinearGradient(0, 0, 0, 96);
    tg.addColorStop(0, "rgba(0,0,0,0.45)");
    tg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = tg;
    ctx.fillRect(0, 0, ARENA_WIDTH, 96);
    return;
  }

  ctx.fillStyle = "#f4f4f5";
  ctx.fillRect(0, 0, ARENA_WIDTH, 385);

  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = 1;
  for (let x = 0; x <= ARENA_WIDTH; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 385);
    ctx.stroke();
  }
  for (let y = 0; y <= 385; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA_WIDTH, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#d4d4d8";
  ctx.fillRect(0, 383, ARENA_WIDTH, 4);
  ctx.fillStyle = "#e4e4e7";
  ctx.fillRect(0, 387, ARENA_WIDTH, ARENA_HEIGHT - 387);

  ctx.strokeStyle = "#d4d4d8";
  for (let x = -240; x <= ARENA_WIDTH + 240; x += 64) {
    ctx.beginPath();
    ctx.moveTo(ARENA_WIDTH / 2 + (x - ARENA_WIDTH / 2) * 0.55, 387);
    ctx.lineTo(x, ARENA_HEIGHT);
    ctx.stroke();
  }
  for (let y = 415; y < ARENA_HEIGHT; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA_WIDTH, y);
    ctx.stroke();
  }

  const tg = ctx.createLinearGradient(0, 0, 0, 94);
  tg.addColorStop(0, "rgba(15,23,42,0.55)");
  tg.addColorStop(1, "rgba(15,23,42,0)");
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, ARENA_WIDTH, 94);
}

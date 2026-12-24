import { ARENA_HEIGHT, ARENA_WIDTH } from "../game/constants";
import type { GameState, Rng } from "../game/types";
import type { RenderAssets } from "./assets-types";
import {
  drawBurnoutGag,
  drawCockatoos,
  drawConspiracyWeb,
  drawHistoryRewrite,
  drawHitBursts,
  drawJets,
  drawParticles,
  drawProjectiles,
  drawScreenCrack,
  drawShockwaves,
  drawStampede,
  drawTanks,
  drawTelegraphLines,
  drawVortex,
} from "./entities";
import {
  drawAnnouncer,
  drawFloatingTexts,
  drawHUD,
  drawSpeechBubbles,
  drawSuperCutin,
} from "./hud";
import { drawAfterimages, drawCameoLider, drawFighterSprite } from "./sprites";
import { drawStage, resolveStage } from "./stage";

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: Readonly<GameState>,
  assets: RenderAssets,
  rng: Rng,
): void {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((rng() - 0.5) * state.shake, (rng() - 0.5) * state.shake);
  }

  drawStage(ctx, resolveStage(state), state.tick, assets);

  if (state.superFlash > 0) {
    ctx.fillStyle = `rgba(10, 5, 25, ${Math.min(0.76, state.superFlash / 26)})`;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  }

  drawAfterimages(ctx, state.afterimages, assets);
  drawJets(ctx, state.jets, assets);
  drawFighterSprite(ctx, state.p2, state.tick, assets);
  drawFighterSprite(ctx, state.p1, state.tick, assets);

  if (state.cameoLider) {
    drawCameoLider(ctx, state.cameoLider, assets);
  }
  if (state.burnoutGag) {
    drawBurnoutGag(ctx, state.burnoutGag, assets);
  }

  if (state.telegraphs.length > 0) {
    drawTelegraphLines(ctx, state.telegraphs, state.tick);
  }

  drawProjectiles(ctx, state.projectiles, state.tick, assets);
  drawParticles(ctx, state.particles);
  drawHitBursts(ctx, state.hitBursts);
  drawFloatingTexts(ctx, state.floatingTexts);

  if (state.phase !== "menu" && state.phase !== "tower") {
    drawHUD(ctx, state, assets);
  }

  if (state.vortex) {
    drawVortex(ctx, state.vortex, state.tick);
  }

  if (state.conspiracyWeb) {
    drawConspiracyWeb(ctx, state.conspiracyWeb, state.tick, assets);
  }

  if (state.historyRewrite) {
    drawHistoryRewrite(ctx, state.historyRewrite);
  }

  drawShockwaves(ctx, state.shockwaves);
  drawTanks(ctx, state.tanks, assets);
  drawCockatoos(ctx, state.cockatoos, state.tick, assets);
  drawStampede(ctx, state.stampede, state.tick, assets);

  drawSpeechBubbles(ctx, state, assets);

  if (state.screenCrack) {
    drawScreenCrack(ctx, state.screenCrack, state.tick, assets);
  }

  if (state.superCutin) {
    drawSuperCutin(ctx, state.superCutin, state.tick, assets);
  }

  if (state.announcerTimer > 0 && state.announcerText) {
    drawAnnouncer(ctx, state.announcerText);
  }

  ctx.restore();
}

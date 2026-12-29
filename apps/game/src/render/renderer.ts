import { ARENA_HEIGHT, ARENA_WIDTH, INITIAL_CAMERA_X, MAX_CAMERA_X } from "../game/constants";
import type { GameState, Rng } from "../game/types";
import type { RenderAssets, RenderOptions } from "./assets-types";
import {
  drawBurnoutGag,
  drawCockatoos,
  drawConspiracyWeb,
  drawFishingTide,
  drawHistoryRewrite,
  drawHitBursts,
  drawJets,
  drawParticles,
  drawPodiumRantBack,
  drawPodiumRantFront,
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
  drawFighterChargeBars,
  drawFloatingTexts,
  drawHUD,
  drawRagingFrogOverlay,
  drawSpeechBubbles,
  drawSuperCutin,
} from "./hud";
import {
  drawAfterimages,
  drawCameoLider,
  drawFighterSprite,
  drawGoldenFrogEntity,
  drawRagingFrogDash,
} from "./sprites";
import { drawStage, resolveStage } from "./stage";

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: Readonly<GameState>,
  assets: RenderAssets,
  rng: Rng,
  options?: RenderOptions,
): void {
  const timings = options?.timings;
  const ambientFx = options?.ambientFx ?? true;
  const viewportPadX = options?.viewportPadX ?? 0;

  if (state.shake > 0) {
    ctx.fillStyle = "#090b10";
    ctx.fillRect(-viewportPadX - 48, -48, ARENA_WIDTH + viewportPadX * 2 + 96, ARENA_HEIGHT + 96);
  }

  ctx.save();
  if (state.shake > 0) {
    ctx.translate((rng() - 0.5) * state.shake, (rng() - 0.5) * state.shake);
  }

  const t0 = timings ? performance.now() : 0;
  const minRenderCamX = Math.ceil(Math.min(INITIAL_CAMERA_X, viewportPadX));
  const maxRenderCamX = Math.floor(Math.max(INITIAL_CAMERA_X, MAX_CAMERA_X - viewportPadX));
  const renderCamX = Math.round(Math.max(minRenderCamX, Math.min(maxRenderCamX, state.cameraX)));
  drawStage(ctx, resolveStage(state), state.tick, assets, ambientFx, renderCamX, viewportPadX);

  if (state.superFlash > 0) {
    ctx.fillStyle = `rgba(10, 5, 25, ${Math.min(0.76, state.superFlash / 26)})`;
    ctx.fillRect(-viewportPadX - 32, -32, ARENA_WIDTH + viewportPadX * 2 + 64, ARENA_HEIGHT + 64);
  }

  const t1 = timings ? performance.now() : 0;
  ctx.save();
  ctx.translate(-renderCamX, 0);
  drawAfterimages(ctx, state.afterimages, assets);
  drawJets(ctx, state.jets, assets);
  if (state.ragingFrog?.phase === "dash") {
    drawFighterSprite(ctx, state.p2, state.tick, assets);
    drawRagingFrogDash(ctx, state.ragingFrog, state.tick, assets);
  } else {
    if (state.goldenFrog && !state.projectiles.some((pr) => pr.kind === "golden_frog")) {
      drawGoldenFrogEntity(ctx, state.goldenFrog, state.tick, assets);
    }
    if (state.podiumRant) {
      drawPodiumRantBack(ctx, state.podiumRant, state.tick, assets);
    }
    drawFighterSprite(ctx, state.p2, state.tick, assets);
    if (state.podiumRant) {
      drawPodiumRantFront(ctx, state.podiumRant, state.tick, assets);
    }
    drawFighterSprite(ctx, state.p1, state.tick, assets);
  }

  if (state.cameoLider) {
    drawCameoLider(ctx, state.cameoLider, assets);
  }
  if (state.burnoutGag) {
    drawBurnoutGag(ctx, state.burnoutGag, assets);
  }

  const t2 = timings ? performance.now() : 0;
  if (state.telegraphs.length > 0) {
    drawTelegraphLines(ctx, state.telegraphs, state.tick, renderCamX);
  }

  if (state.tideTimer > 0) {
    drawFishingTide(ctx, state.tideTimer, state.tick);
  }

  drawProjectiles(ctx, state.projectiles, state.tick, assets, { p1: state.p1, p2: state.p2 });
  drawParticles(ctx, state.particles);
  drawHitBursts(ctx, state.hitBursts, assets);

  if (state.vortex) {
    drawVortex(ctx, state.vortex, state.tick, assets);
  }

  if (state.conspiracyWeb) {
    drawConspiracyWeb(ctx, state.conspiracyWeb, state.tick, assets);
  }

  drawShockwaves(ctx, state.shockwaves, state.tick, assets);
  drawTanks(ctx, state.tanks, assets);
  drawCockatoos(ctx, state.cockatoos, state.tick, assets);
  drawStampede(ctx, state.stampede, state.tick, assets);
  ctx.restore();
  ctx.restore();

  if (state.roundFade > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(9, 11, 16, ${Math.min(1, state.roundFade / 20)})`;
    ctx.fillRect(-viewportPadX, 0, ARENA_WIDTH + viewportPadX * 2, ARENA_HEIGHT);
    ctx.restore();
  }

  if (state.historyRewrite) {
    drawHistoryRewrite(ctx, state.historyRewrite);
  }

  drawFighterChargeBars(ctx, state, renderCamX);
  drawFloatingTexts(ctx, state.floatingTexts, renderCamX);

  const t3 = timings ? performance.now() : 0;
  if (state.phase !== "menu" && state.phase !== "tower") {
    drawHUD(ctx, state, assets);
  }

  drawSpeechBubbles(ctx, state, assets);

  if (state.screenCrack) {
    drawScreenCrack(ctx, state.screenCrack, state.tick, assets);
  }

  if (state.superCutin) {
    const playerCanClash =
      state.superCutin.fighterSide === "p2" &&
      state.p1.meter >= 100 &&
      !(state.screenCrack && (state.screenCrack.timer > 0 || state.screenCrack.invertedTimer > 0));
    drawSuperCutin(ctx, state.superCutin, state.tick, assets, playerCanClash, viewportPadX);
  }

  if (state.ragingFrog && state.ragingFrog.phase !== "dash") {
    drawRagingFrogOverlay(ctx, state.ragingFrog, state.tick, assets, viewportPadX);
  }

  if (state.announcerTimer > 0 && state.announcerText) {
    drawAnnouncer(
      ctx,
      state.announcerText,
      state.announcerSubtitle,
      state.introWaitingForPlayer,
      state.tick,
    );
  }

  if (timings) {
    const t4 = performance.now();
    timings.stageMs = t1 - t0;
    timings.fightersMs = t2 - t1;
    timings.entitiesMs = t3 - t2;
    timings.hudMs = t4 - t3;
  }
}

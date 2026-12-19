import { getFighterDrawSize, getFighterFrameIndex, getFighterSheetKey } from "../game/animation";
import { GROUND_Y, MAX_METER } from "../game/constants";
import type { Afterimage, CameoLider, Fighter } from "../game/types";
import { isImageReady, type RenderAssets } from "./assets-types";

export function drawAfterimages(
  ctx: CanvasRenderingContext2D,
  afterimages: readonly Afterimage[],
  assets: RenderAssets,
): void {
  for (const ai of afterimages) {
    const img = assets.sprites[ai.sheetKey];
    const meta = assets.spriteMeta[ai.sheetKey];
    if (!isImageReady(img)) continue;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.globalAlpha = (ai.life / ai.maxLife) * 0.32;
    ctx.translate(Math.round(ai.x), Math.round(ai.y));
    ctx.scale(ai.facing, 1);
    const col = ai.frameIdx % meta.cols;
    const row = Math.floor(ai.frameIdx / meta.cols);
    ctx.drawImage(
      img,
      col * meta.cell,
      row * meta.cell,
      meta.cell,
      meta.cell,
      -106,
      -202,
      212,
      212,
    );
    ctx.restore();
  }
}

export function drawFighterSprite(
  ctx: CanvasRenderingContext2D,
  fighter: Readonly<Fighter>,
  tick: number,
  assets: RenderAssets,
): void {
  const sheetKey = getFighterSheetKey(fighter);
  const img = assets.sprites[sheetKey];
  const meta = assets.spriteMeta[sheetKey];

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(Math.round(fighter.x), Math.round(fighter.y));

  const shadowScale = Math.max(0.45, 1 - (GROUND_Y - fighter.y) / 260);
  const shadowOffsetY = GROUND_Y - fighter.y + 2;
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.beginPath();
  ctx.ellipse(0, shadowOffsetY, 52 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (
    fighter.meter >= MAX_METER ||
    fighter.state === "super" ||
    (fighter.opp?.id === "grande_lider" && fighter.state === "taunt")
  ) {
    ctx.fillStyle = fighter.state === "super" ? "rgba(239,68,68,0.38)" : "rgba(250,204,21,0.20)";
    ctx.beginPath();
    ctx.ellipse(0, -90, 58 + Math.sin(tick * 0.4) * 7, 88, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.scale(fighter.facing, 1);

  const frameIdx = getFighterFrameIndex(fighter, tick);
  const col = frameIdx % meta.cols;
  const row = Math.floor(frameIdx / meta.cols);

  let scaleX = 1;
  let scaleY = 1;
  let offY = 0;
  let tilt = 0;
  if (fighter.state === "idle") {
    const breath = Math.sin(tick * 0.16 + (fighter.isPlayer ? 0 : 1.5));
    scaleY = 1 + breath * 0.022;
    scaleX = 1 - breath * 0.012;
  } else if (fighter.state === "walk") {
    offY = -Math.abs(Math.sin(tick * 0.45)) * 3;
  } else if (fighter.state === "jump") {
    tilt = Math.max(-0.12, Math.min(0.12, fighter.vy * 0.008));
    const stretch = Math.min(0.05, Math.abs(fighter.vy) * 0.003);
    scaleY = 1 + stretch;
    scaleX = 1 - stretch * 0.5;
  } else if (fighter.state === "hurt") {
    offY = -4;
    if (tick % 4 < 2) ctx.filter = "brightness(1.75)";
  } else if (fighter.state === "block" || fighter.state === "crouch_block") {
    ctx.filter = "brightness(1.25)";
  }

  const drawSize = getFighterDrawSize(sheetKey);
  ctx.translate(0, offY);
  if (tilt !== 0) {
    ctx.translate(0, -drawSize * 0.5);
    ctx.rotate(tilt);
    ctx.translate(0, drawSize * 0.5);
  }
  ctx.scale(scaleX, scaleY);

  if (isImageReady(img)) {
    ctx.drawImage(
      img,
      col * meta.cell,
      row * meta.cell,
      meta.cell,
      meta.cell,
      -drawSize / 2,
      -drawSize + 10,
      drawSize,
      drawSize,
    );
  }
  ctx.restore();
}

export function drawCameoLider(
  ctx: CanvasRenderingContext2D,
  cameo: Readonly<CameoLider>,
  assets: RenderAssets,
): void {
  const img = assets.sprites.grande_lider;
  if (!isImageReady(img)) return;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(Math.round(cameo.x), Math.round(cameo.y));
  ctx.fillStyle = "rgba(220,38,38,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, -96, 68, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(cameo.facing, 1);
  ctx.drawImage(img, 768, 512, 256, 256, -114, -218, 228, 228);
  ctx.restore();
}

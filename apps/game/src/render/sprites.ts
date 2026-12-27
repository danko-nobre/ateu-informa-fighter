import { getFighterDrawSize, getFighterFrameIndex, getFighterSheetKey } from "../game/animation";
import { hasPassiveShield } from "../game/combat";
import { ARENA_WIDTH, GROUND_Y, MAX_METER } from "../game/constants";
import { getFighterMeleeSpec } from "../game/frame-data";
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
      -128,
      -248,
      256,
      256,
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

  if (hasPassiveShield(fighter) && fighter.passiveCooldown <= 0 && fighter.state !== "ko") {
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, -90, 52 + Math.sin(tick * 0.2) * 3, 76, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (fighter.invuln > 0 && tick % 4 < 2) {
    ctx.globalAlpha = 0.68;
  }

  ctx.scale(fighter.facing, 1);

  const frameIdx = getFighterFrameIndex(fighter, tick);
  const col = frameIdx % meta.cols;
  const row = Math.floor(frameIdx / meta.cols);

  let scaleX = 1;
  let scaleY = 1;
  let offX = 0;
  let offY = 0;
  let tilt = 0;
  const melee = getFighterMeleeSpec(fighter, fighter.state);
  const inActiveSwing =
    melee !== null &&
    fighter.stateTimer >= melee.activeStart &&
    fighter.stateTimer <= melee.activeEnd;

  if (fighter.state === "idle") {
    const breath = Math.sin(tick * 0.16 + (fighter.isPlayer ? 0 : 1.5));
    scaleY = 1 + breath * 0.022;
    scaleX = 1 - breath * 0.012;
  } else if (fighter.state === "walk") {
    offY = -Math.abs(Math.sin(tick * 0.45)) * 3;
    tilt = fighter.vx * fighter.facing >= 0 ? 0.04 : -0.03;
  } else if (fighter.state === "crouch" || fighter.state === "crouch_block") {
    scaleX = 1.03;
    scaleY = 0.97;
  } else if (inActiveSwing) {
    scaleX = melee.isHeavy ? 1.08 : 1.05;
    scaleY = melee.isHeavy ? 0.94 : 0.97;
    tilt = melee.isHeavy ? 0.06 : 0.035;
  } else if (fighter.state === "jump") {
    tilt = Math.max(-0.12, Math.min(0.12, fighter.vy * 0.008));
    const stretch = Math.min(0.05, Math.abs(fighter.vy) * 0.003);
    scaleY = 1 + stretch;
    scaleX = 1 - stretch * 0.5;
  }

  let flashAlpha = 0;
  if (fighter.state === "hurt") {
    offX = tick % 2 === 0 ? -4 : 4;
    offY = -4;
    tilt = -0.08;
    if (tick % 4 < 2) flashAlpha = 0.55;
  } else if (fighter.state === "block") {
    offX = -2;
    flashAlpha = 0.22;
  }

  const drawSize = getFighterDrawSize();
  ctx.translate(offX, offY);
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
      -drawSize + 8,
      drawSize,
      drawSize,
    );
    if (flashAlpha > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = flashAlpha;
      ctx.drawImage(
        img,
        col * meta.cell,
        row * meta.cell,
        meta.cell,
        meta.cell,
        -drawSize / 2,
        -drawSize + 8,
        drawSize,
        drawSize,
      );
      ctx.restore();
    }
  }

  if (inActiveSwing && melee) {
    const swingProgress =
      (fighter.stateTimer - melee.activeStart) / Math.max(1, melee.activeEnd - melee.activeStart);
    const arcY = melee.isLow ? -42 : fighter.state === "jump_kick" ? -74 : -96;
    const arcRadius = melee.isHeavy ? 56 : 42;
    ctx.save();
    ctx.globalAlpha = Math.max(0.15, (1 - swingProgress * 0.7) * 0.72);
    ctx.strokeStyle = fighter.isPlayer
      ? melee.isHeavy
        ? "#facc15"
        : "#38bdf8"
      : melee.isHeavy
        ? "#fb7185"
        : "#fde047";
    ctx.lineWidth = melee.isHeavy ? 7 : 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(28, arcY, arcRadius, -Math.PI * 0.38, Math.PI * 0.34);
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = melee.isHeavy ? 2.5 : 1.6;
    ctx.beginPath();
    ctx.arc(32, arcY, arcRadius * 0.88, -Math.PI * 0.3, Math.PI * 0.24);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawGoldenFrogCompanion(
  ctx: CanvasRenderingContext2D,
  fighter: Readonly<Fighter>,
  tick: number,
  assets: RenderAssets,
): void {
  if (!isImageReady(assets.goldenFrogAtlas)) return;
  const rawX = fighter.x - fighter.facing * 68;
  const x = Math.max(46, Math.min(ARENA_WIDTH - 46, rawX));
  const isMoving = fighter.state === "walk" || fighter.dashTimer > 0;
  const isCroaking =
    fighter.state === "taunt" ||
    fighter.state === "win" ||
    fighter.state === "special" ||
    fighter.state === "super";
  const hop = isMoving
    ? Math.abs(Math.sin(tick * 0.34)) * 20
    : isCroaking
      ? Math.abs(Math.sin(tick * 0.25)) * 7
      : 0;
  const breath = Math.sin(tick * 0.14) * 0.03;

  const srcCol = isMoving ? 1 : 0;
  const srcRow = isCroaking ? 1 : 0;
  const cell = 256;
  const drawSize = 96;
  const y = GROUND_Y - hop;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(GROUND_Y));
  const shadowScale = Math.max(0.5, 1 - hop / 90);
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 34 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isCroaking || fighter.meter >= MAX_METER) {
    ctx.fillStyle = "rgba(250, 204, 21, 0.18)";
    ctx.beginPath();
    ctx.ellipse(0, -34 - hop, 46, 36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(fighter.facing * (1 - breath * 0.5), 1 + breath);
  ctx.drawImage(
    assets.goldenFrogAtlas,
    srcCol * cell,
    srcRow * cell,
    cell,
    cell,
    -drawSize / 2,
    -drawSize + 10,
    drawSize,
    drawSize,
  );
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
  ctx.translate(Math.round(cameo.x), Math.round(cameo.y));
  ctx.fillStyle = "rgba(220,38,38,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, -96, 68, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(cameo.facing, 1);
  ctx.drawImage(img, 768, 512, 256, 256, -128, -248, 256, 256);
  ctx.restore();
}

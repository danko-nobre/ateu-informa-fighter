import { getFighterDrawSize, getFighterSheetKey, getFighterSpriteFrame } from "../game/animation";
import { GROUND_Y, MAX_METER, STAGE_WIDTH } from "../game/constants";
import { getFighterMeleeSpec, getMeleeHitbox } from "../game/frame-data";
import type {
  Afterimage,
  CameoLider,
  Fighter,
  GoldenFrogEntity,
  RagingFrogEntity,
} from "../game/types";
import { getFighterVfxAnchor, type VfxAnchor } from "../game/vfx-anchors";
import { getSpriteCellSize, isImageReady, type RenderAssets } from "./assets-types";
import { drawGoldenFrogFrame, drawTintedVfxCell } from "./fx";

const SPRITE_GROUND_OFFSET = 11;

export interface FighterSpriteOptions {
  readonly forceSlash?: boolean;
  readonly anchorOverride?: Partial<VfxAnchor>;
}

function getFighterVfxColor(fighter: Readonly<Fighter>): string {
  return fighter.isPlayer ? "#facc15" : "#ef4444";
}

function getMeleeVfxRow(state: Fighter["state"]): number {
  if (state === "punch_3" || state === "special_down") return 3;
  if (
    state === "kick" ||
    state === "kick_2" ||
    state === "kick_3" ||
    state === "dash_kick" ||
    state === "overhead"
  ) {
    return 1;
  }
  if (state === "crouch_kick") return 2;
  return 0;
}

export function drawAfterimages(
  ctx: CanvasRenderingContext2D,
  afterimages: readonly Afterimage[],
  assets: RenderAssets,
): void {
  for (const ai of afterimages) {
    const extraImg = ai.sheet === "extra" ? assets.ensureExtraSprite(ai.sheetKey) : null;
    const useExtra = Boolean(extraImg && isImageReady(extraImg));
    const img = useExtra && extraImg ? extraImg : assets.ensureSprite(ai.sheetKey);
    const meta =
      useExtra && assets.extraSpriteMeta[ai.sheetKey]
        ? (assets.extraSpriteMeta[ai.sheetKey] ?? assets.spriteMeta[ai.sheetKey])
        : assets.spriteMeta[ai.sheetKey];
    if (!isImageReady(img)) continue;
    const cell = getSpriteCellSize(img, meta.cols, meta.rows);
    ctx.save();
    ctx.globalAlpha = (ai.life / ai.maxLife) * 0.32;
    ctx.translate(Math.round(ai.x), Math.round(ai.y));
    ctx.scale(ai.flipX ? -ai.facing : ai.facing, 1);
    const drawIdx = useExtra ? ai.frameIdx : ai.fallbackIdx;
    const col = drawIdx % meta.cols;
    const row = Math.floor(drawIdx / meta.cols);
    const metaOffsetY = meta.offsetY ?? 0;
    ctx.drawImage(
      img,
      col * cell.w,
      row * cell.h,
      cell.w,
      cell.h,
      -128,
      -256 + SPRITE_GROUND_OFFSET + metaOffsetY,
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
  options?: FighterSpriteOptions,
): void {
  const sheetKey = getFighterSheetKey(fighter);
  const baseImg = assets.ensureSprite(sheetKey);
  const baseMeta = assets.spriteMeta[sheetKey];
  const frame = getFighterSpriteFrame(fighter, tick);
  const extraImg = frame.sheet === "extra" ? assets.ensureExtraSprite(sheetKey) : null;
  const useExtra = Boolean(extraImg && isImageReady(extraImg));
  const img = useExtra && extraImg ? extraImg : baseImg;
  const meta = useExtra ? (assets.extraSpriteMeta[sheetKey] ?? baseMeta) : baseMeta;
  const frameIdx = useExtra ? frame.index : frame.fallbackIndex;

  ctx.save();
  ctx.translate(Math.round(fighter.x), Math.round(fighter.y));

  const shadowScale = Math.max(0.45, 1 - (GROUND_Y - fighter.y) / 260);
  const shadowOffsetY = GROUND_Y - fighter.y + 2;
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.beginPath();
  ctx.ellipse(0, shadowOffsetY, 52 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const hasAura =
    fighter.meter >= MAX_METER ||
    fighter.state === "super" ||
    fighter.furyTimer > 0 ||
    fighter.exFlash > 0 ||
    fighter.shockCharged ||
    (fighter.fighterId === "grande_lider" && fighter.state === "taunt");
  const auraColor = fighter.exFlash > 0 ? "#fde047" : getFighterVfxColor(fighter);
  const auraFrame = Math.floor(tick / 5) % 4;

  if (
    fighter.fighterId === "stalin_vargas" &&
    (fighter.state === "unique_alt" ||
      fighter.state === "grab_throw" ||
      fighter.state === "special_down") &&
    fighter.stateTimer >= 4 &&
    isImageReady(assets.fxUniques)
  ) {
    const cell = getSpriteCellSize(assets.fxUniques, 2, 2);
    const stampAlpha = Math.max(0.2, 1 - fighter.stateTimer / Math.max(1, fighter.stateDur));
    ctx.save();
    ctx.scale(fighter.facing, 1);
    ctx.globalAlpha = stampAlpha * 0.92;
    ctx.drawImage(assets.fxUniques, 0, cell.h, cell.w, cell.h, -56, -242, 168, 168);
    ctx.restore();
  }

  if (hasAura) {
    if (
      !drawTintedVfxCell(
        ctx,
        assets.vfxTintBuffer,
        assets.vfxAoe,
        auraFrame,
        2,
        4,
        4,
        -112,
        -224,
        224,
        232,
        auraColor,
        fighter.state === "super" ? 0.88 : 0.62,
        true,
      )
    ) {
      ctx.fillStyle = fighter.state === "super" ? "rgba(239,68,68,0.38)" : "rgba(250,204,21,0.20)";
      ctx.beginPath();
      ctx.ellipse(0, -90, 58 + Math.sin(tick * 0.4) * 7, 88, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (fighter.dashTimer >= 4) {
    const dashDustFrame = Math.min(3, Math.floor(((14 - fighter.dashTimer) / 10) * 4));
    const dashDir = Math.sign(fighter.vx) || fighter.facing;
    ctx.save();
    ctx.translate(0, shadowOffsetY);
    ctx.scale(dashDir, 1);
    drawTintedVfxCell(
      ctx,
      assets.vfxTintBuffer,
      assets.vfxMotion,
      Math.max(0, dashDustFrame),
      1,
      4,
      4,
      -96,
      -52,
      118,
      58,
      "#e2e8f0",
      0.62,
      false,
    );
    ctx.restore();
  }

  if ((fighter.armorHits > 0 || fighter.armorFlash > 0) && fighter.state !== "ko") {
    ctx.save();
    ctx.strokeStyle = fighter.armorFlash > 0 ? "#fef08a" : "rgba(245, 158, 11, 0.82)";
    ctx.lineWidth = fighter.armorFlash > 0 ? 5 : 3;
    ctx.beginPath();
    ctx.ellipse(0, -94, 58 + Math.sin(tick * 0.5) * 4, 86, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (
    fighter.fighterId === "pavanaton" &&
    (fighter.state === "special_forward" || fighter.state === "unique") &&
    isImageReady(assets.fxUniques)
  ) {
    const cell = getSpriteCellSize(assets.fxUniques, 2, 2);
    ctx.save();
    ctx.globalAlpha = 0.56;
    ctx.drawImage(assets.fxUniques, cell.w, 0, cell.w, cell.h, -118, -228, 236, 236);
    ctx.restore();
  }

  if (fighter.state === "counter_stance" && fighter.counterWindow > 0) {
    if (fighter.fighterId === "deputado_reels" && isImageReady(assets.fxUniques)) {
      const cell = getSpriteCellSize(assets.fxUniques, 2, 2);
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.drawImage(assets.fxUniques, cell.w, cell.h, cell.w, cell.h, -108, -278, 216, 296);
      ctx.restore();
    } else {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.9)";
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(fighter.facing * 26, -104, 24, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  if (fighter.invuln > 0 && tick % 4 < 2) {
    ctx.globalAlpha = 0.68;
  }

  ctx.scale(fighter.facing, 1);

  const col = frameIdx % meta.cols;
  const row = Math.floor(frameIdx / meta.cols);

  let scaleX = 1;
  let scaleY = 1;
  let offX = 0;
  let offY = 0;
  let tilt = 0;
  const melee = getFighterMeleeSpec(fighter, fighter.state);
  const inWindup = melee !== null && fighter.stateTimer < melee.activeStart && melee.isHeavy;
  const inActiveSwing =
    melee !== null &&
    fighter.stateTimer >= melee.activeStart &&
    fighter.stateTimer <= melee.activeEnd;

  if (fighter.landingSquash > 0 && fighter.y >= GROUND_Y) {
    scaleX = 1.1;
    scaleY = 0.9;
  } else if (fighter.state === "idle") {
    const breath = Math.sin(tick * 0.16 + (fighter.isPlayer ? 0 : 1.5));
    scaleY = 1 + breath * 0.022;
    scaleX = 1 - breath * 0.012;
  } else if (fighter.state === "walk") {
    offY = -Math.abs(Math.sin(tick * 0.45)) * 3;
    tilt = fighter.vx * fighter.facing >= 0 ? 0.04 : -0.03;
  } else if (fighter.state === "crouch" || fighter.state === "crouch_block") {
    scaleX = 1.03;
    scaleY = 0.97;
  } else if (inWindup) {
    scaleX = 0.93;
    scaleY = 1.05;
    offX = -5;
    tilt = -0.04;
  } else if (inActiveSwing) {
    scaleX = melee.isHeavy ? 1.08 : 1.05;
    scaleY = melee.isHeavy ? 0.94 : 0.97;
    offX = melee.isHeavy ? 7 : 3;
    tilt = melee.isHeavy ? 0.06 : 0.035;
  } else if (fighter.state === "roll") {
    scaleX = 1.08;
    scaleY = 0.78;
    offY = 12;
  } else if (fighter.state === "jump") {
    tilt = Math.max(-0.12, Math.min(0.12, fighter.vy * 0.008));
    const stretch = Math.min(0.05, Math.abs(fighter.vy) * 0.003);
    scaleY = 1 + stretch;
    scaleX = 1 - stretch * 0.5;
  }

  let flashAlpha = 0;
  if (fighter.state === "hurt" || fighter.state === "juggle") {
    offX = tick % 2 === 0 ? -4 : 4;
    offY = -4;
    tilt = fighter.state === "juggle" ? -0.04 : -0.08;
    if (tick % 4 < 2) flashAlpha = 0.55;
  } else if (fighter.armorFlash > 0 || fighter.exFlash > 8) {
    flashAlpha = 0.52;
  } else if (fighter.state === "block" || fighter.state === "counter_stance") {
    offX = -2;
    flashAlpha = 0.22;
  }

  const drawSize = getFighterDrawSize();
  const totalAngle = tilt + fighter.renderAngle * fighter.facing;
  ctx.translate(offX, offY);
  if (totalAngle !== 0) {
    ctx.translate(0, -drawSize * 0.5);
    ctx.rotate(totalAngle);
    ctx.translate(0, drawSize * 0.5);
  }
  ctx.scale(scaleX, scaleY);

  if (isImageReady(img)) {
    const cell = getSpriteCellSize(img, meta.cols, meta.rows);
    const metaOffsetY = meta.offsetY ?? 0;
    ctx.save();
    if (frame.flipX) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(
      img,
      col * cell.w,
      row * cell.h,
      cell.w,
      cell.h,
      -drawSize / 2,
      -drawSize + SPRITE_GROUND_OFFSET + metaOffsetY,
      drawSize,
      drawSize,
    );
    if (flashAlpha > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = flashAlpha;
      ctx.drawImage(
        img,
        col * cell.w,
        row * cell.h,
        cell.w,
        cell.h,
        -drawSize / 2,
        -drawSize + SPRITE_GROUND_OFFSET + metaOffsetY,
        drawSize,
        drawSize,
      );
      ctx.restore();
    }
    ctx.restore();
  }

  const inSlashWindow =
    melee !== null &&
    (options?.forceSlash ||
      (fighter.stateTimer >= Math.max(1, melee.activeStart - 2) &&
        fighter.stateTimer <= melee.activeEnd + 3));

  if (inSlashWindow && melee) {
    const slashRow = getMeleeVfxRow(fighter.state);
    const anchor = getFighterVfxAnchor(fighter, melee.vfxAnchorKey, options?.anchorOverride);
    const hitBox = getMeleeHitbox(fighter, melee, options?.anchorOverride);
    const activeMid = (melee.activeStart + melee.activeEnd) / 2;
    const slashCol = options?.forceSlash
      ? Math.floor(tick / 5) % 4
      : fighter.stateTimer < melee.activeStart
        ? 0
        : fighter.stateTimer <= activeMid
          ? 1
          : fighter.stateTimer <= melee.activeEnd
            ? 2
            : 3;
    const slashAlpha = slashCol === 0 ? 0.62 : slashCol === 3 ? 0.48 : melee.isHeavy ? 0.96 : 0.9;
    const slashColor = getFighterVfxColor(fighter);
    const slashW = Math.max(48, hitBox.right - hitBox.left);
    const slashH = Math.max(48, hitBox.bottom - hitBox.top);
    const slashOriginX = fighter.facing === 1 ? hitBox.left - fighter.x : fighter.x - hitBox.right;
    const slashTopY = hitBox.top - fighter.y;

    ctx.save();
    ctx.translate(slashOriginX + slashW * 0.5, slashTopY + slashH * 0.5);
    if (anchor.angleDeg !== 0) {
      ctx.rotate((anchor.angleDeg * Math.PI) / 180);
    }
    if (
      !drawTintedVfxCell(
        ctx,
        assets.vfxTintBuffer,
        assets.vfxMelee,
        slashCol,
        slashRow,
        4,
        4,
        -slashW * 0.5,
        -slashH * 0.5,
        slashW,
        slashH,
        slashColor,
        slashAlpha,
        true,
      )
    ) {
      ctx.globalAlpha = slashAlpha * 0.72;
      ctx.strokeStyle = slashColor;
      ctx.lineWidth = melee.isHeavy ? 7 : 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(-slashW * 0.15, 0, slashW * 0.55, -0.9, 0.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (
    fighter.fighterId === "stalin_vargas" &&
    (fighter.state === "unique_alt" ||
      fighter.state === "grab_throw" ||
      fighter.state === "special_down") &&
    fighter.stateTimer >= 4 &&
    isImageReady(assets.fxUniques)
  ) {
    const cell = getSpriteCellSize(assets.fxUniques, 2, 2);
    const stampAlpha = Math.max(0.2, 1 - fighter.stateTimer / Math.max(1, fighter.stateDur));
    ctx.save();
    ctx.scale(fighter.facing, 1);
    ctx.globalAlpha = stampAlpha * 0.92;
    ctx.drawImage(assets.fxUniques, 0, cell.h, cell.w, cell.h, -56, -242, 168, 168);
    ctx.restore();
  }

  if (hasAura) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    drawTintedVfxCell(
      ctx,
      assets.vfxTintBuffer,
      assets.vfxAoe,
      (auraFrame + 2) % 4,
      2,
      4,
      4,
      -98,
      -208,
      196,
      208,
      auraColor,
      fighter.state === "super" ? 0.48 : 0.34,
      false,
    );
    ctx.restore();
  }
  ctx.restore();
}

export function drawGoldenFrogEntity(
  ctx: CanvasRenderingContext2D,
  frog: Readonly<GoldenFrogEntity>,
  tick: number,
  assets: RenderAssets,
): void {
  if (!isImageReady(assets.goldenFrogAtlas)) return;
  const x = Math.max(40, Math.min(STAGE_WIDTH - 40, frog.x));
  const y = frog.y;
  const hopHeight = Math.max(0, GROUND_Y - y);
  const drawW = 104;
  const drawH = 92;

  let frameIdx = Math.floor(tick / 18) % 2;
  let scaleX = 1;
  let scaleY = 1;
  if (frog.state === "hop_windup") {
    frameIdx = 2;
    scaleX = 1.08;
    scaleY = 0.92;
  } else if (frog.state === "hop") {
    frameIdx = 3;
  } else if (frog.state === "land") {
    frameIdx = 4;
    scaleX = 1.1;
    scaleY = 0.88;
  } else if (frog.state === "tongue_windup" || frog.state === "croak") {
    frameIdx = 5;
    if (frog.state === "tongue_windup") {
      const pulse = Math.sin(tick * 0.7) * 0.06;
      scaleX = 1.06 + pulse;
      scaleY = 0.95 - pulse;
    }
  } else if (frog.state === "tongue_strike") {
    frameIdx = 6;
  } else {
    const breath = Math.sin(tick * 0.12) * 0.024;
    scaleX = 1 - breath * 0.5;
    scaleY = 1 + breath;
  }

  ctx.save();
  const shadowScale = Math.max(0.45, 1 - hopHeight / 140);
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.beginPath();
  ctx.ellipse(Math.round(x), GROUND_Y + 2, 36 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (frog.meter >= MAX_METER || frog.state === "tongue_windup") {
    const auraAlpha = frog.meter >= MAX_METER ? 0.22 + Math.sin(tick * 0.25) * 0.08 : 0.28;
    ctx.fillStyle = `rgba(250, 204, 21, ${auraAlpha})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y - 38), 50, 38, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (frog.state === "tongue_strike" && frog.tongueLength > 4) {
    const mouthX = Math.round(x + frog.facing * 26);
    const mouthY = Math.round(y - 44);
    const tipX = Math.round(x + frog.facing * (26 + frog.tongueLength));
    const tipY = Math.round(frog.tongueTargetY);

    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#581c36";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(mouthX, mouthY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(mouthX, mouthY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = "#fbcfe8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(mouthX, mouthY - 2);
    ctx.lineTo(tipX, tipY - 2);
    ctx.stroke();

    ctx.fillStyle = "#581c36";
    ctx.beginPath();
    ctx.arc(tipX, tipY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.arc(tipX, tipY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(tipX + frog.facing * 2, tipY - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(frog.facing * scaleX, scaleY);
  drawGoldenFrogFrame(ctx, assets.goldenFrogAtlas, frameIdx, -drawW / 2, -drawH + 8, drawW, drawH);
  ctx.restore();
}

export function drawRagingFrogDash(
  ctx: CanvasRenderingContext2D,
  rf: Readonly<RagingFrogEntity>,
  tick: number,
  assets: RenderAssets,
): void {
  const pedroImg = assets.ensureSprite("pedro_evil");
  const frogImg = assets.goldenFrogAtlas;
  if (!isImageReady(pedroImg) || !isImageReady(frogImg)) return;
  const pedroMeta = assets.spriteMeta.pedro_evil;
  const pedroCell = getSpriteCellSize(pedroImg, pedroMeta.cols, pedroMeta.rows);

  for (let trail = 3; trail >= 0; trail--) {
    const offset = trail * 34 * rf.facing;
    const drawX = Math.round(rf.x - offset);
    const hop = trail === 0 ? Math.abs(Math.sin(tick * 0.42)) * 12 : 6;
    ctx.save();
    ctx.globalAlpha = trail === 0 ? 1 : 0.24 - trail * 0.05;
    ctx.imageSmoothingEnabled = true;
    ctx.translate(drawX, Math.round(rf.y - hop));
    ctx.scale(rf.facing, 1);

    if (trail === 0) {
      ctx.fillStyle = "rgba(250, 204, 21, 0.28)";
      ctx.beginPath();
      ctx.ellipse(0, -88, 92, 92, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.drawImage(pedroImg, 0, 3 * pedroCell.h, pedroCell.w, pedroCell.h, -86, -242, 172, 172);
    drawGoldenFrogFrame(ctx, frogImg, 3, -92, -154, 184, 162);
    ctx.restore();
  }
}

export function drawCameoLider(
  ctx: CanvasRenderingContext2D,
  cameo: Readonly<CameoLider>,
  assets: RenderAssets,
): void {
  const img = assets.ensureSprite("grande_lider");
  if (!isImageReady(img)) return;
  const meta = assets.spriteMeta.grande_lider;
  const cell = getSpriteCellSize(img, meta.cols, meta.rows);
  ctx.save();
  ctx.translate(Math.round(cameo.x), Math.round(cameo.y));
  ctx.fillStyle = "rgba(220,38,38,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, -96, 68, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(cameo.facing, 1);
  ctx.drawImage(img, 3 * cell.w, 2 * cell.h, cell.w, cell.h, -128, -248, 256, 256);
  ctx.restore();
}

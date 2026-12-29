import {
  BRAWLER_LANE_BOTTOM,
  BRAWLER_LANE_TOP,
  BRAWLER_STAGES,
  BRAWLER_WORLD_WIDTH,
} from "../game/brawler/stages";
import type { BrawlerActorAnim, BrawlerEnemy, BrawlerState } from "../game/brawler/types";
import { ARENA_HEIGHT, ARENA_WIDTH } from "../game/constants";
import type { Rng, SheetKey } from "../game/types";
import { getSpriteCellSize, isImageReady, PORTRAIT_CELL, type RenderAssets } from "./assets-types";
import { drawEnergyOrb, drawGoldenCoin, drawGoldenFrogFrame, drawParticleList } from "./fx";
import { drawNileFishermanCameo } from "./stage";
import {
  drawArcadeLifeBar,
  drawArcadeMeterBar,
  drawBadgeText,
  drawCenterShield,
  drawComboBadge,
  drawHudText,
  drawNameplate,
  traceChamferRect,
  traceSlantedRect,
} from "./hud-primitives";

const WALK_SEQUENCE = [1, 2, 3, 2] as const;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getBrawlerFrame(anim: BrawlerActorAnim, tick: number): number {
  switch (anim) {
    case "idle":
      return 0;
    case "walk":
      return WALK_SEQUENCE[Math.floor(tick / 6) % 4] ?? 0;
    case "jump":
      return 4;
    case "jump_kick":
      return 5;
    case "punch":
      return 8;
    case "kick":
      return 9;
    case "special":
      return 11;
    case "super":
      return 12;
    case "hurt":
      return 13;
    case "ko":
      return 14;
  }
}

function drawText(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = "left",
): void {
  drawHudText(ctx, str, x, y, size, color, align, true);
}

function drawBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ratio: number,
  color: string,
): void {
  const filled = w * clamp(ratio, 0, 1);
  ctx.fillStyle = "#090b10";
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, filled, h);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fillRect(x, y, filled, Math.max(1, h / 3));
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  state: Readonly<BrawlerState>,
  assets: RenderAssets,
  viewportPadX: number,
): void {
  const visibleW = ARENA_WIDTH + viewportPadX * 2;
  ctx.fillStyle = "#a96e31";
  ctx.fillRect(-viewportPadX, 0, visibleW, ARENA_HEIGHT);

  if (isImageReady(assets.nileStage)) {
    const img = assets.nileStage;
    const sw = Math.min(img.naturalWidth, (img.naturalHeight * visibleW) / ARENA_HEIGHT);
    const ratio = clamp(state.cameraX / (BRAWLER_WORLD_WIDTH - ARENA_WIDTH), 0, 1);
    const sx = ratio * (img.naturalWidth - sw);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, sx, 0, sw, img.naturalHeight, -viewportPadX, 0, visibleW, ARENA_HEIGHT);
    const fisherImgX = img.naturalWidth * 0.26;
    const fisherScreenX = ((fisherImgX - sx) / sw) * visibleW - viewportPadX;
    if (fisherScreenX > -viewportPadX - 120 && fisherScreenX < ARENA_WIDTH + viewportPadX + 120) {
      drawNileFishermanCameo(ctx, state.tick, assets, fisherScreenX, 366, 114);
    }
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, BRAWLER_LANE_TOP);
    grad.addColorStop(0, "#76b9e5");
    grad.addColorStop(1, "#f4d091");
    ctx.fillStyle = grad;
    ctx.fillRect(-viewportPadX, 0, visibleW, BRAWLER_LANE_TOP);
    ctx.fillStyle = "#397eac";
    ctx.fillRect(-viewportPadX, 295, visibleW, 70);
    ctx.fillStyle = "#d5a463";
    ctx.fillRect(-viewportPadX, BRAWLER_LANE_TOP, visibleW, ARENA_HEIGHT - BRAWLER_LANE_TOP);
  }

  const shade = ctx.createLinearGradient(0, 0, 0, 120);
  shade.addColorStop(0, "rgba(16, 11, 22, 0.8)");
  shade.addColorStop(1, "rgba(16, 11, 22, 0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, ARENA_WIDTH, 120);
}

function drawGate(ctx: CanvasRenderingContext2D, state: Readonly<BrawlerState>): void {
  if (state.phase !== "travel") return;
  const blinkOn = Math.floor(state.tick / 18) % 2 === 0;
  const pulseX = Math.sin(state.tick * 0.18) * 6;
  const gx = ARENA_WIDTH - 76 + pulseX;
  const gy = 218;

  ctx.save();
  ctx.globalAlpha = blinkOn ? 1 : 0.45;
  ctx.fillStyle = "rgba(17, 13, 22, 0.78)";
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(gx - 46, gy - 30, 92, 62, 10);
  ctx.fill();
  ctx.stroke();

  drawText(ctx, "GO!", gx - 2, gy - 8, 24, "#fef08a", "center");

  ctx.fillStyle = "#facc15";
  ctx.strokeStyle = "#120e10";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(gx - 24, gy + 12);
  ctx.lineTo(gx + 6, gy + 12);
  ctx.lineTo(gx + 6, gy + 5);
  ctx.lineTo(gx + 26, gy + 16);
  ctx.lineTo(gx + 6, gy + 27);
  ctx.lineTo(gx + 6, gy + 20);
  ctx.lineTo(gx - 24, gy + 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWarning(
  ctx: CanvasRenderingContext2D,
  enemy: Readonly<BrawlerEnemy>,
  cameraX: number,
  tick: number,
): void {
  if (enemy.mode !== "wind" || enemy.hp <= 0) return;
  const sx = enemy.x - cameraX;
  const isDoll = enemy.attackKind === "doll";
  const isSlam = enemy.attackKind === "slam";
  const isRanged =
    enemy.attackKind === "coin" || enemy.attackKind === "note" || enemy.attackKind === "sectario";
  const r = isDoll ? 215 : isSlam ? 165 : enemy.range;

  ctx.save();
  ctx.globalAlpha = 0.6 + 0.2 * Math.sin(tick * 0.28);
  ctx.lineWidth = 3;
  ctx.strokeStyle = isDoll ? "#ffd64b" : "#ff5d43";
  ctx.fillStyle = isDoll ? "rgba(248, 199, 45, 0.2)" : "rgba(227, 55, 50, 0.22)";
  ctx.setLineDash([7, 5]);
  if (isRanged) {
    ctx.fillRect(enemy.facing > 0 ? sx : sx - 300, enemy.aimY - 19, 300, 38);
    ctx.strokeRect(enemy.facing > 0 ? sx : sx - 300, enemy.aimY - 19, 300, 38);
  } else {
    ctx.beginPath();
    ctx.ellipse(sx, enemy.y, r, Math.min(60, r * 0.28), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  const label = isDoll
    ? "TEORIA DO ÚTERO!"
    : enemy.attackKind === "coin"
      ? "CHUVA DE OURO!"
      : isSlam
        ? "SECTÁRIO!"
        : enemy.id === "f50"
          ? "ATAQUE PESADO!"
          : "!";
  drawText(ctx, label, sx, enemy.y - enemy.drawSize - 18, 13, "#fff1ad", "center");
}

interface DrawableActor {
  readonly sheetKey: SheetKey;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: 1 | -1;
  readonly anim: BrawlerActorAnim;
  readonly drawSize: number;
  readonly isPlayer: boolean;
  readonly dead: boolean;
  readonly deadTicks: number;
  readonly hurtTicks: number;
  readonly invulnTicks: number;
  readonly name: string;
  readonly hp: number;
  readonly maxHp: number;
  readonly color: string;
  readonly boss: boolean;
  readonly showLabel: boolean;
}

function drawAfterimages(
  ctx: CanvasRenderingContext2D,
  state: Readonly<BrawlerState>,
  assets: RenderAssets,
): void {
  for (const ai of state.afterimages) {
    const img = assets.ensureSprite(ai.sheetKey);
    const meta = assets.spriteMeta[ai.sheetKey];
    if (!isImageReady(img)) continue;
    const cell = getSpriteCellSize(img, meta.cols, meta.rows);
    const x = ai.x - state.cameraX;
    const depthRatio = (ai.y - BRAWLER_LANE_TOP) / (BRAWLER_LANE_BOTTOM - BRAWLER_LANE_TOP);
    const size = ai.drawSize * (0.88 + depthRatio * 0.16);
    const frame = getBrawlerFrame(ai.anim, state.tick);
    const col = frame % meta.cols;
    const row = Math.floor(frame / meta.cols);
    ctx.save();
    ctx.globalAlpha = (ai.lifeTicks / ai.maxLifeTicks) * 0.36;
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(Math.round(x), Math.round(ai.y - ai.z));
    ctx.scale(ai.facing, 1);
    ctx.drawImage(
      img,
      col * cell.w,
      row * cell.h,
      cell.w,
      cell.h,
      -size / 2,
      -size + 8,
      size,
      size,
    );
    ctx.restore();
  }
}

function drawActor(
  ctx: CanvasRenderingContext2D,
  actor: DrawableActor,
  cameraX: number,
  tick: number,
  assets: RenderAssets,
): void {
  const x = actor.x - cameraX;
  const y = actor.y;
  if (x < -260 || x > ARENA_WIDTH + 260) return;

  const depthRatio = (y - BRAWLER_LANE_TOP) / (BRAWLER_LANE_BOTTOM - BRAWLER_LANE_TOP);
  const scaleDepth = 0.88 + depthRatio * 0.16;
  const size = actor.drawSize * scaleDepth;
  const fade = actor.dead ? Math.max(0.16, 1 - Math.max(0, actor.deadTicks - 22) * 0.015) : 1;
  const shadowScale = Math.max(0.55, 1 - actor.z * 0.004);

  ctx.save();
  ctx.globalAlpha = fade * 0.42 * shadowScale;
  ctx.fillStyle = "#3b2018";
  ctx.beginPath();
  ctx.ellipse(x, y + 2, size * 0.27 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const img = assets.ensureSprite(actor.sheetKey);
  const meta = assets.spriteMeta[actor.sheetKey];
  if (actor.isPlayer && actor.sheetKey === "pedro_evil" && isImageReady(assets.goldenFrogAtlas)) {
    const frogX = x - actor.facing * (size * 0.36);
    const isMoving = actor.anim === "walk";
    const isCroaking = actor.anim === "special" || actor.anim === "super";
    const frogHop = isMoving ? Math.abs(Math.sin(tick * 0.34)) * 16 : 0;
    const frogFrame = isCroaking ? 5 : isMoving ? 3 : Math.floor(tick / 20) % 2;
    const frogSize = size * 0.42;
    const frogHeight = frogSize * 0.88;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = "rgba(59,32,24,0.36)";
    ctx.beginPath();
    ctx.ellipse(frogX, y + 2, frogSize * 0.32, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(Math.round(frogX), Math.round(y - frogHop));
    ctx.scale(actor.facing, 1);
    drawGoldenFrogFrame(
      ctx,
      assets.goldenFrogAtlas,
      frogFrame,
      -frogSize / 2,
      -frogHeight + 6,
      frogSize,
      frogHeight,
    );
    ctx.restore();
  }
  if (isImageReady(img)) {
    const cell = getSpriteCellSize(img, meta.cols, meta.rows);
    const frame = getBrawlerFrame(actor.anim, tick);
    const col = frame % meta.cols;
    const row = Math.floor(frame / meta.cols);

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y - actor.z));
    ctx.scale(actor.facing, 1);
    ctx.globalAlpha =
      actor.isPlayer && actor.invulnTicks > 0 && Math.floor(tick / 3) % 2 === 0 ? 0.5 : fade;
    ctx.drawImage(
      img,
      col * cell.w,
      row * cell.h,
      cell.w,
      cell.h,
      -size / 2,
      -size + 8,
      size,
      size,
    );
    if (actor.hurtTicks > 0) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.5;
      ctx.drawImage(
        img,
        col * cell.w,
        row * cell.h,
        cell.w,
        cell.h,
        -size / 2,
        -size + 8,
        size,
        size,
      );
    }
    ctx.restore();
  }

  if (actor.isPlayer) {
    if (!actor.dead) {
      const markerY = y - actor.z - size;
      ctx.fillStyle = "#78e9ff";
      ctx.beginPath();
      ctx.moveTo(x - 8, markerY - 10);
      ctx.lineTo(x + 8, markerY - 10);
      ctx.lineTo(x, markerY - 1);
      ctx.fill();
    }
    return;
  }

  if (!actor.dead && actor.showLabel) {
    const bw = actor.boss ? 142 : 84;
    const top = y - size - 14;
    const labelW = Math.max(bw, actor.name.length * 6.8 + 14);
    ctx.save();
    traceSlantedRect(ctx, x - labelW / 2, top - 22, labelW, 17, 4);
    ctx.fillStyle = "rgba(9, 11, 16, 0.86)";
    ctx.fill();
    ctx.strokeStyle = actor.boss ? "#facc15" : "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
    drawHudText(
      ctx,
      actor.name,
      x + 2,
      top - 13,
      actor.name.length > 16 ? 10 : 11,
      actor.boss ? "#facc15" : "#f8fafc",
      "center",
      true,
    );
    drawBar(ctx, x - bw / 2, top, bw, 6, actor.hp / actor.maxHp, actor.color);
  }
}

function drawProjectiles(
  ctx: CanvasRenderingContext2D,
  state: Readonly<BrawlerState>,
  assets: RenderAssets,
): void {
  for (const pr of state.projectiles) {
    const x = pr.x - state.cameraX;
    const y = pr.y - 68;
    const dir = Math.sign(pr.vx) || 1;
    if (pr.kind === "coin") {
      drawGoldenCoin(ctx, assets, x, y, state.tick, 22);
    } else {
      const fxCol: 0 | 1 | 2 = pr.kind === "word" ? 0 : pr.kind === "sectario" ? 1 : 2;
      const label = pr.kind === "word" ? "FATOS!" : pr.kind === "note" ? "NOTA!" : "SECTÁRIO!";
      drawEnergyOrb(
        ctx,
        assets,
        x,
        y,
        dir,
        state.tick,
        fxCol,
        pr.kind === "sectario" ? 104 : 86,
        label,
        pr.owner === "player" ? "#fef08a" : "#ffffff",
        13,
      );
    }
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, state: Readonly<BrawlerState>): void {
  drawParticleList(
    ctx,
    state.particles.map((pt) => ({
      x: pt.x - state.cameraX,
      y: pt.y,
      size: pt.size,
      color: pt.color,
      alpha: pt.lifeTicks / pt.maxLifeTicks,
    })),
  );
}

function drawFloaters(ctx: CanvasRenderingContext2D, state: Readonly<BrawlerState>): void {
  for (const fl of state.floaters) {
    ctx.globalAlpha = clamp(fl.lifeTicks / 20, 0, 1);
    drawText(ctx, fl.text, fl.x - state.cameraX, fl.y, 18, fl.color, "center");
  }
  ctx.globalAlpha = 1;
}

function drawAbilityStrip(ctx: CanvasRenderingContext2D, state: Readonly<BrawlerState>): void {
  if (state.phase !== "fight" && state.phase !== "travel") return;
  const p = state.player;
  const slots = [
    { key: "J", name: "SOCO", unlocked: true, cdRatio: 0, energyOk: true },
    { key: "K", name: "CHUTE", unlocked: true, cdRatio: 0, energyOk: true },
    {
      key: "L",
      name: "XINGAR",
      unlocked: state.unlocks >= 1,
      cdRatio: clamp(p.specialCd / 145, 0, 1),
      energyOk: p.energy >= 15,
    },
    {
      key: "ESP",
      name: "BAN",
      unlocked: state.unlocks >= 2,
      cdRatio: clamp(p.banCd / 310, 0, 1),
      energyOk: p.energy >= 32,
    },
    {
      key: "T/Q",
      name: "ULT",
      unlocked: state.unlocks >= 3,
      cdRatio: clamp(p.ultimateCd / 520, 0, 1),
      energyOk: p.energy >= 48,
    },
  ] as const;

  const slotW = 86;
  const gap = 8;
  const totalW = slots.length * slotW + (slots.length - 1) * gap;
  const startX = (ARENA_WIDTH - totalW) / 2;
  const y = ARENA_HEIGHT - 36;

  ctx.save();
  slots.forEach((slot, idx) => {
    const sx = startX + idx * (slotW + gap);
    const ready = slot.unlocked && slot.cdRatio <= 0 && slot.energyOk;
    traceSlantedRect(ctx, sx, y, slotW, 24, 5);
    ctx.fillStyle = slot.unlocked ? "rgba(9, 11, 16, 0.88)" : "rgba(9, 11, 16, 0.52)";
    ctx.fill();
    ctx.strokeStyle = ready ? (idx >= 3 ? "#facc15" : "#22d3ee") : "rgba(148, 163, 184, 0.28)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (slot.unlocked && slot.cdRatio > 0) {
      ctx.save();
      traceSlantedRect(ctx, sx, y, slotW, 24, 5);
      ctx.clip();
      ctx.fillStyle = "rgba(250, 204, 21, 0.26)";
      ctx.fillRect(sx, y, slotW * (1 - slot.cdRatio), 24);
      ctx.restore();
    }

    drawHudText(
      ctx,
      slot.key,
      sx + 16,
      y + 12.5,
      10,
      slot.unlocked ? "#facc15" : "#64748b",
      "center",
      false,
    );
    drawHudText(
      ctx,
      slot.unlocked ? slot.name : "LOCK",
      sx + 56,
      y + 12.5,
      10,
      ready ? "#f8fafc" : "#64748b",
      "center",
      true,
    );
  });
  ctx.restore();
}

function drawHud(
  ctx: CanvasRenderingContext2D,
  state: Readonly<BrawlerState>,
  assets: RenderAssets,
  showAbilityStrip = true,
): void {
  const p = state.player;
  const stageName = (BRAWLER_STAGES[state.stageIndex] ?? BRAWLER_STAGES[0])?.name ?? "Vale do Nilo";
  const boss = state.enemies.find((e) => e.boss && e.hp > 0);
  const aliveCount = state.enemies.filter((e) => e.hp > 0).length;

  const isEvil = p.id === "pedro_evil";
  ctx.save();
  traceChamferRect(ctx, 14, 12, 62, 62, 9);
  ctx.fillStyle = isEvil ? "#a16207" : "#0e7490";
  ctx.fill();
  ctx.save();
  traceChamferRect(ctx, 16, 14, 58, 58, 7);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  if (isEvil && isImageReady(assets.pedroEvilPortrait)) {
    ctx.drawImage(assets.pedroEvilPortrait, 16, 14, 58, 58);
  } else if (isImageReady(assets.portraits)) {
    ctx.drawImage(assets.portraits, 0, 0, PORTRAIT_CELL, PORTRAIT_CELL, 16, 14, 58, 58);
  } else if (isImageReady(assets.pedroPortrait)) {
    ctx.drawImage(assets.pedroPortrait, 16, 14, 58, 58);
  }
  ctx.restore();
  traceChamferRect(ctx, 14, 12, 62, 62, 9);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  traceSlantedRect(ctx, 14, 60, 42, 15, 4);
  ctx.fillStyle = "#facc15";
  ctx.fill();
  drawBadgeText(ctx, `NV.${state.unlocks + 1}`, 37, 68, 11, "#090b10");

  drawNameplate(
    ctx,
    `${isEvil ? "PEDRO EVIL" : "PEDRO IVO"}  ${Math.ceil(p.hp)}/${p.maxHp}`,
    84,
    21,
    "left",
    isEvil ? "#facc15" : "#22d3ee",
    13,
  );
  drawArcadeLifeBar(ctx, {
    x: 84,
    y: 34,
    w: 296,
    h: 20,
    ratio: p.hp / p.maxHp,
    fillFrom: "left",
    skew: -8,
    tick: state.tick,
    accentStart: "#22c55e",
    accentEnd: "#facc15",
  });
  drawArcadeMeterBar(ctx, {
    x: 112,
    y: 60,
    w: 218,
    h: 10,
    ratio: p.energy / 100,
    fillFrom: "left",
    skew: -6,
    tick: state.tick,
    color: "#22d3ee",
    maxColor: "#22d3ee",
    tag: "EN",
  });

  drawCenterShield(ctx, ARENA_WIDTH / 2, 10, 174, 142, 58, "#facc15");
  drawHudText(ctx, stageName.toUpperCase(), ARENA_WIDTH / 2, 24, 11, "#facc15", "center", true);
  drawHudText(
    ctx,
    `0${state.stageIndex + 1} / 04`,
    ARENA_WIDTH / 2,
    46,
    22,
    "#f8fafc",
    "center",
    false,
  );

  if (boss) {
    drawNameplate(
      ctx,
      `CHEFE • ${boss.name}  ${Math.ceil(boss.hp)}/${boss.maxHp}`,
      ARENA_WIDTH - 16,
      21,
      "right",
      boss.color,
      13,
    );
    drawArcadeLifeBar(ctx, {
      x: ARENA_WIDTH - 322,
      y: 34,
      w: 306,
      h: 20,
      ratio: boss.hp / boss.maxHp,
      fillFrom: "left",
      skew: 8,
      tick: state.tick,
      accentStart: "#ef4444",
      accentEnd: boss.color,
    });
    drawNameplate(
      ctx,
      `XP ${state.xp}  •  KO ${state.kos}`,
      ARENA_WIDTH - 16,
      67,
      "right",
      "#facc15",
      11,
    );
  } else {
    traceSlantedRect(ctx, ARENA_WIDTH - 318, 12, 304, 62, 10);
    ctx.fillStyle = "rgba(9, 11, 16, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();

    drawHudText(ctx, "LINHA AUXILIAR", ARENA_WIDTH - 300, 27, 13, "#facc15", "left", true);
    drawHudText(ctx, `XP ${state.xp}`, ARENA_WIDTH - 28, 27, 14, "#22d3ee", "right", true);
    drawHudText(ctx, `DERROTADOS ${state.kos}`, ARENA_WIDTH - 300, 52, 13, "#e2e8f0", "left", true);
    drawHudText(ctx, `ATIVOS ${aliveCount}`, ARENA_WIDTH - 28, 52, 14, "#f87171", "right", true);
  }

  if (p.combo > 1) {
    drawComboBadge(ctx, p.combo, 18, 106, "left");
  }

  if (state.noticeTicks > 0 && state.noticeText) {
    traceSlantedRect(ctx, ARENA_WIDTH / 2 - 210, 92, 420, 34, 10);
    ctx.fillStyle = "rgba(9, 11, 16, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2;
    ctx.stroke();
    drawHudText(ctx, state.noticeText, ARENA_WIDTH / 2, 109, 20, "#facc15", "center", true);
  }

  if (state.bannerTicks > 0 && state.bannerText) {
    traceSlantedRect(ctx, 24, ARENA_HEIGHT - 80, ARENA_WIDTH - 48, 34, 8);
    ctx.fillStyle = "rgba(9, 11, 16, 0.92)";
    ctx.fill();
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2;
    ctx.stroke();
    drawHudText(
      ctx,
      state.bannerText,
      ARENA_WIDTH / 2,
      ARENA_HEIGHT - 63,
      14,
      "#fef9c3",
      "center",
      true,
    );
  }

  if (showAbilityStrip) {
    drawAbilityStrip(ctx, state);
  }
  ctx.restore();
}

export function renderBrawler(
  ctx: CanvasRenderingContext2D,
  state: Readonly<BrawlerState>,
  assets: RenderAssets,
  rng: Rng,
  viewportPadX = 0,
  showAbilityStrip = true,
): void {
  ctx.clearRect(-viewportPadX, 0, ARENA_WIDTH + viewportPadX * 2, ARENA_HEIGHT);
  drawBackground(ctx, state, assets, viewportPadX);

  ctx.save();
  if (state.shake > 0) {
    ctx.translate((rng() * 2 - 1) * state.shake * 0.65, (rng() * 2 - 1) * state.shake * 0.45);
  }

  drawGate(ctx, state);
  for (const enemy of state.enemies) {
    drawWarning(ctx, enemy, state.cameraX, state.tick);
  }
  drawAfterimages(ctx, state, assets);

  const actors: DrawableActor[] = [
    {
      sheetKey: state.player.id,
      x: state.player.x,
      y: state.player.y,
      z: state.player.z,
      facing: state.player.facing,
      anim: state.player.anim,
      drawSize: 186,
      isPlayer: true,
      dead: state.player.hp <= 0,
      deadTicks: 0,
      hurtTicks: state.player.hurtTicks,
      invulnTicks: state.player.invulnTicks,
      name: "PEDRO IVO",
      hp: state.player.hp,
      maxHp: state.player.maxHp,
      color: "#54cf69",
      boss: false,
      showLabel: false,
    },
    ...state.enemies.map((e) => ({
      sheetKey: e.id as SheetKey,
      x: e.x,
      y: e.y,
      z: 0,
      facing: e.facing,
      anim: e.anim,
      drawSize: e.drawSize,
      isPlayer: false,
      dead: e.hp <= 0,
      deadTicks: e.deadTicks,
      hurtTicks: e.hurtTicks,
      invulnTicks: 0,
      name: e.name,
      hp: e.hp,
      maxHp: e.maxHp,
      color: e.color,
      boss: e.boss,
      showLabel: state.phase === "fight" && e.mode !== "wind",
    })),
  ];

  actors.sort((a, b) => a.y - b.y);
  for (const actor of actors) {
    drawActor(ctx, actor, state.cameraX, state.tick, assets);
  }

  drawProjectiles(ctx, state, assets);
  drawParticles(ctx, state);
  ctx.restore();

  if (state.flashTicks > 0) {
    ctx.fillStyle = `rgba(255, 218, 133, ${Math.min(0.28, state.flashTicks * 0.015)})`;
    ctx.fillRect(-viewportPadX, 0, ARENA_WIDTH + viewportPadX * 2, ARENA_HEIGHT);
  }

  drawFloaters(ctx, state);
  drawHud(ctx, state, assets, showAbilityStrip);
}

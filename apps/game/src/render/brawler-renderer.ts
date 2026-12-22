import {
  BRAWLER_LANE_BOTTOM,
  BRAWLER_LANE_TOP,
  BRAWLER_STAGES,
  BRAWLER_WORLD_WIDTH,
} from "../game/brawler/stages";
import type { BrawlerActorAnim, BrawlerEnemy, BrawlerState } from "../game/brawler/types";
import { ARENA_HEIGHT, ARENA_WIDTH } from "../game/constants";
import type { Rng, SheetKey } from "../game/types";
import { isImageReady, type RenderAssets } from "./assets-types";
import { drawEnergyOrb, drawGoldenCoin, drawParticleList } from "./fx";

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
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "#120e10";
  ctx.lineWidth = Math.max(2, size / 8);
  ctx.lineJoin = "round";
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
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
  ctx.fillStyle = "#1a1317";
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = "#2c1d23";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, filled, h);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(x, y, filled, Math.max(1, h / 4));
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  state: Readonly<BrawlerState>,
  assets: RenderAssets,
): void {
  ctx.fillStyle = "#a96e31";
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  if (isImageReady(assets.nileStage)) {
    const img = assets.nileStage;
    const sw = Math.min(img.naturalWidth, (img.naturalHeight * ARENA_WIDTH) / ARENA_HEIGHT);
    const ratio = clamp(state.cameraX / (BRAWLER_WORLD_WIDTH - ARENA_WIDTH), 0, 1);
    const sx = ratio * (img.naturalWidth - sw);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, 0, sw, img.naturalHeight, 0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, BRAWLER_LANE_TOP);
    grad.addColorStop(0, "#76b9e5");
    grad.addColorStop(1, "#f4d091");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, ARENA_WIDTH, BRAWLER_LANE_TOP);
    ctx.fillStyle = "#397eac";
    ctx.fillRect(0, 295, ARENA_WIDTH, 70);
    ctx.fillStyle = "#d5a463";
    ctx.fillRect(0, BRAWLER_LANE_TOP, ARENA_WIDTH, ARENA_HEIGHT - BRAWLER_LANE_TOP);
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
    const img = assets.sprites[ai.sheetKey];
    const meta = assets.spriteMeta[ai.sheetKey];
    if (!isImageReady(img)) continue;
    const x = ai.x - state.cameraX;
    const depthRatio = (ai.y - BRAWLER_LANE_TOP) / (BRAWLER_LANE_BOTTOM - BRAWLER_LANE_TOP);
    const size = ai.drawSize * (0.88 + depthRatio * 0.16);
    const frame = getBrawlerFrame(ai.anim, state.tick);
    const col = frame % meta.cols;
    const row = Math.floor(frame / meta.cols);
    ctx.save();
    ctx.globalAlpha = (ai.lifeTicks / ai.maxLifeTicks) * 0.36;
    ctx.filter = "brightness(1.4) saturate(1.8)";
    ctx.translate(Math.round(x), Math.round(ai.y - ai.z));
    ctx.scale(ai.facing, 1);
    ctx.drawImage(
      img,
      col * meta.cell,
      row * meta.cell,
      meta.cell,
      meta.cell,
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

  const img = assets.sprites[actor.sheetKey];
  const meta = assets.spriteMeta[actor.sheetKey];
  if (isImageReady(img)) {
    const frame = getBrawlerFrame(actor.anim, tick);
    const col = frame % meta.cols;
    const row = Math.floor(frame / meta.cols);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(Math.round(x), Math.round(y - actor.z));
    ctx.scale(actor.facing, 1);
    ctx.globalAlpha =
      actor.isPlayer && actor.invulnTicks > 0 && Math.floor(tick / 3) % 2 === 0 ? 0.5 : fade;
    if (actor.hurtTicks > 0) {
      ctx.filter = "brightness(1.65)";
    }
    ctx.drawImage(
      img,
      col * meta.cell,
      row * meta.cell,
      meta.cell,
      meta.cell,
      -size / 2,
      -size + 8,
      size,
      size,
    );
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
    const bw = actor.boss ? 142 : 78;
    const top = y - size - 12;
    drawText(ctx, actor.name, x, top - 10, actor.name.length > 16 ? 9 : 11, "#f5eddf", "center");
    drawBar(ctx, x - bw / 2, top, bw, 5, actor.hp / actor.maxHp, actor.color);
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
      drawGoldenCoin(ctx, x, y, state.tick, 19);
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

function drawParticlesAndFloaters(
  ctx: CanvasRenderingContext2D,
  state: Readonly<BrawlerState>,
): void {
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
  for (const fl of state.floaters) {
    ctx.globalAlpha = clamp(fl.lifeTicks / 20, 0, 1);
    drawText(ctx, fl.text, fl.x - state.cameraX, fl.y, 18, fl.color, "center");
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx: CanvasRenderingContext2D, state: Readonly<BrawlerState>): void {
  const p = state.player;
  const stageName = (BRAWLER_STAGES[state.stageIndex] ?? BRAWLER_STAGES[0])?.name ?? "Vale do Nilo";
  const boss = state.enemies.find((e) => e.boss && e.hp > 0);
  const aliveCount = state.enemies.filter((e) => e.hp > 0).length;

  ctx.save();
  ctx.fillStyle = "rgba(17, 13, 22, 0.85)";
  ctx.fillRect(13, 12, 345, 72);
  drawText(ctx, "PEDRO IVO", 22, 24, 15, "#ffe3a0");
  drawText(ctx, `NV. ${state.unlocks + 1}`, 346, 24, 12, "#ffe3a0", "right");
  drawBar(ctx, 23, 38, 325, 17, p.hp / p.maxHp, "#54cf69");
  drawText(ctx, `${Math.ceil(p.hp)} / ${p.maxHp}`, 184, 46, 11, "#ffffff", "center");
  drawBar(ctx, 23, 62, 235, 8, p.energy / 100, "#51c9f4");
  drawText(ctx, "ENERGIA", 267, 66, 10, "#abdef9");

  ctx.fillStyle = "rgba(17, 13, 22, 0.85)";
  ctx.fillRect(399, 13, 162, 52);
  drawText(ctx, stageName.toUpperCase(), 480, 26, 11, "#ffe4b0", "center");
  drawText(ctx, `0${state.stageIndex + 1} / 04`, 480, 46, 17, "#f8d172", "center");

  ctx.fillStyle = "rgba(17, 13, 22, 0.85)";
  ctx.fillRect(605, 12, 342, 72);
  if (boss) {
    drawText(ctx, boss.name, 617, 24, 15, "#ffe3a0");
    drawText(ctx, "CHEFE", 935, 24, 11, "#ffc29d", "right");
    drawBar(ctx, 618, 38, 317, 17, boss.hp / boss.maxHp, boss.color);
    drawText(ctx, `${Math.ceil(boss.hp)} / ${boss.maxHp}`, 776, 46, 11, "#ffffff", "center");
    drawText(ctx, `XP ${state.xp}  •  KO ${state.kos}`, 937, 67, 11, "#eee1c9", "right");
  } else {
    drawText(ctx, "LINHA AUXILIAR", 617, 25, 14, "#ffe3a0");
    drawText(ctx, `XP ${state.xp}`, 935, 25, 14, "#f6d575", "right");
    drawText(ctx, `DERROTADOS ${state.kos}`, 617, 50, 13, "#efe1cd");
    drawText(ctx, `ATIVOS ${aliveCount}`, 936, 50, 13, "#ffe3a0", "right");
  }

  if (p.combo > 1) {
    drawText(ctx, `${p.combo} HITS`, 32, 112, 24, "#fde047");
  }

  if (state.noticeTicks > 0 && state.noticeText) {
    drawText(ctx, state.noticeText, ARENA_WIDTH / 2, 114, 24, "#fef08a", "center");
  }

  if (state.bannerTicks > 0 && state.bannerText) {
    ctx.fillStyle = "rgba(18, 13, 23, 0.9)";
    ctx.fillRect(20, ARENA_HEIGHT - 46, ARENA_WIDTH - 40, 34);
    ctx.strokeStyle = "#d2a95b";
    ctx.lineWidth = 2;
    ctx.strokeRect(20, ARENA_HEIGHT - 46, ARENA_WIDTH - 40, 34);
    drawText(ctx, state.bannerText, ARENA_WIDTH / 2, ARENA_HEIGHT - 29, 14, "#fff3d6", "center");
  }
  ctx.restore();
}

export function renderBrawler(
  ctx: CanvasRenderingContext2D,
  state: Readonly<BrawlerState>,
  assets: RenderAssets,
  rng: Rng,
): void {
  ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  drawBackground(ctx, state, assets);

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
  drawParticlesAndFloaters(ctx, state);
  ctx.restore();

  if (state.flashTicks > 0) {
    ctx.fillStyle = `rgba(255, 218, 133, ${Math.min(0.28, state.flashTicks * 0.015)})`;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  }

  drawHud(ctx, state);
}

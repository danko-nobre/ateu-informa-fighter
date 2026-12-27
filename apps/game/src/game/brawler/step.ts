import { ARENA_WIDTH } from "../constants";
import { PEDRO_EVIL_RANTS, PEDRO_RANTS } from "../roster";
import type { ActionType, DirectionalInput, GameEvent, OpponentId, PlayerId, Rng } from "../types";
import {
  BRAWLER_ENEMIES,
  BRAWLER_LANE_BOTTOM,
  BRAWLER_LANE_TOP,
  BRAWLER_STAGE_COUNT,
  BRAWLER_STAGES,
  BRAWLER_WORLD_WIDTH,
  BRAWLER_ZONE_WIDTH,
} from "./stages";
import type {
  BrawlerAttackKind,
  BrawlerCheckpoint,
  BrawlerEnemy,
  BrawlerPerkId,
  BrawlerPlayer,
  BrawlerPlayerAction,
  BrawlerStageDef,
  BrawlerState,
} from "./types";

const STEP_SEC = 1 / 60;
const BASE_MAX_HP = 160;
const PLAYER_SPEED_X = 248;
const PLAYER_SPEED_Y = 176;
const JUMP_VELOCITY = 13.6;
const JUMP_GRAVITY = 0.78;
const ENERGY_REGEN_PER_SEC = 8.5;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function computeStats(perks: readonly BrawlerPerkId[]) {
  let maxHp = BASE_MAX_HP;
  let meleeMult = 1;
  let specialMult = 1;
  let cooldownMult = 1;
  for (const perk of perks) {
    if (perk === "forca") meleeMult *= 1.15;
    if (perk === "vigor") maxHp += 30;
    if (perk === "recarga") cooldownMult *= 0.8;
    if (perk === "especial") specialMult *= 1.25;
  }
  return { maxHp, meleeMult, specialMult, cooldownMult };
}

function createPlayer(
  x: number,
  perks: readonly BrawlerPerkId[],
  playerId: PlayerId = "pedro",
): BrawlerPlayer {
  const s = computeStats(perks);
  return {
    id: playerId,
    x,
    y: 445,
    z: 0,
    vz: 0,
    facing: 1,
    hp: s.maxHp,
    maxHp: s.maxHp,
    energy: 100,
    anim: "idle",
    invulnTicks: 0,
    hurtTicks: 0,
    attackLockTicks: 0,
    specialCd: 0,
    banCd: 0,
    ultimateCd: 0,
    combo: 0,
    comboTicks: 0,
    action: null,
  };
}

function createEnemy(id: OpponentId, x: number, y: number, rng: Rng): BrawlerEnemy {
  const cfg = BRAWLER_ENEMIES[id];
  return {
    id: cfg.id,
    name: cfg.name,
    color: cfg.color,
    drawSize: cfg.drawSize,
    boss: Boolean(cfg.boss),
    speed: cfg.speed,
    damage: cfg.damage,
    windTicks: cfg.windTicks,
    recoveryTicks: cfg.recoveryTicks,
    range: cfg.range,
    xp: cfg.xp,
    x,
    y,
    facing: -1,
    hp: cfg.hp,
    maxHp: cfg.hp,
    anim: "idle",
    mode: "seek",
    modeTicks: Math.round(12 + rng() * 18),
    hurtTicks: 0,
    deadTicks: 0,
    knockVx: 0,
    attackCount: 0,
    attackKind: "melee",
    aimY: y,
  };
}

function pushEvent(state: BrawlerState, event: GameEvent): void {
  state.events.push(event);
}

function setNotice(state: BrawlerState, text: string, ticks = 125): void {
  state.noticeText = text;
  state.noticeTicks = ticks;
}

function setBanner(state: BrawlerState, text: string, ticks = 160): void {
  state.bannerText = text;
  state.bannerTicks = ticks;
}

function spawnBurst(
  state: BrawlerState,
  x: number,
  y: number,
  color: string,
  count: number,
  maxSize: number,
  rng: Rng,
): void {
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const speed = 75 + rng() * 185;
    const lifeTicks = Math.round(12 + rng() * 18);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      lifeTicks,
      maxLifeTicks: lifeTicks,
      color,
      size: 2 + rng() * maxSize,
    });
  }
}

function spawnAfterimage(state: BrawlerState): void {
  const p = state.player;
  state.afterimages.push({
    sheetKey: p.id,
    anim: p.anim,
    x: p.x,
    y: p.y,
    z: p.z,
    facing: p.facing,
    drawSize: 186,
    lifeTicks: 12,
    maxLifeTicks: 12,
  });
}

function spawnFloater(
  state: BrawlerState,
  text: string,
  x: number,
  y: number,
  color: string,
): void {
  state.floaters.push({ text, x, y, lifeTicks: 52, color });
}

export function getBrawlerStage(stageIndex: number): BrawlerStageDef {
  const idx = clamp(stageIndex, 0, BRAWLER_STAGE_COUNT - 1);
  const stage = BRAWLER_STAGES[idx] ?? BRAWLER_STAGES[0];
  if (!stage) {
    throw new RangeError(`Brawler stage not found: ${stageIndex}`);
  }
  return stage;
}

export function createBrawlerState(): BrawlerState {
  return {
    phase: "intro",
    playerId: "pedro",
    stageIndex: 0,
    previousStageIndex: 0,
    unlocks: 0,
    perks: [],
    xp: 0,
    kos: 0,
    cameraX: 0,
    tick: 0,
    hitstopTicks: 0,
    shake: 0,
    flashTicks: 0,
    clearWaitTicks: 0,
    noticeText: "",
    noticeTicks: 0,
    bannerText: "",
    bannerTicks: 0,
    player: createPlayer(145, []),
    enemies: [],
    projectiles: [],
    particles: [],
    afterimages: [],
    floaters: [],
    events: [],
  };
}

export function drainBrawlerEvents(state: BrawlerState): GameEvent[] {
  if (state.events.length === 0) return [];
  return state.events.splice(0, state.events.length);
}

export function buildBrawlerCheckpoint(state: Readonly<BrawlerState>): BrawlerCheckpoint {
  return {
    stageIndex: Math.min(state.stageIndex + 1, BRAWLER_STAGE_COUNT - 1),
    unlocks: state.unlocks,
    perks: state.perks.slice(),
    xp: state.xp,
    kos: state.kos,
  };
}

export function startBrawlerCampaign(state: BrawlerState, rng: Rng): void {
  state.stageIndex = 0;
  state.previousStageIndex = 0;
  state.unlocks = 0;
  state.perks = [];
  state.xp = 0;
  state.kos = 0;
  state.cameraX = 0;
  state.tick = 0;
  state.hitstopTicks = 0;
  state.shake = 0;
  state.flashTicks = 0;
  state.clearWaitTicks = 0;
  state.projectiles = [];
  state.particles = [];
  state.afterimages = [];
  state.floaters = [];
  state.player = createPlayer(145, [], state.playerId);
  launchBrawlerWave(state, 0, true, rng);
}

export function restoreBrawlerCheckpoint(
  state: BrawlerState,
  checkpoint: Readonly<BrawlerCheckpoint>,
): void {
  state.stageIndex = clamp(checkpoint.stageIndex, 0, BRAWLER_STAGE_COUNT - 1);
  state.previousStageIndex = state.stageIndex;
  state.unlocks = clamp(checkpoint.unlocks, 0, BRAWLER_STAGE_COUNT - 1);
  state.perks = checkpoint.perks.slice();
  state.xp = checkpoint.xp;
  state.kos = checkpoint.kos;
  state.hitstopTicks = 0;
  state.projectiles = [];
  state.particles = [];
  state.afterimages = [];
  state.floaters = [];
  state.enemies = [];
  const base = state.stageIndex * BRAWLER_ZONE_WIDTH;
  state.player = createPlayer(base + 145, state.perks, state.playerId);
  state.cameraX = clamp(base, 0, BRAWLER_WORLD_WIDTH - ARENA_WIDTH);
  state.phase = "intro";
}

export function launchBrawlerWave(
  state: BrawlerState,
  stageIndex: number,
  resetPlayer: boolean,
  rng: Rng,
): void {
  const stage = getBrawlerStage(stageIndex);
  state.stageIndex = stage.index;
  state.clearWaitTicks = 0;
  state.projectiles = [];
  const base = stage.index * BRAWLER_ZONE_WIDTH;

  if (resetPlayer) {
    state.player = createPlayer(base + 145, state.perks, state.playerId);
    state.cameraX = clamp(base, 0, BRAWLER_WORLD_WIDTH - ARENA_WIDTH);
  } else {
    state.player.x = clamp(state.player.x, base + 75, base + 275);
    state.player.y = 445;
    state.player.z = 0;
    state.player.vz = 0;
    state.player.action = null;
    state.player.attackLockTicks = 0;
    state.player.anim = "idle";
    state.player.invulnTicks = 65;
    state.player.energy = Math.min(100, state.player.energy + 30);
  }

  const laneSlots = [434, 386, 486] as const;
  state.enemies = stage.foes.map((id, i) =>
    createEnemy(
      id,
      base + Math.min(820, 600 + i * 95),
      laneSlots[i % laneSlots.length] ?? 434,
      rng,
    ),
  );

  state.phase = "fight";
  const boss = state.enemies.find((e) => e.boss);
  setNotice(state, boss ? `CHEFE: ${boss.name}` : stage.name.toUpperCase(), 130);
  pushEvent(state, { type: "sfx", id: "roundStart" });
  pushEvent(state, {
    type: "chat",
    text: `🏜️ VALE DO NILO — ${stage.name.toUpperCase()}!`,
    author: { name: "mod_do_canal", color: "#facc15" },
  });
}

export function chooseBrawlerPerk(state: BrawlerState, perkId: BrawlerPerkId): void {
  if (state.phase !== "perk") return;
  state.perks.push(perkId);
  const stats = computeStats(state.perks);
  state.player.maxHp = stats.maxHp;
  state.player.hp = Math.min(stats.maxHp, state.player.hp + Math.ceil(stats.maxHp * 0.5));
  state.player.energy = 100;
  state.player.specialCd = 0;
  state.player.banCd = 0;
  state.player.ultimateCd = 0;
  state.phase = "travel";
  const stage = getBrawlerStage(state.stageIndex);
  if (stage.unlockLabel) {
    setNotice(state, `NOVO PODER: ${stage.unlockLabel}`, 150);
  }
  pushEvent(state, { type: "sfx", id: "towerStep" });
}

export function triggerBrawlerJump(state: BrawlerState): boolean {
  if (state.phase !== "fight" && state.phase !== "travel") return false;
  const p = state.player;
  if (p.z > 0 || p.hurtTicks > 0 || p.action) return false;
  p.vz = JUMP_VELOCITY;
  p.anim = "jump";
  pushEvent(state, { type: "sfx", id: "jump" });
  return true;
}

export function triggerBrawlerAction(state: BrawlerState, action: ActionType, rng: Rng): boolean {
  if (state.phase !== "fight") return false;
  const p = state.player;
  if (p.action || p.attackLockTicks > 0 || p.hurtTicks > 0) return false;

  const stats = computeStats(state.perks);

  if (p.z > 0 && (action === "punch" || action === "kick")) {
    p.action = {
      kind: "kick",
      durationTicks: 20,
      activeTick: 4,
      damage: 26,
      reach: 136,
      depth: 62,
      knockback: 54,
      radius: 0,
      energyCost: 0,
      anim: "jump_kick",
      tick: 0,
      hasHit: false,
    };
    p.anim = "jump_kick";
    spawnAfterimage(state);
    pushEvent(state, { type: "sfx", id: "whiff" });
    return true;
  }

  if (p.z > 0) return false;

  if (action === "punch") {
    p.action = {
      kind: "punch",
      durationTicks: 18,
      activeTick: 6,
      damage: 14,
      reach: 106,
      depth: 50,
      knockback: 22,
      radius: 0,
      energyCost: 0,
      anim: "punch",
      tick: 0,
      hasHit: false,
    };
    p.anim = "punch";
    pushEvent(state, { type: "sfx", id: "whiff" });
    return true;
  }

  if (action === "kick") {
    p.action = {
      kind: "kick",
      durationTicks: 30,
      activeTick: 11,
      damage: 24,
      reach: 144,
      depth: 58,
      knockback: 46,
      radius: 0,
      energyCost: 0,
      anim: "kick",
      tick: 0,
      hasHit: false,
    };
    p.anim = "kick";
    pushEvent(state, { type: "sfx", id: "whiff" });
    return true;
  }

  if (action === "special") {
    if (state.unlocks < 1) {
      setNotice(state, "DESBLOQUEIA NA ZONA 2!", 60);
      return false;
    }
    if (p.specialCd > 0 || p.energy < 15) {
      setNotice(state, p.specialCd > 0 ? "RECARREGANDO..." : "ENERGIA INSUFICIENTE", 55);
      return false;
    }
    p.energy -= 15;
    p.specialCd = Math.round(145 * stats.cooldownMult);
    p.action = {
      kind: "special",
      durationTicks: 28,
      activeTick: 10,
      damage: 30,
      reach: 0,
      depth: 0,
      knockback: 36,
      radius: 0,
      energyCost: 15,
      anim: "special",
      tick: 0,
      hasHit: false,
    };
    p.anim = "special";
    spawnAfterimage(state);
    const pool = p.id === "pedro_evil" ? PEDRO_EVIL_RANTS : PEDRO_RANTS;
    const rant = pool[Math.floor(rng() * pool.length)] ?? pool[0];
    if (rant) {
      setBanner(state, `${p.id === "pedro_evil" ? "Pedro Evil" : "Pedro Ivo"}: ${rant.text}`, 125);
      pushEvent(state, { type: "voice", id: rant.voice });
    }
    pushEvent(state, { type: "sfx", id: p.id === "pedro_evil" ? "thunder" : "special" });
    return true;
  }

  if (action === "super") {
    if (state.unlocks < 2) {
      setNotice(state, "DESBLOQUEIA NA ZONA 3!", 60);
      return false;
    }
    if (p.banCd > 0 || p.energy < 32) {
      setNotice(state, p.banCd > 0 ? "RECARREGANDO..." : "ENERGIA INSUFICIENTE", 55);
      return false;
    }
    p.energy -= 32;
    p.banCd = Math.round(310 * stats.cooldownMult);
    p.action = {
      kind: "super",
      durationTicks: 42,
      activeTick: 18,
      damage: 52,
      reach: 0,
      depth: 0,
      knockback: 58,
      radius: 220,
      energyCost: 32,
      anim: "super",
      tick: 0,
      hasHit: false,
    };
    p.anim = "super";
    spawnAfterimage(state);
    if (p.id === "pedro_evil") {
      setBanner(state, "Pedro Evil: RAIO DA CLAREZA!!", 130);
      pushEvent(state, { type: "sfx", id: "thunder" });
      pushEvent(state, { type: "voice", id: "pedro_dourado_clareza" });
    } else {
      setBanner(state, "Pedro Ivo: BAN HAMMER DA LIVE!!", 130);
      pushEvent(state, { type: "sfx", id: "superFlash" });
      pushEvent(state, { type: "voice", id: "pedro_banido" });
    }
    return true;
  }

  if (action === "taunt") {
    if (state.unlocks < 3) {
      setNotice(state, "DESBLOQUEIA NA ZONA 4!", 60);
      return false;
    }
    if (p.ultimateCd > 0 || p.energy < 48) {
      setNotice(state, p.ultimateCd > 0 ? "RECARREGANDO..." : "ENERGIA INSUFICIENTE", 55);
      return false;
    }
    p.energy -= 48;
    p.ultimateCd = Math.round(520 * stats.cooldownMult);
    p.action = {
      kind: "taunt",
      durationTicks: 54,
      activeTick: 26,
      damage: 98,
      reach: 0,
      depth: 0,
      knockback: 88,
      radius: 460,
      energyCost: 48,
      anim: "super",
      tick: 0,
      hasHit: false,
    };
    p.anim = "super";
    spawnAfterimage(state);
    if (p.id === "pedro_evil") {
      setBanner(state, "Pedro Evil: TEM QUE TER CLAREZA!! O MAGNÂNIMO SAPO DOURADO!!", 190);
      pushEvent(state, { type: "sfx", id: "hyperCutin" });
      pushEvent(state, { type: "voice", id: "pedro_dourado_ahhhh" });
    } else {
      setBanner(state, "Pedro Ivo: CALMA É O CARALHO!! NINGUÉM VAI PAUTAR ESSE CANAL!!", 190);
      pushEvent(state, { type: "sfx", id: "hyperCutin" });
      pushEvent(state, { type: "voice", id: "pedro_calma" });
    }
    return true;
  }

  return false;
}

function hurtEnemy(
  state: BrawlerState,
  enemy: BrawlerEnemy,
  amount: number,
  knockback: number,
  dir: number,
  rng: Rng,
): void {
  if (enemy.hp <= 0) return;
  const dealt = Math.round(amount);
  const minX = state.stageIndex * BRAWLER_ZONE_WIDTH + 48;
  const maxX = (state.stageIndex + 1) * BRAWLER_ZONE_WIDTH - 45;

  enemy.hp = Math.max(0, enemy.hp - dealt);
  enemy.x = clamp(enemy.x + knockback * dir, minX, maxX);
  enemy.hurtTicks = enemy.boss ? 9 : 16;
  enemy.mode = "seek";
  enemy.modeTicks = Math.max(enemy.modeTicks, 15);
  enemy.anim = "hurt";
  enemy.knockVx = dir * 145;

  spawnBurst(state, enemy.x, enemy.y - 74, "#facc15", 8, 6, rng);
  spawnBurst(state, enemy.x, enemy.y - 74, enemy.color, 9, 5, rng);
  spawnFloater(state, `-${dealt}`, enemy.x, enemy.y - 115, "#fef08a");

  state.player.energy = Math.min(100, state.player.energy + 4.5);
  state.player.combo += 1;
  state.player.comboTicks = 110;
  state.shake = Math.min(9, state.shake + 2.8);
  state.hitstopTicks = Math.max(state.hitstopTicks, dealt >= 24 ? 5 : 3);

  if (enemy.hp <= 0) {
    enemy.deadTicks = 0;
    enemy.anim = "ko";
    enemy.mode = "dead";
    state.xp += enemy.xp;
    state.kos += 1;
    state.hitstopTicks = 10;
    spawnFloater(state, `+${enemy.xp} XP`, enemy.x, enemy.y - 152, "#86efac");
    spawnBurst(state, enemy.x, enemy.y - 60, "#fde68a", 24, 8, rng);
    pushEvent(state, { type: "sfx", id: "ko" });
  }
}

function hurtPlayer(state: BrawlerState, amount: number, dir: number, rng: Rng): void {
  const p = state.player;
  if (p.hp <= 0 || p.invulnTicks > 0) return;
  const minX = state.stageIndex * BRAWLER_ZONE_WIDTH + 40;
  const maxX = (state.stageIndex + 1) * BRAWLER_ZONE_WIDTH - 48;

  p.hp = Math.max(0, p.hp - amount);
  p.invulnTicks = 44;
  p.hurtTicks = 17;
  p.attackLockTicks = 14;
  p.action = null;
  p.anim = "hurt";
  p.x = clamp(p.x + dir * 26, minX, maxX);
  p.combo = 0;
  p.comboTicks = 0;

  spawnBurst(state, p.x, p.y - 68, "#f87171", 12, 5, rng);
  spawnFloater(state, `-${amount}`, p.x, p.y - 120, "#fca5a5");
  state.shake = 7;
  pushEvent(state, { type: "sfx", id: "hitHeavy" });

  if (p.hp <= 0) {
    p.anim = "ko";
    state.phase = "lost";
    pushEvent(state, { type: "voice", id: "ko_derrota" });
  }
}

function executePlayerAction(state: BrawlerState, action: BrawlerPlayerAction, rng: Rng): void {
  const p = state.player;
  const stats = computeStats(state.perks);
  const dmg = action.damage * (action.energyCost > 0 ? stats.specialMult : stats.meleeMult);

  if (action.kind === "special") {
    state.projectiles.push({
      owner: "player",
      kind: "word",
      damage: dmg,
      x: p.x + p.facing * 44,
      y: p.y,
      vx: p.facing * 560,
      lifeTicks: 58,
    });
    spawnBurst(state, p.x + p.facing * 40, p.y - 68, "#7dd3fc", 16, 6, rng);
    return;
  }

  if (action.radius > 0) {
    const isUltimate = action.kind === "taunt";
    state.flashTicks = isUltimate ? 28 : 16;
    state.shake = isUltimate ? 13 : 8;
    spawnBurst(
      state,
      p.x,
      p.y - 62,
      isUltimate ? "#38bdf8" : "#facc15",
      isUltimate ? 44 : 28,
      9,
      rng,
    );
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) continue;
      if (Math.hypot(enemy.x - p.x, (enemy.y - p.y) * 1.7) < action.radius) {
        hurtEnemy(state, enemy, dmg, action.knockback, enemy.x >= p.x ? 1 : -1, rng);
      }
    }
    pushEvent(state, { type: "sfx", id: "thunder" });
    return;
  }

  let hit = false;
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) continue;
    const dx = enemy.x - p.x;
    const dy = enemy.y - p.y;
    if (Math.abs(dy) <= action.depth && Math.abs(dx) <= action.reach && dx * p.facing >= -28) {
      hurtEnemy(state, enemy, dmg, action.knockback, p.facing, rng);
      hit = true;
    }
  }
  if (hit) {
    pushEvent(state, { type: "sfx", id: action.kind === "kick" ? "hitHeavy" : "hitLight" });
  }
}

function stepPlayer(state: BrawlerState, input: Readonly<DirectionalInput>, rng: Rng): void {
  const p = state.player;
  p.invulnTicks = Math.max(0, p.invulnTicks - 1);
  p.hurtTicks = Math.max(0, p.hurtTicks - 1);
  p.attackLockTicks = Math.max(0, p.attackLockTicks - 1);
  p.specialCd = Math.max(0, p.specialCd - 1);
  p.banCd = Math.max(0, p.banCd - 1);
  p.ultimateCd = Math.max(0, p.ultimateCd - 1);
  p.comboTicks = Math.max(0, p.comboTicks - 1);
  if (p.comboTicks === 0) p.combo = 0;
  p.energy = Math.min(100, p.energy + ENERGY_REGEN_PER_SEC * STEP_SEC);

  if (p.z > 0 || p.vz > 0) {
    p.z += p.vz;
    p.vz -= JUMP_GRAVITY;
    if (p.z <= 0) {
      p.z = 0;
      p.vz = 0;
      if (p.action && p.action.anim === "jump_kick") {
        p.action = null;
      }
    }
  }

  const dx = Number(input.right) - Number(input.left);
  const dy = Number(input.down) - Number(input.up);
  const base = state.stageIndex * BRAWLER_ZONE_WIDTH;
  const maxX =
    state.phase === "travel"
      ? (state.stageIndex + 1) * BRAWLER_ZONE_WIDTH + 200
      : (state.stageIndex + 1) * BRAWLER_ZONE_WIDTH - 44;

  if (p.action) {
    p.action.tick += 1;
    if (p.z > 0 && dx !== 0) {
      p.x = clamp(p.x + dx * PLAYER_SPEED_X * 0.72 * STEP_SEC, Math.max(44, base + 44), maxX);
    }
    if (!p.action.hasHit && p.action.tick >= p.action.activeTick) {
      p.action.hasHit = true;
      executePlayerAction(state, p.action, rng);
    }
    if (p.action && p.action.tick >= p.action.durationTicks) {
      p.action = null;
      p.anim = p.z > 0 ? "jump" : "idle";
    }
    return;
  }

  if (p.hurtTicks > 0) {
    p.anim = "hurt";
    return;
  }

  if (dx !== 0) p.facing = dx > 0 ? 1 : -1;

  let vx = dx;
  let vy = dy;
  if (vx !== 0 && vy !== 0) {
    vx *= 0.7071;
    vy *= 0.7071;
  }

  p.x = clamp(p.x + vx * PLAYER_SPEED_X * STEP_SEC, Math.max(44, base + 44), maxX);
  p.y = clamp(p.y + vy * PLAYER_SPEED_Y * STEP_SEC, BRAWLER_LANE_TOP, BRAWLER_LANE_BOTTOM);
  p.anim = p.z > 0 ? "jump" : dx !== 0 || dy !== 0 ? "walk" : "idle";

  if (state.phase === "travel" && p.x >= (state.stageIndex + 1) * BRAWLER_ZONE_WIDTH + 160) {
    state.previousStageIndex = state.stageIndex;
    state.stageIndex = Math.min(state.stageIndex + 1, BRAWLER_STAGE_COUNT - 1);
    state.cameraX = clamp(
      state.stageIndex * BRAWLER_ZONE_WIDTH,
      0,
      BRAWLER_WORLD_WIDTH - ARENA_WIDTH,
    );
    state.phase = "intro";
  }
}

function executeEnemyAttack(state: BrawlerState, enemy: BrawlerEnemy, rng: Rng): void {
  const p = state.player;
  const dx = p.x - enemy.x;
  const dy = p.y - enemy.y;
  enemy.anim =
    enemy.attackKind === "doll"
      ? "super"
      : enemy.attackKind === "coin" ||
          enemy.attackKind === "note" ||
          enemy.attackKind === "sectario"
        ? "special"
        : "punch";
  enemy.mode = "strike";
  enemy.modeTicks = 16;

  if (
    enemy.attackKind === "coin" ||
    enemy.attackKind === "note" ||
    enemy.attackKind === "sectario"
  ) {
    state.projectiles.push({
      owner: "enemy",
      kind: enemy.attackKind,
      damage: enemy.damage,
      x: enemy.x + enemy.facing * 50,
      y: enemy.aimY,
      vx: enemy.facing * (enemy.attackKind === "coin" ? 335 : 290),
      lifeTicks: 108,
    });
    spawnBurst(state, enemy.x, enemy.y - 70, enemy.color, 12, 6, rng);
    pushEvent(state, { type: "sfx", id: "special" });
    return;
  }

  const radius =
    enemy.attackKind === "doll" ? 215 : enemy.attackKind === "slam" ? 165 : enemy.range + 22;
  const depth = enemy.attackKind === "doll" ? 94 : enemy.attackKind === "slam" ? 84 : 54;

  if (
    state.player.z < 52 &&
    Math.abs(dx) < radius &&
    Math.abs(dy) < depth &&
    (enemy.attackKind === "doll" || enemy.attackKind === "slam" || dx * enemy.facing >= -42)
  ) {
    hurtPlayer(state, enemy.damage + (enemy.attackKind === "doll" ? 5 : 0), dx >= 0 ? 1 : -1, rng);
  }

  if (enemy.attackKind === "doll" || enemy.attackKind === "slam") {
    state.shake = 8;
    state.flashTicks = 14;
    spawnBurst(state, enemy.x, enemy.y - 46, enemy.color, 30, 8, rng);
    pushEvent(state, { type: "sfx", id: "thunder" });
  } else {
    spawnBurst(state, enemy.x + enemy.facing * 48, enemy.y - 60, enemy.color, 6, 5, rng);
    pushEvent(state, { type: "sfx", id: "whiff" });
  }
}

function stepEnemy(state: BrawlerState, enemy: BrawlerEnemy, index: number, rng: Rng): void {
  if (enemy.hp <= 0) {
    enemy.deadTicks += 1;
    enemy.anim = "ko";
    return;
  }

  const minX = state.stageIndex * BRAWLER_ZONE_WIDTH + 46;
  const maxX = (state.stageIndex + 1) * BRAWLER_ZONE_WIDTH - 46;

  if (enemy.hurtTicks > 0) {
    enemy.hurtTicks -= 1;
    enemy.anim = "hurt";
    enemy.x = clamp(enemy.x + enemy.knockVx * STEP_SEC, minX, maxX);
    enemy.knockVx *= 0.82;
    return;
  }

  enemy.modeTicks = Math.max(0, enemy.modeTicks - 1);

  if (enemy.mode === "wind") {
    enemy.anim = enemy.attackKind === "doll" ? "super" : "special";
    if (enemy.modeTicks <= 0) {
      executeEnemyAttack(state, enemy, rng);
    }
    return;
  }

  if (enemy.mode === "strike") {
    if (enemy.modeTicks <= 0) {
      enemy.mode = "recover";
      enemy.modeTicks = enemy.recoveryTicks;
      enemy.anim = "idle";
    }
    return;
  }

  if (enemy.mode === "recover") {
    enemy.anim = "idle";
    if (enemy.modeTicks <= 0) {
      enemy.mode = "seek";
    }
    return;
  }

  const p = state.player;
  const dx = p.x - enemy.x;
  const dy = p.y - enemy.y;
  enemy.facing = dx >= 0 ? 1 : -1;

  const isRanged =
    enemy.id === "krupskaia" ||
    (enemy.id === "pavanaton" && enemy.attackCount % 4 === 1) ||
    (enemy.id === "grande_lider" && enemy.attackCount % 4 === 2);

  let nextKind: BrawlerAttackKind = "melee";
  if (enemy.id === "pavanaton" && enemy.attackCount % 4 === 0) nextKind = "doll";
  else if (enemy.id === "grande_lider" && enemy.attackCount % 3 === 1) nextKind = "slam";
  else if (isRanged) {
    nextKind =
      enemy.id === "pavanaton" ? "coin" : enemy.id === "grande_lider" ? "sectario" : "note";
  }

  const reach =
    nextKind === "doll"
      ? 192
      : nextKind === "slam"
        ? 134
        : isRanged
          ? Math.max(enemy.range, 260)
          : enemy.range;
  const depth = nextKind === "doll" ? 88 : nextKind === "slam" ? 75 : 44;

  if (Math.abs(dx) <= reach && Math.abs(dy) <= depth && enemy.modeTicks <= 0) {
    enemy.attackKind = nextKind;
    enemy.mode = "wind";
    enemy.modeTicks = nextKind === "doll" ? 74 : nextKind === "slam" ? 54 : enemy.windTicks;
    enemy.aimY = p.y;
    enemy.attackCount += 1;
    enemy.anim = nextKind === "doll" ? "super" : "special";
    if (nextKind === "doll") {
      setBanner(state, "Pavanaton: A vida começa no meu útero!!", 175);
      pushEvent(state, { type: "sfx", id: "special" });
    } else if (nextKind === "slam") {
      setBanner(state, "Grande Líder: SECTÁRIO!! RACHE IMEDIATAMENTE!!", 130);
    }
    return;
  }

  const targetY = p.y + ((index % 3) - 1) * 16;
  let vx = 0;
  let vy = 0;
  if (Math.abs(dx) > Math.max(49, reach * 0.7)) vx = Math.sign(dx);
  if (Math.abs(targetY - enemy.y) > 9) vy = Math.sign(targetY - enemy.y);
  for (const other of state.enemies) {
    if (other === enemy || other.hp <= 0) continue;
    if (Math.abs(enemy.x - other.x) < 65 && Math.abs(enemy.y - other.y) < 27) {
      vy += enemy.y >= other.y ? 0.55 : -0.55;
    }
  }
  if (Math.abs(dx) < 45) vx = -Math.sign(dx || 1) * 0.38;

  const norm = Math.max(1, Math.hypot(vx, vy));
  enemy.x = clamp(enemy.x + (vx / norm) * enemy.speed * STEP_SEC, minX, maxX);
  enemy.y = clamp(
    enemy.y + (vy / norm) * enemy.speed * 0.58 * STEP_SEC,
    BRAWLER_LANE_TOP,
    BRAWLER_LANE_BOTTOM,
  );
  enemy.anim = Math.abs(vx) + Math.abs(vy) > 0.1 ? "walk" : "idle";
}

function stepProjectiles(state: BrawlerState, rng: Rng): void {
  for (const pr of state.projectiles) {
    pr.x += pr.vx * STEP_SEC;
    pr.lifeTicks -= 1;
    if (pr.lifeTicks <= 0) continue;

    if (pr.owner === "player") {
      for (const enemy of state.enemies) {
        if (enemy.hp > 0 && Math.abs(enemy.x - pr.x) < 48 && Math.abs(enemy.y - pr.y) < 62) {
          hurtEnemy(state, enemy, pr.damage, 38, Math.sign(pr.vx), rng);
          pr.lifeTicks = 0;
          break;
        }
      }
    } else if (
      state.player.z < 52 &&
      Math.abs(state.player.x - pr.x) < 40 &&
      Math.abs(state.player.y - pr.y) < 44
    ) {
      hurtPlayer(state, pr.damage, Math.sign(pr.vx), rng);
      pr.lifeTicks = 0;
    }
  }

  state.projectiles = state.projectiles.filter(
    (pr) => pr.lifeTicks > 0 && pr.x > 0 && pr.x < BRAWLER_WORLD_WIDTH,
  );
}

function finishBrawlerStage(state: BrawlerState): void {
  state.clearWaitTicks = 0;
  state.player.action = null;
  state.player.anim = "idle";
  state.projectiles = [];

  if (state.stageIndex >= BRAWLER_STAGE_COUNT - 1) {
    state.phase = "won";
    pushEvent(state, { type: "sfx", id: "win" });
    pushEvent(state, { type: "voice", id: "pedro_beijo_alegre" });
    return;
  }

  state.unlocks = Math.max(state.unlocks, state.stageIndex + 1);
  state.phase = "perk";
  pushEvent(state, { type: "sfx", id: "win" });
}

export function stepBrawler(
  state: BrawlerState,
  input: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  state.tick += 1;
  state.noticeTicks = Math.max(0, state.noticeTicks - 1);
  state.bannerTicks = Math.max(0, state.bannerTicks - 1);
  state.shake = Math.max(0, state.shake - 0.58);
  state.flashTicks = Math.max(0, state.flashTicks - 1);

  if (state.hitstopTicks > 0) {
    state.hitstopTicks -= 1;
    return;
  }

  for (const pt of state.particles) {
    pt.x += pt.vx * STEP_SEC;
    pt.y += pt.vy * STEP_SEC;
    pt.vy += 350 * STEP_SEC;
    pt.lifeTicks -= 1;
  }
  state.particles = state.particles.filter((pt) => pt.lifeTicks > 0);

  for (const ai of state.afterimages) {
    ai.lifeTicks -= 1;
  }
  state.afterimages = state.afterimages.filter((ai) => ai.lifeTicks > 0);

  for (const fl of state.floaters) {
    fl.y -= 42 * STEP_SEC;
    fl.lifeTicks -= 1;
  }
  state.floaters = state.floaters.filter((fl) => fl.lifeTicks > 0);

  if (state.phase === "fight" || state.phase === "travel") {
    stepPlayer(state, input, rng);
    if (state.phase === "fight") {
      for (let i = 0; i < state.enemies.length; i++) {
        if (state.phase !== "fight") break;
        const enemy = state.enemies[i];
        if (enemy) stepEnemy(state, enemy, i, rng);
      }
      if (state.phase === "fight") {
        stepProjectiles(state, rng);
      }
      if (
        state.phase === "fight" &&
        state.enemies.length > 0 &&
        state.enemies.every((e) => e.hp <= 0)
      ) {
        state.clearWaitTicks += 1;
        if (state.clearWaitTicks >= 55) {
          finishBrawlerStage(state);
        }
      }
    }
  }

  const zoneCam = clamp(
    state.stageIndex * BRAWLER_ZONE_WIDTH,
    0,
    BRAWLER_WORLD_WIDTH - ARENA_WIDTH,
  );
  const nextZoneCam = clamp(
    (state.stageIndex + 1) * BRAWLER_ZONE_WIDTH,
    0,
    BRAWLER_WORLD_WIDTH - ARENA_WIDTH,
  );
  const targetCam =
    state.phase === "travel" ? clamp(state.player.x - 220, zoneCam, nextZoneCam) : zoneCam;
  state.cameraX += (targetCam - state.cameraX) * 0.14;
}

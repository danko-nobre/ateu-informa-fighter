import { applyDamage } from "./combat";
import { ARENA_WIDTH, GRAVITY, GROUND_Y, MAX_METER, STAGE_WIDTH } from "./constants";
import { emitChat, emitSfx, emitVoice } from "./events";
import {
  addFloatingText,
  getFighterBySide,
  getOpponentFighter,
  spawnHitBurst,
  spawnParticles,
} from "./state";
import type {
  DirectionalInput,
  Fighter,
  FighterSide,
  GameState,
  GoldenFrogEntity,
  RagingFrogEntity,
  Rng,
} from "./types";

const FROG_FOLLOW_OFFSET_X = 96;
const FROG_LEASH_DEADZONE = 152;
const FROG_TONGUE_RANGE = 240;
const FROG_TONGUE_COOLDOWN_TICKS = 210;
const FROG_TONGUE_WINDUP_TICKS = 22;
const FROG_TONGUE_STRIKE_TICKS = 22;
const FROG_TONGUE_DAMAGE = 6;
const FROG_TONGUE_METER_GAIN = 24;
const FROG_PASSIVE_METER_PER_TICK = 0.045;

const RAGING_DASH_TICKS = 30;
const RAGING_BLACKOUT_TICKS = 84;
const RAGING_FINISH_TICKS = 66;

const RAGING_KANJIS = [
  "明",
  "晰",
  "蛙",
  "金",
  "天",
  "覇",
  "神",
  "雷",
  "王",
  "喝",
  "極",
  "滅",
] as const;

export function createGoldenFrog(playerX: number, owner: FighterSide = "p1"): GoldenFrogEntity {
  return {
    owner,
    x: Math.max(58, playerX - FROG_FOLLOW_OFFSET_X),
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: owner === "p1" ? 1 : -1,
    state: "idle",
    stateTimer: 0,
    stateDur: 0,
    meter: 0,
    notifiedFull: false,
    tongueCooldown: 120,
    tongueLength: 0,
    tongueMaxLength: 0,
    tongueTargetY: GROUND_Y - 76,
    hasHit: false,
  };
}

export function commandGoldenFrog(
  state: GameState,
  ownerFighter: Fighter,
  slamDown: boolean,
  rng: Rng,
): boolean {
  const frog = state.goldenFrog;
  if (!frog || frog.owner !== ownerFighter.side) return false;
  if (frog.state !== "idle" && frog.state !== "land") return false;
  const target = getOpponentFighter(state, ownerFighter.side);
  frog.facing = target.x >= frog.x ? 1 : -1;
  if (slamDown) {
    const dx = target.x - frog.x;
    frog.vx = Math.max(-10.5, Math.min(10.5, dx / 18));
    frog.vy = -12.6;
    frog.state = "hop";
    frog.stateTimer = 0;
    frog.stateDur = 36;
    frog.tongueCooldown = 48;
    emitSfx(state, "jump");
    spawnParticles(state, rng, frog.x, GROUND_Y - 6, "#facc15", 10, 4.5);
    addFloatingText(state, frog.x, frog.y - 84, "SALTO DO SAPO!!", "#facc15", 15);
    return true;
  }
  frog.state = "tongue_windup";
  frog.stateTimer = 0;
  frog.stateDur = 10;
  frog.tongueCooldown = 95;
  emitSfx(state, "squawk");
  addFloatingText(state, frog.x, frog.y - 84, "LINGUADA!!", "#fde047", 15);
  return true;
}

export function addGoldenFrogMeter(state: GameState, amount: number): void {
  const frog = state.goldenFrog;
  if (!frog || amount <= 0) return;
  frog.meter = Math.min(MAX_METER, frog.meter + amount);
  if (frog.meter >= MAX_METER && !frog.notifiedFull) {
    frog.notifiedFull = true;
    emitSfx(state, "superFlash");
    addFloatingText(state, frog.x, frog.y - 104, "SAPO 100%! SHUN GOKU!", "#facc15", 16);
    emitChat(
      state,
      "🐸👑 O MAGNÂNIMO SAPO DOURADO CARREGOU 100%! USE A ULT PARA O SHUN GOKU SAPO!!",
      { name: "sapo_dourado_oficial", color: "#facc15" },
    );
  }
}

export function startRagingFrog(state: GameState, ownerSide: FighterSide = "p1"): void {
  const owner = getFighterBySide(state, ownerSide);
  const target = getOpponentFighter(state, ownerSide);
  const facing: 1 | -1 = target.x >= owner.x ? 1 : -1;
  state.projectiles = state.projectiles.filter((pr) => pr.owner === ownerSide);
  owner.facing = facing;
  owner.invuln = RAGING_DASH_TICKS + RAGING_BLACKOUT_TICKS + RAGING_FINISH_TICKS;
  owner.vx = 0;
  owner.vy = 0;
  const raging: RagingFrogEntity = {
    owner: ownerSide,
    phase: "dash",
    timer: RAGING_DASH_TICKS,
    maxTimer: RAGING_DASH_TICKS,
    startX: owner.x,
    x: owner.x,
    y: GROUND_Y,
    facing,
    hitFlashes: [],
  };
  state.ragingFrog = raging;
  emitSfx(state, "thunder");
  emitChat(state, "明晰 🐸 SHUN GOKU SAPO!! O REI DA MONTARIA AVANÇOU PARA A FINALIZAÇÃO!!", {
    name: "sapo_dourado_oficial",
    color: "#facc15",
  });
}

export function updateRagingFrog(state: GameState, rng: Rng): boolean {
  const rf = state.ragingFrog;
  if (!rf) return false;

  const owner = getFighterBySide(state, rf.owner);
  const target = getOpponentFighter(state, rf.owner);
  rf.timer--;

  if (rf.phase === "dash") {
    const progress = 1 - rf.timer / rf.maxTimer;
    const eased = 1 - (1 - progress) * (1 - progress);
    const maxDashDist = 420;
    const rawTargetX = Math.max(76, Math.min(STAGE_WIDTH - 76, target.x - rf.facing * 42));
    const delta = rawTargetX - rf.startX;
    const clampedTargetX =
      Math.abs(delta) > maxDashDist ? rf.startX + Math.sign(delta) * maxDashDist : rawTargetX;
    rf.x = rf.startX + (clampedTargetX - rf.startX) * eased;
    owner.x = rf.x;
    owner.y = GROUND_Y;
    if (rf.timer % 4 === 0) {
      spawnParticles(state, rng, rf.x - rf.facing * 24, GROUND_Y - 56, "#facc15", 5, 4.5);
    }

    if (rf.timer <= 0) {
      const grabbed =
        Math.abs(target.x - owner.x) <= 135 && target.y >= GROUND_Y - 72 && target.state !== "ko";
      if (!grabbed) {
        state.ragingFrog = null;
        owner.invuln = 0;
        owner.state = "idle";
        addFloatingText(state, owner.x, owner.y - 180, "SHUN GOKU DESVIADO!", "#38bdf8", 18);
        return true;
      }
      target.vx = 0;
      rf.phase = "blackout";
      rf.timer = RAGING_BLACKOUT_TICKS;
      rf.maxTimer = RAGING_BLACKOUT_TICKS;
      rf.hitFlashes = [];
      state.shake = 18;
      emitSfx(state, "crack");
    }
    return true;
  }

  if (rf.phase === "blackout") {
    const elapsed = rf.maxTimer - rf.timer;
    if (elapsed > 0 && elapsed % 6 === 0 && rf.hitFlashes.length < RAGING_KANJIS.length) {
      const idx = rf.hitFlashes.length;
      const fx = target.x - state.cameraX + (rng() - 0.5) * 260;
      const fy = GROUND_Y - 120 + (rng() - 0.5) * 190;
      rf.hitFlashes.push({
        x: Math.max(120, Math.min(ARENA_WIDTH - 120, fx)),
        y: Math.max(90, Math.min(GROUND_Y - 60, fy)),
        age: 0,
        kanji: RAGING_KANJIS[idx] ?? "明",
      });
      state.shake = 14;
      emitSfx(state, idx % 3 === 0 ? "thunder" : idx % 2 === 0 ? "crack" : "hitHeavy");
    }
    rf.hitFlashes = rf.hitFlashes.map((fl) => ({ ...fl, age: fl.age + 1 }));

    if (rf.timer <= 0) {
      rf.phase = "finish";
      rf.timer = RAGING_FINISH_TICKS;
      rf.maxTimer = RAGING_FINISH_TICKS;
      state.superFlash = 24;
      state.shake = 22;
      emitSfx(state, "ko");
      emitVoice(state, "pedro_dourado_clareza");
      if (state.gameMode === "training") {
        target.hp = 1;
        target.state = "hurt";
      } else {
        target.hp = 0;
        target.displayHp = 0;
        target.state = "ko";
      }
      target.vx = rf.facing * 9.5;
      target.vy = -10;
      if (state.goldenFrog && state.goldenFrog.owner === rf.owner) {
        state.goldenFrog.x = Math.max(76, Math.min(STAGE_WIDTH - 76, rf.x - rf.facing * 56));
        state.goldenFrog.y = GROUND_Y;
        state.goldenFrog.state = "croak";
      }
    }
    return true;
  }

  if (rf.timer <= 0) {
    state.ragingFrog = null;
    if (state.gameMode === "training") {
      owner.state = "idle";
      return true;
    }
    if (rf.owner === "p1") {
      state.p1Wins++;
    } else {
      state.p2Wins++;
    }
    owner.state = "win";
    owner.vx = 0;
    state.announcerText = "明晰 • K.O.!!";
    state.announcerTimer = 95;
    state.phase = "round_end";
    state.phaseTimer = 100;
  }
  return true;
}

export function updateGoldenFrog(
  state: GameState,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  const frog = state.goldenFrog;
  if (!frog) return;
  const owner = getFighterBySide(state, frog.owner);
  const target = getOpponentFighter(state, frog.owner);
  if (owner.fighterId !== "pedro_evil") return;
  if (state.ragingFrog) return;
  if (state.projectiles.some((pr) => pr.kind === "golden_frog")) return;

  if (state.phase === "round_end") {
    frog.state = owner.state === "win" ? "croak" : "idle";
    frog.y = GROUND_Y;
    frog.tongueLength = 0;
    return;
  }
  if (state.phase !== "fight") return;

  addGoldenFrogMeter(state, FROG_PASSIVE_METER_PER_TICK);
  if (frog.tongueCooldown > 0) frog.tongueCooldown--;

  frog.stateTimer++;

  if (frog.state === "hop_windup") {
    frog.tongueLength = 0;
    if (frog.stateTimer >= frog.stateDur) {
      const preferredX = Math.max(
        56,
        Math.min(STAGE_WIDTH - 56, owner.x - owner.facing * FROG_FOLLOW_OFFSET_X),
      );
      const dx = preferredX - frog.x;
      frog.facing = dx >= 0 ? 1 : -1;
      frog.vx = Math.max(-6.8, Math.min(6.8, dx / 22));
      frog.vy = -10.4;
      frog.state = "hop";
      frog.stateTimer = 0;
      frog.stateDur = 36;
      emitSfx(state, "jump");
    }
    return;
  }

  if (frog.state === "hop") {
    frog.x = Math.max(46, Math.min(STAGE_WIDTH - 46, frog.x + frog.vx));
    frog.y += frog.vy;
    frog.vy += GRAVITY;
    if (frog.y >= GROUND_Y) {
      frog.y = GROUND_Y;
      frog.vx = 0;
      frog.vy = 0;
      frog.state = "land";
      frog.stateTimer = 0;
      frog.stateDur = 10;
      spawnParticles(state, rng, frog.x, GROUND_Y - 4, "#facc15", 8, 3.6);
      if (Math.abs(frog.x - target.x) <= 78 && target.y >= GROUND_Y - 56 && target.state !== "ko") {
        applyDamage(
          state,
          owner,
          target,
          8,
          6.4,
          -7.5,
          true,
          false,
          playerInput,
          rng,
          { x: frog.x, y: GROUND_Y - 24 },
          { launches: true },
        );
        addGoldenFrogMeter(state, 16);
      }
    }
    return;
  }

  if (frog.state === "land") {
    if (frog.stateTimer >= frog.stateDur) {
      frog.state = "idle";
      frog.stateTimer = 0;
    }
    return;
  }

  if (frog.state === "tongue_windup") {
    frog.facing = target.x >= frog.x ? 1 : -1;
    if (frog.stateTimer % 6 === 0) {
      spawnParticles(state, rng, frog.x + frog.facing * 24, frog.y - 36, "#facc15", 3, 2.6);
    }
    if (frog.stateTimer >= frog.stateDur) {
      const dist = Math.abs(target.x - frog.x);
      frog.state = "tongue_strike";
      frog.stateTimer = 0;
      frog.stateDur = FROG_TONGUE_STRIKE_TICKS;
      frog.tongueMaxLength = Math.min(FROG_TONGUE_RANGE + 18, Math.max(75, dist + 14));
      frog.tongueTargetY = Math.max(GROUND_Y - 120, Math.min(GROUND_Y - 38, target.y - 68));
      frog.tongueLength = 0;
      frog.hasHit = false;
      emitSfx(state, "whiff");
    }
    return;
  }

  if (frog.state === "tongue_strike") {
    const t = frog.stateTimer;
    if (t <= 9) {
      frog.tongueLength = frog.tongueMaxLength * (t / 9);
    } else if (t <= 13) {
      frog.tongueLength = frog.tongueMaxLength;
    } else {
      const retract = Math.max(0, 1 - (t - 13) / (frog.stateDur - 13));
      frog.tongueLength = frog.tongueMaxLength * retract;
    }

    if (!frog.hasHit && t >= 5 && t <= 14) {
      const tipX = frog.x + frog.facing * (28 + frog.tongueLength);
      const tipY = frog.tongueTargetY;
      const inX = Math.abs(tipX - target.x) < target.w / 2 + 22;
      const inY = tipY <= target.y && tipY >= target.y - target.h;
      if (inX && inY && target.state !== "ko") {
        frog.hasHit = true;
        spawnHitBurst(state, tipX, tipY, "light", frog.facing);
        spawnParticles(state, rng, tipX, tipY, "#f472b6", 10, 4.5);
        spawnParticles(state, rng, tipX, tipY, "#facc15", 8, 4);
        applyDamage(
          state,
          owner,
          target,
          FROG_TONGUE_DAMAGE,
          5.5,
          -2.5,
          false,
          false,
          playerInput,
          rng,
          { x: tipX, y: tipY },
        );
        addGoldenFrogMeter(state, FROG_TONGUE_METER_GAIN);
        addFloatingText(state, frog.x, frog.y - 88, "LINGUADA! +SAPO", "#fde047", 13);
      }
    }

    if (frog.stateTimer >= frog.stateDur) {
      frog.tongueLength = 0;
      frog.tongueCooldown = FROG_TONGUE_COOLDOWN_TICKS;
      frog.state = "idle";
      frog.stateTimer = 0;
    }
    return;
  }

  if (frog.state === "croak") {
    if (frog.stateTimer >= frog.stateDur) {
      frog.state = "idle";
      frog.stateTimer = 0;
    }
    return;
  }

  frog.tongueLength = 0;
  frog.facing = target.x >= frog.x ? 1 : -1;

  const distToEnemy = Math.abs(target.x - frog.x);
  if (
    frog.tongueCooldown <= 0 &&
    target.state !== "ko" &&
    distToEnemy <= FROG_TONGUE_RANGE &&
    target.y >= GROUND_Y - 125
  ) {
    frog.state = "tongue_windup";
    frog.stateTimer = 0;
    frog.stateDur = FROG_TONGUE_WINDUP_TICKS;
    emitSfx(state, "squawk");
    return;
  }

  const preferredX = Math.max(
    56,
    Math.min(STAGE_WIDTH - 56, owner.x - owner.facing * FROG_FOLLOW_OFFSET_X),
  );
  if (Math.abs(preferredX - frog.x) > FROG_LEASH_DEADZONE) {
    frog.state = "hop_windup";
    frog.stateTimer = 0;
    frog.stateDur = 8;
  }
}

import {
  ARENA_WIDTH,
  BLOCK_HITSTOP_TICKS,
  BLOCK_KNOCKBACK_RATIO,
  BLOCK_STUN_TICKS,
  EX_METER_COST,
  GROUND_Y,
  MAX_METER,
  PLAYER_TAUNT_COOLDOWN_TICKS,
  STAGE_WIDTH,
  WO_HP_THRESHOLD,
} from "./constants";
import { emitChat, emitSfx, emitVoice } from "./events";
import { getFighterMeleeSpec, SIZE_CLASS_SPECS } from "./frame-data";
import { addGoldenFrogMeter } from "./golden-frog";
import { triggerBurnoutWO } from "./match";
import { getFighterProfile, PEDRO_EVIL_TAUNTS } from "./roster";
import {
  addFloatingText,
  addSpeech,
  getFighterBySide,
  pickRandom,
  spawnAfterimage,
  spawnHitBurst,
  spawnParticles,
} from "./state";
import type {
  DirectionalInput,
  Fighter,
  FighterId,
  FighterStateName,
  GameState,
  Rng,
} from "./types";

const ACTABLE_STATES: readonly FighterStateName[] = ["idle", "walk", "crouch", "jump"];
const GUARDABLE_STATES: readonly FighterStateName[] = [
  "idle",
  "walk",
  "crouch",
  "block",
  "crouch_block",
];

const COMBO_LABELS = [
  "",
  "",
  "2 HITS!",
  "3 HITS! REFUTADO!",
  "4 HITS! HUMILHADO!",
  "COMBO MONSTRO!",
] as const;

const GRANDE_LIDER_FLEX_LINES = [
  "OLHA O SHAPE DO GRANDE LÍDER!",
  "TREINO E TEORIA, CAMARADA!",
] as const;

const GRAB_RANGE_PX = 104;
const AIR_GRAB_RANGE_X = 116;
const AIR_GRAB_RANGE_Y = 96;
const GRAB_TECH_WINDOW_TICKS = 9;
const CLINCH_DURATION_TICKS = 36;
const BURST_PUSH_RANGE_PX = 225;
const MAX_JUGGLE_HITS = 3;

const AIR_THROW_FIGHTERS: ReadonlySet<FighterId> = new Set([
  "pedro",
  "pedro_evil",
  "f50",
  "tijolo",
  "nando_duo",
]);

const CLINCH_FIGHTERS: ReadonlySet<FighterId> = new Set([
  "stalin_vargas",
  "grande_lider",
  "pavanaton",
]);

export function canAirThrow(fighterId: FighterId): boolean {
  return AIR_THROW_FIGHTERS.has(fighterId);
}

export function isClinchFighter(fighterId: FighterId): boolean {
  return CLINCH_FIGHTERS.has(fighterId);
}

export function canAct(state: Readonly<GameState>, fighter: Readonly<Fighter>): boolean {
  return (
    state.phase === "fight" &&
    state.superCutin === null &&
    state.hitstop <= 0 &&
    ACTABLE_STATES.includes(fighter.state)
  );
}

export function isHoldingBack(
  fighter: Readonly<Fighter>,
  input: Readonly<DirectionalInput>,
): boolean {
  if (!fighter.isPlayer) {
    return (
      fighter.state === "crouch" || (fighter.state === "walk" && fighter.vx * fighter.facing < -0.5)
    );
  }
  return (fighter.facing === 1 && input.left) || (fighter.facing === -1 && input.right);
}

export function isHoldingForward(
  fighter: Readonly<Fighter>,
  input: Readonly<DirectionalInput>,
): boolean {
  if (!fighter.isPlayer) {
    return fighter.vx * fighter.facing > 0.5;
  }
  return (fighter.facing === 1 && input.right) || (fighter.facing === -1 && input.left);
}

function resolveHeavyArmor(fighter: Readonly<Fighter>, state: FighterStateName): number {
  const id = fighter.fighterId;
  if (id === "stalin_vargas") {
    if (state === "overhead" || state === "kick_3") return 1;
    if (state === "special_forward" || state === "special_down") return 2;
  } else if (id === "grande_lider") {
    if (state === "overhead" || state === "special_forward" || state === "special_down") return 1;
  } else if (id === "pavanaton") {
    if (state === "overhead" || state === "kick_3" || state === "special_forward") return 1;
  }
  return 0;
}

function enterMeleeState(fighter: Fighter, attackState: FighterStateName, chainStep: number): void {
  fighter.state = attackState;
  fighter.stateTimer = 0;
  fighter.stateDur = getFighterMeleeSpec(fighter, attackState)?.duration ?? 18;
  fighter.hasHit = false;
  fighter.chainCount = chainStep;
  fighter.armorHits = resolveHeavyArmor(fighter, attackState);
}

export function triggerGrabAction(
  state: GameState,
  fighter: Fighter,
  input?: Readonly<DirectionalInput>,
): void {
  const airborne = fighter.y < GROUND_Y - 14;
  if (airborne && !canAirThrow(fighter.fighterId)) return;

  fighter.state = "grab_attempt";
  fighter.stateTimer = 0;
  fighter.stateDur = airborne ? 14 : 18;
  fighter.hasHit = false;
  fighter.chainCount = 0;
  fighter.armorHits = 0;
  if (airborne) {
    fighter.throwKind = "air";
  } else if (input && isHoldingBack(fighter, input)) {
    fighter.throwKind = "back";
    fighter.vx = fighter.facing * 2.4;
  } else {
    fighter.throwKind = isClinchFighter(fighter.fighterId) ? "clinch" : "forward";
    fighter.vx = fighter.facing * 3.4;
  }
  emitSfx(state, "whiff");
}

export function startClinchHold(
  state: GameState,
  attacker: Fighter,
  defender: Fighter,
  rng: Rng,
  techable: boolean,
): void {
  attacker.hasHit = true;
  attacker.facing = defender.x >= attacker.x ? 1 : -1;
  defender.facing = -attacker.facing as 1 | -1;
  attacker.throwKind = "clinch";
  attacker.state = "clinch_hold";
  attacker.stateTimer = 0;
  attacker.stateDur = CLINCH_DURATION_TICKS;
  attacker.vx = 0;
  attacker.vy = 0;

  defender.state = "grabbed";
  defender.stateTimer = 0;
  defender.stateDur = CLINCH_DURATION_TICKS;
  defender.grabTechTimer = techable ? GRAB_TECH_WINDOW_TICKS : 0;
  defender.vx = 0;
  defender.vy = 0;
  defender.y = GROUND_Y;
  defender.x = Math.max(58, Math.min(STAGE_WIDTH - 58, attacker.x + attacker.facing * 46));
  defender.renderAngle = 0;
  defender.tauntMeterPending = 0;
  defender.tauntFuryPending = 0;

  emitSfx(state, "block");
  spawnParticles(state, rng, (attacker.x + defender.x) * 0.5, GROUND_Y - 110, "#f97316", 14, 5.2);
  addFloatingText(
    state,
    attacker.x,
    attacker.y - 196,
    attacker.isPlayer ? "CLINCH! J:PORRADA K:ALTO L:SLAM" : "CLINCH PESADO!!",
    "#f97316",
    16,
  );
}

export function tryResolveGrabAttempt(
  state: GameState,
  attacker: Fighter,
  defender: Fighter,
  rng: Rng,
): void {
  if (attacker.hasHit || attacker.state !== "grab_attempt") return;
  if (attacker.stateTimer < 4 || attacker.stateTimer > 8) return;
  if (defender.invuln > 0 || defender.state === "ko" || defender.state === "wakeup") return;

  if (attacker.throwKind === "air") {
    if (defender.y >= GROUND_Y - 14) return;
    if (
      Math.abs(defender.x - attacker.x) > AIR_GRAB_RANGE_X ||
      Math.abs(defender.y - attacker.y) > AIR_GRAB_RANGE_Y
    ) {
      return;
    }
    attacker.hasHit = true;
    attacker.facing = defender.x >= attacker.x ? 1 : -1;
    defender.facing = -attacker.facing as 1 | -1;
    attacker.state = "grab_throw";
    attacker.stateTimer = 0;
    attacker.stateDur = 18;
    attacker.vx = 0;
    attacker.vy = Math.min(attacker.vy, -1.5);

    defender.state = "grabbed";
    defender.stateTimer = 0;
    defender.stateDur = 18;
    defender.grabTechTimer = 0;
    defender.vx = 0;
    defender.vy = 0;
    defender.x = Math.max(58, Math.min(STAGE_WIDTH - 58, attacker.x + attacker.facing * 42));
    defender.y = attacker.y - 14;
    defender.tauntMeterPending = 0;
    defender.tauntFuryPending = 0;

    emitSfx(state, "block");
    spawnParticles(
      state,
      rng,
      (attacker.x + defender.x) * 0.5,
      defender.y - 84,
      "#38bdf8",
      14,
      5.5,
    );
    return;
  }

  if (defender.y < GROUND_Y - 14) return;

  const dist = Math.abs(defender.x - attacker.x);
  if (dist > GRAB_RANGE_PX + Math.round((attacker.w + defender.w) * 0.12)) return;

  if (attacker.throwKind === "clinch") {
    startClinchHold(state, attacker, defender, rng, true);
    return;
  }

  attacker.hasHit = true;
  attacker.facing = defender.x >= attacker.x ? 1 : -1;
  defender.facing = -attacker.facing as 1 | -1;
  attacker.state = "grab_throw";
  attacker.stateTimer = 0;
  attacker.stateDur = 22;
  attacker.vx = 0;

  defender.state = "grabbed";
  defender.stateTimer = 0;
  defender.stateDur = 22;
  defender.grabTechTimer = GRAB_TECH_WINDOW_TICKS;
  defender.vx = 0;
  defender.vy = 0;
  defender.y = GROUND_Y;
  defender.x = Math.max(58, Math.min(STAGE_WIDTH - 58, attacker.x + attacker.facing * 56));
  defender.renderAngle = 0;
  defender.tauntMeterPending = 0;
  defender.tauntFuryPending = 0;

  emitSfx(state, "block");
  spawnParticles(state, rng, (attacker.x + defender.x) * 0.5, GROUND_Y - 110, "#f97316", 10, 4.5);
}

export function updateGrabAnimation(attacker: Fighter, defender: Fighter): void {
  if (defender.state !== "grabbed") return;

  if (attacker.state === "clinch_hold") {
    const jitter = Math.sin(attacker.stateTimer * 0.7) * 3;
    defender.x = Math.max(
      58,
      Math.min(STAGE_WIDTH - 58, attacker.x + attacker.facing * (44 + jitter)),
    );
    defender.y = GROUND_Y - 8;
    defender.vx = 0;
    defender.vy = 0;
    defender.renderAngle = -attacker.facing * 0.12;
    return;
  }

  if (attacker.state !== "grab_throw") return;

  if (attacker.throwKind === "air") {
    const t = Math.min(1, attacker.stateTimer / 10);
    const angle = t * Math.PI * 1.15;
    const radius = 52;
    defender.x = Math.max(
      58,
      Math.min(STAGE_WIDTH - 58, attacker.x + attacker.facing * Math.cos(angle) * radius),
    );
    defender.y = Math.min(GROUND_Y, attacker.y - 30 + Math.sin(angle) * 46);
    defender.vx = 0;
    defender.vy = 0;
    defender.renderAngle = attacker.facing * t * Math.PI * 0.9;
    return;
  }

  const t = Math.min(1, attacker.stateTimer / 11);
  if (attacker.throwKind === "back") {
    const arc = t * Math.PI;
    const offsetX = Math.cos(arc) * 64;
    const liftY = Math.sin(arc) * 116;
    defender.x = Math.max(58, Math.min(STAGE_WIDTH - 58, attacker.x + attacker.facing * offsetX));
    defender.y = GROUND_Y - liftY;
    defender.vx = 0;
    defender.vy = 0;
    defender.renderAngle = -attacker.facing * arc;
    return;
  }

  if (t < 0.45) {
    const p = t / 0.45;
    defender.x = Math.max(
      58,
      Math.min(STAGE_WIDTH - 58, attacker.x + attacker.facing * (58 - p * 28)),
    );
    defender.y = GROUND_Y - p * 54;
    defender.renderAngle = -attacker.facing * p * 0.48;
  } else {
    const p = (t - 0.45) / 0.55;
    defender.x = Math.max(
      58,
      Math.min(STAGE_WIDTH - 58, attacker.x + attacker.facing * (30 + p * 58)),
    );
    defender.y = GROUND_Y - (54 - p * 28);
    defender.renderAngle = attacker.facing * (-0.48 + p * 1.32);
  }
  defender.vx = 0;
  defender.vy = 0;
}

export function resolveClinchFollowup(
  state: GameState,
  attacker: Fighter,
  defender: Fighter,
  followup: "punch" | "kick" | "special",
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (attacker.state !== "clinch_hold" || defender.state !== "grabbed") return;
  defender.state = "idle";
  defender.grabTechTimer = 0;
  defender.renderAngle = 0;
  attacker.grabTechTimer = 0;

  if (followup === "punch") {
    attacker.state = "overhead";
    attacker.stateTimer = 0;
    attacker.stateDur = 18;
    attacker.hasHit = true;
    addFloatingText(state, defender.x, defender.y - 208, "CLINCH PORRADÃO!!", "#f97316", 19);
    applyDamage(
      state,
      attacker,
      defender,
      18,
      14.5,
      -7.8,
      true,
      false,
      playerInput,
      rng,
      undefined,
      {
        unblockable: true,
        wallBounce: true,
        hardKnockdown: true,
      },
    );
    return;
  }

  if (followup === "kick") {
    attacker.state = "punch_3";
    attacker.stateTimer = 0;
    attacker.stateDur = 18;
    attacker.hasHit = true;
    addFloatingText(state, defender.x, defender.y - 208, "CLINCH LAUNCHER!!", "#38bdf8", 19);
    applyDamage(
      state,
      attacker,
      defender,
      13,
      4.2,
      -13.8,
      true,
      false,
      playerInput,
      rng,
      undefined,
      {
        unblockable: true,
        launches: true,
      },
    );
    return;
  }

  attacker.state = "grab_throw";
  attacker.stateTimer = 11;
  attacker.stateDur = 22;
  attacker.hasHit = true;
  defender.y = GROUND_Y - 72;
  addFloatingText(state, defender.x, defender.y - 180, "CLINCH SLAM!!", "#facc15", 19);
  applyDamage(state, attacker, defender, 17, 6.2, 13.5, true, false, playerInput, rng, undefined, {
    unblockable: true,
    groundBounce: true,
  });
}

export function executeGrabTech(state: GameState, a: Fighter, b: Fighter, rng: Rng): void {
  const midX = (a.x + b.x) * 0.5;
  const dir = a.x <= b.x ? -1 : 1;
  for (const [fighter, pushDir] of [
    [a, dir],
    [b, -dir],
  ] as const) {
    fighter.state = "idle";
    fighter.stateTimer = 0;
    fighter.stateDur = 0;
    fighter.grabTechTimer = 0;
    fighter.renderAngle = 0;
    fighter.vx = pushDir * 8.4;
    fighter.invuln = Math.max(fighter.invuln, 10);
  }
  state.hitstop = 6;
  state.shake = 6;
  emitSfx(state, "block");
  spawnHitBurst(state, midX, GROUND_Y - 108, "block", 1);
  spawnParticles(state, rng, midX, GROUND_Y - 108, "#38bdf8", 18, 6.5);
  addFloatingText(state, midX, GROUND_Y - 178, "GRAB TECH!!", "#38bdf8", 18);
}

export function finishGrabThrow(
  state: GameState,
  attacker: Fighter,
  defender: Fighter,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (defender.state !== "grabbed") return;
  defender.state = "idle";
  defender.grabTechTimer = 0;
  defender.renderAngle = 0;

  if (attacker.throwKind === "air") {
    addFloatingText(state, defender.x, defender.y - 160, "AIR THROW!!", "#38bdf8", 19);
    applyDamage(
      state,
      attacker,
      defender,
      14,
      5.4,
      15.0,
      true,
      false,
      playerInput,
      rng,
      undefined,
      {
        unblockable: true,
        groundBounce: true,
      },
    );
    return;
  }

  if (attacker.throwKind === "back") {
    attacker.facing = -attacker.facing as 1 | -1;
    defender.facing = -attacker.facing as 1 | -1;
    defender.x = Math.max(58, Math.min(STAGE_WIDTH - 58, attacker.x + attacker.facing * 72));
    defender.y = GROUND_Y - 28;
    addFloatingText(state, defender.x, defender.y - 188, "BACK THROW!!", "#f97316", 18);
    applyDamage(
      state,
      attacker,
      defender,
      13,
      11.4,
      -8.4,
      true,
      false,
      playerInput,
      rng,
      undefined,
      {
        unblockable: true,
        hardKnockdown: true,
      },
    );
    return;
  }

  const isPescador = attacker.fighterId === "pescador_mmt";
  const isGrappler = attacker.archetype === "grappler";
  const dmg = isGrappler ? 17 : 13;
  const knockX = isPescador ? 14.5 : isGrappler ? 12.8 : 11.6;
  const knockY = isGrappler ? -9.5 : -8.2;
  if (isPescador) {
    addSpeech(
      state,
      attacker.side,
      "SENTA AÍ, VAMOS CONVERSAR COMO ADULTOS!!",
      "#e0f2fe",
      "#0369a1",
      90,
    );
  }
  applyDamage(
    state,
    attacker,
    defender,
    dmg,
    knockX,
    knockY,
    true,
    false,
    playerInput,
    rng,
    undefined,
    {
      unblockable: true,
      hardKnockdown: true,
    },
  );
}

export function triggerComboBreaker(
  state: GameState,
  fighter: Fighter,
  other: Fighter,
  rng: Rng,
): boolean {
  if (fighter.state !== "hurt" && fighter.state !== "juggle") return false;
  if (fighter.meter < EX_METER_COST) return false;

  fighter.meter = Math.max(0, fighter.meter - EX_METER_COST);
  fighter.state = fighter.y < GROUND_Y - 8 ? "jump" : "idle";
  fighter.stateTimer = 0;
  fighter.stateDur = 0;
  fighter.vx = 0;
  fighter.vy = fighter.y < GROUND_Y - 8 ? -4.5 : 0;
  fighter.invuln = Math.max(fighter.invuln, 18);
  fighter.exFlash = 22;
  fighter.juggleCount = 0;
  fighter.hardKnockdownPending = false;
  fighter.groundBouncePending = false;
  fighter.renderAngle = 0;

  const dist = Math.abs(other.x - fighter.x);
  if (dist <= BURST_PUSH_RANGE_PX && other.state !== "ko") {
    const pushDir = other.x >= fighter.x ? 1 : -1;
    other.vx = pushDir * 13.5;
    other.vy = -6.5;
    other.state = "hurt";
    other.stateTimer = 0;
    other.stateDur = 14;
    other.comboCount = 0;
    other.comboTimer = 0;
  }

  state.hitstop = 8;
  state.shake = 16;
  state.superFlash = Math.max(state.superFlash, 10);
  emitSfx(state, "superFlash");
  spawnHitBurst(state, fighter.x, fighter.y - 104, "heavy", fighter.facing, fighter.side);
  spawnParticles(state, rng, fighter.x, fighter.y - 104, "#38bdf8", 24, 8.5);
  spawnParticles(state, rng, fighter.x, fighter.y - 104, "#fde047", 14, 7.0);
  addFloatingText(state, fighter.x, fighter.y - 196, "COMBO BREAKER!! (-50%)", "#38bdf8", 19);
  return true;
}

export function triggerBasicAction(
  state: GameState,
  fighter: Fighter,
  action: "punch" | "kick" | "taunt",
  input: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  const crouched =
    fighter.state === "crouch" || (fighter.isPlayer && input.down && fighter.y >= GROUND_Y);
  const airborne = fighter.y < GROUND_Y - 4;
  const steppingForward = isHoldingForward(fighter, input);
  const holdingBack = isHoldingBack(fighter, input);
  const dashingForward =
    fighter.state === "dash_forward" || (fighter.dashTimer > 0 && fighter.vx * fighter.facing > 2);
  const sizeLungeMult =
    fighter.sizeClass === "small" ? 1.18 : fighter.sizeClass === "large" ? 0.78 : 1;

  if (action === "punch") {
    let attackState: FighterStateName = "punch";
    let nextChain = 1;

    if (dashingForward && fighter.y >= GROUND_Y - 22) {
      fighter.y = GROUND_Y;
      fighter.vy = 0;
      fighter.dashTimer = 0;
      attackState = "dash_punch";
      nextChain = 1;
    } else if (airborne) {
      attackState = "air_punch";
      nextChain = 1;
    } else if (fighter.hasHit && fighter.state === "punch" && fighter.chainCount < 3) {
      attackState = "punch_2";
      nextChain = fighter.chainCount + 1;
    } else if (
      fighter.hasHit &&
      (fighter.state === "punch_2" || fighter.state === "kick_2") &&
      fighter.chainCount < 3
    ) {
      attackState = "overhead";
      nextChain = fighter.chainCount + 1;
    } else if (fighter.hasHit && fighter.state === "kick" && fighter.chainCount < 3) {
      attackState = "punch_2";
      nextChain = fighter.chainCount + 1;
    } else if (
      !fighter.hasHit &&
      fighter.state === "kick" &&
      !fighter.usedReverseBeat &&
      fighter.stateTimer >= 8
    ) {
      attackState = "punch";
      nextChain = 2;
      fighter.usedReverseBeat = true;
    } else if (crouched) {
      attackState = "crouch_punch";
      nextChain = 1;
    } else if (holdingBack && !fighter.hasHit) {
      attackState = "overhead";
      nextChain = 1;
    }

    enterMeleeState(fighter, attackState, nextChain);
    if (attackState === "dash_punch") {
      fighter.vx = fighter.facing * 9.6 * sizeLungeMult;
      spawnAfterimage(state, fighter);
      spawnParticles(state, rng, fighter.x - fighter.facing * 20, GROUND_Y - 4, "#facc15", 10, 4.5);
    } else if (
      !airborne &&
      (steppingForward || attackState === "punch_2" || attackState === "overhead")
    ) {
      const lunge = attackState === "overhead" ? 4.8 : attackState === "punch_2" ? 4.2 : 3.2;
      fighter.vx = fighter.facing * lunge * sizeLungeMult;
      spawnParticles(state, rng, fighter.x - fighter.facing * 14, GROUND_Y - 4, "#cbd5e1", 5, 3);
    }
    if (attackState === "overhead" && fighter.fighterId === "pescador_mmt") {
      addSpeech(state, fighter.side, "PEGOU UM PELEGÃO!!", "#e0f2fe", "#0369a1", 75);
    }
    emitSfx(state, "whiff");
    return;
  }

  if (action === "kick") {
    let attackState: FighterStateName = "kick";
    let nextChain = 1;

    if (dashingForward && fighter.y >= GROUND_Y - 22) {
      fighter.y = GROUND_Y;
      fighter.vy = 0;
      fighter.dashTimer = 0;
      attackState = "dash_kick";
      nextChain = 1;
    } else if (airborne) {
      attackState = "jump_kick";
      nextChain = 1;
    } else if (fighter.hasHit && fighter.state === "punch_2" && fighter.chainCount < 3) {
      attackState = "punch_3";
      nextChain = fighter.chainCount + 1;
    } else if (fighter.hasHit && fighter.state === "kick_2" && fighter.chainCount < 3) {
      attackState = "kick_3";
      nextChain = fighter.chainCount + 1;
    } else if (fighter.hasHit && fighter.state === "kick" && fighter.chainCount < 3) {
      attackState = "kick_2";
      nextChain = fighter.chainCount + 1;
    } else if (fighter.hasHit && fighter.state === "crouch_punch" && fighter.chainCount < 3) {
      attackState = "crouch_kick";
      nextChain = fighter.chainCount + 1;
    } else if (fighter.hasHit && fighter.state === "punch" && fighter.chainCount < 3) {
      attackState = "kick";
      nextChain = fighter.chainCount + 1;
    } else if (crouched) {
      attackState = "crouch_kick";
      nextChain = 1;
    } else if (steppingForward && !fighter.hasHit) {
      attackState = "kick_2";
      nextChain = 1;
    }

    enterMeleeState(fighter, attackState, nextChain);

    if (attackState === "dash_kick") {
      fighter.vx = fighter.facing * 10.4 * sizeLungeMult;
      spawnParticles(state, rng, fighter.x - fighter.facing * 20, GROUND_Y - 4, "#facc15", 12, 5);
    } else if (attackState === "punch_3") {
      fighter.vx = fighter.facing * 4.5 * sizeLungeMult;
      fighter.vy = -6.2;
    } else if (attackState === "jump_kick") {
      fighter.vx = fighter.facing * (fighter.sizeClass === "small" ? 7.2 : 6.2);
    } else if (attackState === "crouch_kick") {
      if (steppingForward || nextChain > 1) {
        fighter.vx = fighter.facing * 5.6 * sizeLungeMult;
        spawnParticles(
          state,
          rng,
          fighter.x - fighter.facing * 18,
          GROUND_Y - 4,
          "#e2e8f0",
          7,
          3.6,
        );
      }
    } else {
      const lunge =
        attackState === "kick_3" ? 6.0 : attackState === "kick_2" ? 5.2 : steppingForward ? 4.8 : 0;
      if (lunge > 0) {
        fighter.vx = fighter.facing * lunge * sizeLungeMult;
        spawnParticles(
          state,
          rng,
          fighter.x - fighter.facing * 16,
          GROUND_Y - 4,
          "#cbd5e1",
          6,
          3.4,
        );
      }
    }
    spawnAfterimage(state, fighter);
    emitSfx(state, "whiff");
    return;
  }

  if (fighter.tauntCooldown > 0) {
    if (fighter.isPlayer) {
      addFloatingText(state, fighter.x, fighter.y - 166, "AGUARDE PRA PROVOCAR!", "#94a3b8", 13);
    }
    return;
  }

  const fighterId = fighter.fighterId;
  const profile = getFighterProfile(fighterId);
  fighter.state = "taunt";
  fighter.stateTimer = 0;
  fighter.stateDur = fighterId === "grande_lider" || fighterId === "stalin_vargas" ? 54 : 36;
  fighter.tauntCooldown = fighter.isPlayer
    ? PLAYER_TAUNT_COOLDOWN_TICKS
    : fighterId === "grande_lider"
      ? 360
      : fighterId === "stalin_vargas"
        ? 480
        : 280;
  fighter.tauntMeterPending = 0;
  fighter.tauntFuryPending = 0;
  fighter.armorHits = 0;

  if (fighterId === "pedro_evil") {
    fighter.tauntMeterPending = 15;
    const taunt = pickRandom(PEDRO_EVIL_TAUNTS, rng);
    emitVoice(state, taunt.voice);
    addSpeech(state, fighter.side, taunt.text, "#111", "#facc15", 115);
    addGoldenFrogMeter(state, 15);
    if (
      state.goldenFrog &&
      state.goldenFrog.owner === fighter.side &&
      state.goldenFrog.state === "idle"
    ) {
      state.goldenFrog.state = "croak";
      state.goldenFrog.stateTimer = 0;
      state.goldenFrog.stateDur = 36;
    }
    return;
  }

  if (fighterId === "pedro") {
    fighter.tauntMeterPending = 15;
    emitVoice(state, "pedro_taunt");
    addSpeech(state, fighter.side, "SUA MÃE AQUELA VAGABUNDA DO CARALHO!", "#111", "#fde047", 105);
    return;
  }

  if (fighterId === "grande_lider") {
    fighter.tauntMeterPending = 28;
    emitSfx(state, "flex");
    emitVoice(state, "taunt_camisa");
    spawnParticles(state, rng, fighter.x, fighter.y - 110, "#facc15", 14, 5.5);
    addSpeech(
      state,
      fighter.side,
      pickRandom(GRANDE_LIDER_FLEX_LINES, rng),
      "#111",
      "#facc15",
      105,
    );
    addFloatingText(state, fighter.x, fighter.y - 178, "CARREGANDO SHAPE...", "#facc15", 15);
    emitChat(state, "💪 O GRANDE LÍDER TIROU A CAMISA PRA CARREGAR A BARRA! INTERROMPA!", {
      name: "viewer_das_3h",
      color: "#34d399",
    });
    return;
  }

  if (fighterId === "stalin_vargas") {
    fighter.tauntMeterPending = 24;
    fighter.tauntFuryPending = 240;
    emitSfx(state, "flex");
    spawnParticles(state, rng, fighter.x, fighter.y - 120, "#ef4444", 16, 5.5);
    addSpeech(
      state,
      fighter.side,
      "NÃO EXISTE CONTRADIÇÃO QUANDO EXISTE UM PROJETO DE NAÇÃO!!",
      "#facc15",
      "#7f1d1d",
      115,
    );
    addFloatingText(state, fighter.x, fighter.y - 190, "CARREGANDO FÚRIA...", "#ef4444", 15);
    emitChat(state, "🔥 STALIN-VARGAS ESTÁ CARREGANDO FÚRIA NACIONAL-POPULAR! BATA NELE!", {
      name: "projeto_nacional_v47",
      color: "#ef4444",
    });
    return;
  }

  fighter.tauntMeterPending = 14;
  addSpeech(state, fighter.side, pickRandom(profile.taunts, rng), "#fff", profile.color);
}

export function completeFighterTaunt(state: GameState, fighter: Fighter, rng: Rng): void {
  if (fighter.tauntMeterPending <= 0 && fighter.tauntFuryPending <= 0) return;

  const meterGain = fighter.tauntMeterPending;
  const furyGain = fighter.tauntFuryPending;
  fighter.tauntMeterPending = 0;
  fighter.tauntFuryPending = 0;

  if (meterGain > 0) {
    fighter.meter = Math.min(MAX_METER, fighter.meter + meterGain);
    spawnParticles(state, rng, fighter.x, fighter.y - 115, "#facc15", 14, 5.5);
    addFloatingText(state, fighter.x, fighter.y - 178, `+${meterGain}% ULT!`, "#facc15", 16);
  }
  if (furyGain > 0) {
    fighter.furyTimer = Math.max(fighter.furyTimer, furyGain);
    state.superFlash = 14;
    state.shake = 10;
    spawnParticles(state, rng, fighter.x, fighter.y - 120, "#ef4444", 20, 6.5);
    addFloatingText(state, fighter.x, fighter.y - 200, "FÚRIA +35% DANO!", "#ef4444", 17);
  }
}

export interface ImpactPoint {
  readonly x: number;
  readonly y: number;
}

export interface DamageOptions {
  readonly fromSuper?: boolean;
  readonly isOverhead?: boolean;
  readonly unblockable?: boolean;
  readonly launches?: boolean;
  readonly hardKnockdown?: boolean;
  readonly wallBounce?: boolean;
  readonly groundBounce?: boolean;
  readonly fromProjectile?: boolean;
}

function triggerCounterResponse(
  state: GameState,
  defender: Fighter,
  attacker: Fighter,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
  fromProjectile: boolean,
): void {
  defender.counterWindow = 0;
  defender.counterTriggered = true;
  defender.invuln = Math.max(defender.invuln, 16);
  defender.meter = Math.min(MAX_METER, defender.meter + 12);
  state.hitstop = 8;
  state.shake = 10;
  emitSfx(state, "thunder");

  const parryX = defender.x + defender.facing * 32;
  const parryY = defender.y - 114;
  spawnHitBurst(state, parryX, parryY, "block", attacker.facing);
  spawnParticles(state, rng, parryX, parryY, "#38bdf8", 18, 7);
  spawnParticles(state, rng, parryX, parryY, "#facc15", 12, 6);

  const fighterId = defender.fighterId;
  const dist = Math.abs(attacker.x - defender.x);

  if (fighterId === "brasao_armas") {
    defender.meter = Math.min(MAX_METER, defender.meter + 15);
    addSpeech(state, defender.side, "NÃO EXISTIU!! FONTE: CONFIA!!", "#fef9c3", "#991b1b", 90);
    addFloatingText(state, defender.x, defender.y - 186, "PARRY TEMPLÁRIO!! +15%", "#facc15", 19);
    if (!fromProjectile && dist < 195) {
      defender.state = "counter_punish";
      defender.stateTimer = 0;
      defender.stateDur = 20;
      defender.hasHit = true;
      applyDamage(
        state,
        defender,
        attacker,
        15,
        12.5,
        -8.5,
        true,
        false,
        playerInput,
        rng,
        undefined,
        { unblockable: true, wallBounce: true },
      );
    }
    return;
  }

  if (fighterId === "crepe") {
    defender.meter = Math.min(MAX_METER, defender.meter + 15);
    addSpeech(
      state,
      defender.side,
      "AUTOCRÍTICA PREVENTIVA!! TOMA PERGAMINHO!!",
      "#fef3c7",
      "#92400e",
      90,
    );
    addFloatingText(
      state,
      defender.x,
      defender.y - 186,
      "COUNTER PREVENTIVO!! +15%",
      "#f59e0b",
      19,
    );
    if (!fromProjectile && dist < 195) {
      defender.state = "counter_punish";
      defender.stateTimer = 0;
      defender.stateDur = 20;
      defender.hasHit = true;
      applyDamage(
        state,
        defender,
        attacker,
        14,
        9.2,
        -11.8,
        true,
        false,
        playerInput,
        rng,
        undefined,
        { unblockable: true, launches: true },
      );
    }
    return;
  }

  if (fighterId === "deputado_reels") {
    defender.meter = Math.min(MAX_METER, defender.meter + 18);
    addSpeech(
      state,
      defender.side,
      "VIRALIZOU!! 10 MILHÕES DE VIEWS NO REELS!!",
      "#fff",
      "#be185d",
      95,
    );
    addFloatingText(state, defender.x, defender.y - 186, "REELS VIRALIZOU!! +18%", "#f472b6", 19);
    state.projectiles.push({
      owner: defender.side,
      x: defender.x + defender.facing * 52,
      y: defender.y - 96,
      vx: defender.facing * 12.6,
      vy: 0,
      w: 56,
      h: 44,
      dmg: 12,
      text: "CENSURA!!",
      kind: "poop",
      life: 86,
    });
    return;
  }

  if (fighterId === "pescador_mmt") {
    const heal = Math.min(6, defender.maxHp - defender.hp);
    if (heal > 0) defender.hp += heal;
    attacker.vx = (defender.x < attacker.x ? 1 : -1) * 11.5;
    addSpeech(
      state,
      defender.side,
      "CALMA! NÃO TÔ PASSANDO PANO, TÔ CONTEXTUALIZANDO!!",
      "#e0f2fe",
      "#0284c7",
      95,
    );
    addFloatingText(state, defender.x, defender.y - 186, "PASSANDO PANO!! +HP", "#38bdf8", 18);
    return;
  }

  if (fighterId === "grande_lider") {
    addSpeech(state, defender.side, "TREINO E TEORIA!! FALTA SUPINO!!", "#fef08a", "#991b1b", 90);
    addFloatingText(state, defender.x, defender.y - 186, "COUNTER DO LÍDER!!", "#facc15", 19);
    if (!fromProjectile && dist < 185) {
      defender.state = "counter_punish";
      defender.stateTimer = 0;
      defender.stateDur = 22;
      defender.hasHit = true;
      applyDamage(
        state,
        defender,
        attacker,
        15,
        9.5,
        -12.5,
        true,
        false,
        playerInput,
        rng,
        undefined,
        {
          unblockable: true,
          launches: true,
        },
      );
    }
    return;
  }

  if (fighterId === "stalin_vargas") {
    addSpeech(state, defender.side, "FRENTE PATRIÓTICA INABALÁVEL!!", "#facc15", "#365314", 90);
    addFloatingText(state, defender.x, defender.y - 186, "CONTRA-EXPURGO!!", "#ef4444", 19);
    state.shockwaves.push({
      owner: defender.side,
      x: defender.x,
      y: GROUND_Y,
      r: 20,
      maxR: 210,
      hasHit: false,
      telegraph: 0,
      maxTelegraph: 1,
      color: "#ef4444",
      dmg: 14,
    });
    return;
  }

  if (fighterId === "pavanaton" && fromProjectile) {
    addSpeech(state, defender.side, "ESCUDO DE CAPITAL!!", "#fef9c3", "#a16207", 85);
    addFloatingText(state, defender.x, defender.y - 186, "REFLETIU OURO!!", "#facc15", 18);
    state.projectiles.push({
      owner: defender.side,
      x: defender.x + defender.facing * 52,
      y: defender.y - 96,
      vx: defender.facing * 12.2,
      vy: 0,
      w: 56,
      h: 56,
      dmg: 13,
      text: "CAPITAL!",
      kind: "golden_coin",
      life: 95,
    });
    return;
  }

  const label = defender.isPlayer
    ? defender.playerId === "pedro_evil"
      ? "CLAREZA! CONTRA-ATAQUE!!"
      : "CALMA AÍ! CONTRA-ATAQUE!!"
    : "CONTRA-ATAQUE!!";
  addFloatingText(state, defender.x, defender.y - 186, label, "#38bdf8", 18);
  if (!fromProjectile && dist < 175) {
    defender.state = "punch_3";
    defender.stateTimer = 0;
    defender.stateDur = 20;
    defender.hasHit = true;
    applyDamage(
      state,
      defender,
      attacker,
      13,
      8.5,
      -11.5,
      true,
      false,
      playerInput,
      rng,
      undefined,
      {
        unblockable: true,
        launches: true,
      },
    );
  }
}

export function applyDamage(
  state: GameState,
  attacker: Fighter,
  defender: Fighter,
  dmg: number,
  knockX: number,
  knockY: number,
  isHeavy: boolean,
  isLow: boolean,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
  impactPoint?: ImpactPoint,
  options?: DamageOptions,
): void {
  if (defender.invuln > 0 || defender.state === "ko") return;

  const fromSuper = Boolean(options?.fromSuper);
  const isOverhead = Boolean(options?.isOverhead);
  const unblockable = Boolean(options?.unblockable);
  const launches = Boolean(options?.launches);
  const hardKnockdown = Boolean(options?.hardKnockdown);
  const wallBounce = Boolean(options?.wallBounce);
  const groundBounce = Boolean(options?.groundBounce);
  const fromProjectile = Boolean(options?.fromProjectile);

  const defenderMelee = getFighterMeleeSpec(defender, defender.state);
  if (
    defenderMelee?.antiAirInvuln &&
    defender.stateTimer <= defenderMelee.activeEnd &&
    !fromProjectile &&
    attacker.y < GROUND_Y - 14
  ) {
    addFloatingText(state, defender.x, defender.y - 188, "ANTIAÉREO!!", "#38bdf8", 16);
    return;
  }

  if (
    defender.state === "counter_stance" &&
    defender.counterWindow > 0 &&
    !unblockable &&
    !fromSuper
  ) {
    triggerCounterResponse(state, defender, attacker, playerInput, rng, fromProjectile);
    return;
  }

  if (
    defenderMelee?.projectileArmor &&
    fromProjectile &&
    !fromSuper &&
    !unblockable &&
    defender.stateTimer <= defenderMelee.activeEnd &&
    defender.hp > 1
  ) {
    defender.armorFlash = 10;
    const reduced = Math.max(1, Math.round(dmg * 0.4));
    defender.hp = Math.max(1, defender.hp - reduced);
    state.hitstop = Math.max(state.hitstop, 3);
    emitSfx(state, "block");
    spawnParticles(state, rng, defender.x, defender.y - 104, "#facc15", 10, 5);
    addFloatingText(state, defender.x, defender.y - 186, `ATRAVESSOU! -${reduced}`, "#facc15", 15);
    return;
  }

  if (defender.armorHits > 0 && !unblockable && !fromSuper && !hardKnockdown && defender.hp > 1) {
    defender.armorHits--;
    defender.armorFlash = 12;
    const armorDmg = Math.max(1, Math.round(dmg * 0.45));
    defender.hp = Math.max(1, defender.hp - armorDmg);
    state.hitstop = Math.max(state.hitstop, 4);
    state.shake = Math.max(state.shake, 5);
    emitSfx(state, "block");
    spawnHitBurst(state, defender.x, defender.y - 104, "block", attacker.facing);
    spawnParticles(state, rng, defender.x, defender.y - 104, "#f59e0b", 14, 6);
    addFloatingText(state, defender.x, defender.y - 184, `ARMADURA! -${armorDmg}`, "#f59e0b", 16);
    return;
  }

  const trainingDummyGuard =
    state.gameMode === "training" &&
    !defender.isPlayer &&
    (state.trainingDummyMode === "guard" || state.trainingDummyMode === "crouch_guard");
  const holdingBack = trainingDummyGuard || isHoldingBack(defender, playerInput);
  const crouched =
    defender.state === "crouch" ||
    defender.state === "crouch_block" ||
    (state.gameMode === "training" &&
      !defender.isPlayer &&
      state.trainingDummyMode === "crouch_guard") ||
    (defender.isPlayer && playerInput.down && defender.y >= GROUND_Y);
  const canGuard = GUARDABLE_STATES.includes(defender.state) && defender.y >= GROUND_Y;
  const blocked =
    !unblockable && canGuard && holdingBack && (!isLow || crouched) && (!isOverhead || !crouched);

  const towardAttacker = attacker.x < defender.x ? -1 : 1;
  const frontEdgeOffset = Math.min(defender.w * 0.38, Math.abs(attacker.x - defender.x) * 0.45);
  const defaultHitX = defender.x + towardAttacker * frontEdgeOffset;
  const defaultHitY = isLow
    ? defender.y - Math.round(defender.h * 0.24)
    : defender.y - Math.round(defender.h * 0.56);
  const hitX = impactPoint
    ? Math.max(
        defender.x - defender.w * 0.5,
        Math.min(defender.x + defender.w * 0.5, impactPoint.x),
      )
    : defaultHitX;
  const hitY = impactPoint
    ? Math.max(defender.y - defender.h, Math.min(defender.y - 16, impactPoint.y))
    : defaultHitY;

  if (Math.abs(attacker.x - defender.x) < 180) {
    defender.pressureHits++;
    defender.pressureTimer = 64;
  }

  if (blocked) {
    if (state.gameMode === "training") {
      state.trainingIdleTicks = 0;
    }
    const chipRatio = SIZE_CLASS_SPECS[attacker.sizeClass].chipRatio;
    const chip = Math.max(1, Math.round(dmg * chipRatio));
    defender.hp = Math.max(1, defender.hp - chip);
    defender.vx = (attacker.x < defender.x ? 1 : -1) * (knockX * BLOCK_KNOCKBACK_RATIO);
    defender.state = crouched ? "crouch_block" : "block";
    defender.stateTimer = 0;
    defender.stateDur = BLOCK_STUN_TICKS;
    if (!defender.isPlayer) {
      defender.guardHoldTimer =
        state.difficulty === "hard" ? 28 : state.difficulty === "normal" ? 20 : 10;
    }
    if (!(
      state.gameMode === "arcade" &&
      !defender.isPlayer &&
      defender.fighterId === "capitao_burnout"
    )) {
      defender.meter = Math.min(MAX_METER, defender.meter + 6);
    }
    if (!fromSuper) {
      attacker.meter = Math.min(MAX_METER, attacker.meter + 3);
    }
    state.hitstop = Math.max(state.hitstop, BLOCK_HITSTOP_TICKS);
    emitSfx(state, "block");
    const blockX = defender.x + defender.facing * 32;
    const blockY = defender.y - (crouched ? 74 : 112);
    spawnHitBurst(state, blockX, blockY, "block", attacker.facing);
    spawnParticles(state, rng, blockX, blockY, "#38bdf8", 12, 5.5);
    const labelX = Math.max(78, Math.min(STAGE_WIDTH - 78, defender.x));
    const labelY = defender.y - (crouched ? Math.round(defender.h * 0.78) : defender.h + 10);
    addFloatingText(state, labelX, labelY, `DEFENDEU! -${chip}`, "#38bdf8", 16);
    return;
  }

  const interruptedTaunt =
    defender.state === "taunt" && (defender.tauntMeterPending > 0 || defender.tauntFuryPending > 0);
  const interruptedSpecial =
    (defender.state === "special" || defender.state === "special_forward") &&
    defender.stateTimer < 8;
  const isCounterHit = defenderMelee !== null && defender.stateTimer < defenderMelee.activeStart;
  defender.tauntMeterPending = 0;
  defender.tauntFuryPending = 0;
  defender.armorHits = 0;
  defender.counterWindow = 0;
  defender.hookPullTargetX = null;

  if (
    defender.fighterId === "gaiofato" &&
    state.burnoutGag &&
    state.burnoutGag.owner === defender.side &&
    !state.burnoutGag.stabbed
  ) {
    state.burnoutGag = null;
    addFloatingText(state, defender.x, defender.y - 202, "FACADA INTERROMPIDA!", "#34d399", 16);
  }

  if (attacker.comboCount === 0) {
    const isLightStarter =
      !isHeavy &&
      !isOverhead &&
      !fromSuper &&
      (attacker.state === "punch" || attacker.state === "crouch_punch" || unblockable);
    attacker.comboProration = isCounterHit ? 1.1 : isLightStarter ? 0.8 : 1;
  }

  const comboScale =
    attacker.comboCount <= 1
      ? attacker.comboProration
      : Math.max(0.3, attacker.comboProration - (attacker.comboCount - 1) * 0.14);
  const scaledDmg = Math.max(1, Math.round(dmg * comboScale));

  if (state.gameMode === "training") {
    state.trainingIdleTicks = 0;
    defender.hp = Math.max(1, defender.hp - scaledDmg);
  } else {
    defender.hp = Math.max(0, defender.hp - scaledDmg);
  }
  const pushSign = attacker.x < defender.x ? 1 : -1;
  defender.vx = pushSign * knockX;
  if (knockY) defender.vy = knockY;

  const isAirborneHit = defender.y < GROUND_Y - 14 || defender.state === "juggle";
  if (groundBounce && !defender.groundBounceUsed) {
    defender.state = "juggle";
    defender.stateTimer = 0;
    defender.stateDur = 45;
    defender.juggleCount++;
    defender.vy = Math.max(knockY || 12, 11);
    defender.groundBouncePending = true;
    if (defender.y >= GROUND_Y - 4) {
      defender.y = GROUND_Y - 14;
    }
  } else if (launches || isAirborneHit) {
    defender.state = "juggle";
    defender.stateTimer = 0;
    defender.stateDur = 45;
    defender.juggleCount++;
    defender.vy = Math.min(knockY || -9.5, -8.5);
    if (defender.juggleCount > MAX_JUGGLE_HITS) {
      defender.invuln = 28;
    }
  } else {
    defender.state = "hurt";
    defender.stateTimer = 0;
    defender.stateDur = isHeavy ? 18 : 13;
    defender.hardKnockdownPending = hardKnockdown;
  }

  if (wallBounce && (defender.x < 130 || defender.x > STAGE_WIDTH - 130)) {
    defender.vx = -pushSign * 6.4;
    defender.vy = Math.min(defender.vy, -10.5);
    defender.state = "juggle";
    defender.stateTimer = 0;
    defender.stateDur = 40;
    state.shake = Math.max(state.shake, 14);
    addFloatingText(state, defender.x, defender.y - 196, "WALL BOUNCE!!", "#facc15", 17);
  }

  if (!fromSuper) {
    attacker.meter = Math.min(MAX_METER, attacker.meter + (isHeavy ? 12 : 8));
  }
  if (!(
    state.gameMode === "arcade" &&
    !defender.isPlayer &&
    defender.fighterId === "capitao_burnout"
  )) {
    defender.meter = Math.min(MAX_METER, defender.meter + 8);
  }
  attacker.comboCount++;
  attacker.comboTimer = 76;

  state.hitstop = (isHeavy ? 6 : 3) + (isCounterHit ? 4 : 0);
  state.shake = isHeavy ? 13 : 6;
  emitSfx(state, isHeavy ? "hitHeavy" : "hitLight");
  const hitColor = attacker.side === "p1" ? "#facc15" : "#ef4444";
  spawnHitBurst(state, hitX, hitY, isHeavy ? "heavy" : "light", attacker.facing, attacker.side);
  spawnParticles(state, rng, hitX, hitY, hitColor, isHeavy ? 22 : 12, isHeavy ? 8 : 5);
  if (isHeavy) {
    spawnParticles(state, rng, hitX, hitY, "#ffffff", 8, 6.5);
    spawnParticles(state, rng, defender.x, GROUND_Y - 4, "#a8a29e", 6, 4);
  }
  const dmgX = Math.max(48, Math.min(STAGE_WIDTH - 48, hitX));
  addFloatingText(
    state,
    dmgX,
    hitY - 18,
    `-${scaledDmg}`,
    isHeavy ? "#facc15" : "#ffffff",
    isHeavy ? 22 : 17,
  );

  if (unblockable) {
    addFloatingText(state, defender.x, defender.y - 196, "AGARRÃO!!", "#f97316", 18);
  } else if (isOverhead && canGuard && holdingBack && crouched) {
    addFloatingText(state, defender.x, defender.y - 196, "OVERHEAD!!", "#facc15", 17);
  } else if (interruptedTaunt) {
    addFloatingText(state, defender.x, defender.y - 196, "TAUNT INTERROMPIDO!", "#34d399", 16);
  } else if (interruptedSpecial || isCounterHit) {
    addFloatingText(state, defender.x, defender.y - 196, "COUNTER!!", "#34d399", 17);
  }

  if (attacker.comboCount >= 2) {
    const label = COMBO_LABELS[Math.min(attacker.comboCount, COMBO_LABELS.length - 1)] ?? "";
    addFloatingText(state, defender.x, defender.y - 166, label, "#facc15", 19);
  }

  if (
    state.gameMode === "arcade" &&
    !defender.isPlayer &&
    defender.fighterId === "capitao_burnout" &&
    !state.burnoutWOTriggered &&
    defender.hp <= defender.maxHp * WO_HP_THRESHOLD &&
    defender.hp > 0
  ) {
    triggerBurnoutWO(state);
    return;
  }

  if (defender.hp <= 0) {
    defender.state = "ko";
    defender.vx = (attacker.x < defender.x ? 1 : -1) * 10.5;
    defender.vy = -10.5;
    state.hitstop = 14;
    state.shake = 22;
    emitSfx(state, "ko");
    state.announcerText = "K.O.!!";
    state.announcerTimer = 95;
    state.phase = "round_end";
    state.phaseTimer = 110;
    if (attacker.side === "p1") {
      state.p1Wins++;
      state.p1.state = "win";
      state.p1.vx = 0;
      if (attacker.fighterId === "pedro" || attacker.fighterId === "pedro_evil") {
        emitVoice(state, "ko_pedro");
      }
    } else {
      state.p2Wins++;
      state.p2.state = "win";
      state.p2.vx = 0;
    }
  }
}

export function handleScreenCrackQteInput(
  state: GameState,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): boolean {
  const crack = state.screenCrack;
  if (!crack || crack.resolved || crack.qteTimer <= 0 || crack.targetSide !== "p1") return false;

  crack.qteHits++;
  state.shake = 6;
  emitSfx(state, "block");
  if (crack.qteHits >= crack.qteNeeded) {
    crack.resolved = true;
    crack.timer = 20;
    crack.invertedTimer = 0;
    const owner = getFighterBySide(state, crack.owner);
    const target = getFighterBySide(state, crack.targetSide);
    addFloatingText(
      state,
      state.cameraX + ARENA_WIDTH / 2,
      195,
      "RACHA ANULADO! CONTRA-ATAQUE!",
      "#34d399",
      24,
    );
    emitChat(state, "🔥 REAGIU A TEMPO E ANULOU O RACHA DO PARTIDO!!", {
      name: "mod_do_canal",
      color: "#facc15",
    });
    applyDamage(state, target, owner, 12, 8, -5, true, false, playerInput, rng);
  }
  return true;
}

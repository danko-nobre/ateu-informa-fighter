import {
  applyDamage,
  canAct,
  completeFighterTaunt,
  finishGrabThrow,
  resolveClinchFollowup,
  tryResolveGrabAttempt,
  updateGrabAnimation,
} from "./combat";
import {
  ARENA_MARGIN_X,
  ARENA_WIDTH,
  FURY_DAMAGE_MULTIPLIER,
  GRAVITY,
  GROUND_Y,
  MAX_CAMERA_X,
  MAX_FIGHTER_SEPARATION,
  PLAYER_JUMP_VELOCITY,
  PUSH_VERTICAL_THRESHOLD,
  STAGE_WIDTH,
} from "./constants";
import { emitSfx } from "./events";
import {
  boxesOverlap,
  getFighterHurtbox,
  getFighterMeleeSpec,
  getMeleeHitbox,
  SIZE_CLASS_SPECS,
} from "./frame-data";
import { getFighterProfile } from "./roster";
import { addFloatingText, spawnAfterimage, spawnParticles } from "./state";
import type {
  DirectionalInput,
  Fighter,
  FighterId,
  FighterStateName,
  GameState,
  Rng,
} from "./types";

const DOUBLE_JUMP_FIGHTERS: ReadonlySet<FighterId> = new Set(["stalin_kawaii", "f50", "gaiofato"]);
const ROLL_FIGHTERS: ReadonlySet<FighterId> = new Set(["krupskaia", "crepe", "capitao_burnout"]);

export function canDoubleJump(fighterId: FighterId): boolean {
  return DOUBLE_JUMP_FIGHTERS.has(fighterId);
}

export function canRoll(fighterId: FighterId): boolean {
  return ROLL_FIGHTERS.has(fighterId);
}

const TIMED_STATES: readonly FighterStateName[] = [
  "punch",
  "punch_2",
  "punch_3",
  "dash_punch",
  "overhead",
  "crouch_punch",
  "air_punch",
  "kick",
  "kick_2",
  "kick_3",
  "dash_kick",
  "crouch_kick",
  "jump_kick",
  "grab_attempt",
  "grab_throw",
  "clinch_hold",
  "grabbed",
  "roll",
  "counter_stance",
  "counter_punish",
  "unique",
  "unique_alt",
  "special",
  "special_forward",
  "special_down",
  "super",
  "taunt",
  "hurt",
  "wakeup",
  "block",
  "crouch_block",
];

const TURNABLE_STATES: readonly FighterStateName[] = ["idle", "walk", "crouch"];
const VELOCITY_STOP_EPSILON = 0.05;
const DOUBLE_TAP_WINDOW_TICKS = 15;

export function applyFighterGravity(fighter: Fighter): void {
  if (fighter.y >= GROUND_Y && fighter.vy >= 0) {
    fighter.y = GROUND_Y;
    fighter.vy = 0;
    return;
  }
  fighter.y += fighter.vy;
  if (fighter.y < GROUND_Y) {
    fighter.vy += GRAVITY;
  } else {
    fighter.y = GROUND_Y;
    fighter.vy = 0;
    if (
      fighter.state === "jump" ||
      fighter.state === "jump_kick" ||
      fighter.state === "air_punch" ||
      fighter.state === "dash_forward" ||
      fighter.state === "dash_back"
    ) {
      fighter.state = "idle";
    }
  }
}

export function startDash(
  state: GameState,
  fighter: Fighter,
  dir: -1 | 1,
  rng: Rng,
  cooldownOverride?: number,
): void {
  const isForward = dir === fighter.facing;
  if (isForward && canRoll(fighter.fighterId)) {
    fighter.vx = dir * 10.8;
    fighter.vy = 0;
    fighter.dashTimer = 18;
    fighter.dashCooldown = cooldownOverride ?? 30;
    fighter.state = "roll";
    fighter.stateTimer = 0;
    fighter.stateDur = 18;
    fighter.invuln = Math.max(fighter.invuln, 13);
    fighter.renderAngle = 0;
    emitSfx(state, "jump");
    spawnAfterimage(state, fighter);
    spawnParticles(state, rng, fighter.x - dir * 14, GROUND_Y - 6, "#38bdf8", 10, 4.5);
    return;
  }
  const sizeSpeedFactor =
    fighter.sizeClass === "small" ? 1.06 : fighter.sizeClass === "large" ? 0.88 : 1;
  fighter.vx = dir * (isForward ? 11.2 : 10.6) * sizeSpeedFactor;
  fighter.vy = isForward ? -5.0 : -5.4;
  fighter.dashTimer = isForward ? 12 : 14;
  fighter.dashCooldown = cooldownOverride ?? (isForward ? 22 : 24);
  fighter.state = isForward ? "dash_forward" : "dash_back";
  fighter.stateTimer = 0;
  fighter.stateDur = fighter.dashTimer;
  if (!isForward) {
    fighter.invuln = Math.max(fighter.invuln, 9);
  }
  emitSfx(state, "jump");
  spawnAfterimage(state, fighter);
  spawnParticles(state, rng, fighter.x - dir * 16, GROUND_Y - 4, "#e2e8f0", 10, 4.8);
}

export function updateFighter(
  state: GameState,
  fighter: Fighter,
  other: Fighter,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (fighter.invuln > 0) fighter.invuln--;
  if (fighter.furyTimer > 0) fighter.furyTimer--;
  if (fighter.armorFlash > 0) fighter.armorFlash--;
  if (fighter.counterWindow > 0) fighter.counterWindow--;
  if (fighter.grabTechTimer > 0) fighter.grabTechTimer--;
  if (fighter.guardHoldTimer > 0) fighter.guardHoldTimer--;
  if (fighter.pressureTimer > 0) {
    fighter.pressureTimer--;
    if (fighter.pressureTimer === 0) fighter.pressureHits = 0;
  }

  if (fighter.hookPullTargetX !== null) {
    const diff = fighter.hookPullTargetX - fighter.x;
    if (Math.abs(diff) <= 18) {
      fighter.x = fighter.hookPullTargetX;
      fighter.hookPullTargetX = null;
      fighter.vx = 0;
      fighter.state = "hurt";
      fighter.stateTimer = 0;
      fighter.stateDur = 24;
    } else {
      fighter.x += Math.sign(diff) * 16.5;
      fighter.y = GROUND_Y;
      fighter.vy = 0;
      fighter.state = "hurt";
      return;
    }
  }

  if (fighter.frozenTimer > 0) {
    fighter.frozenTimer--;
    fighter.vx *= 0.8;
    applyFighterGravity(fighter);
    return;
  }
  if (fighter.specialCooldown > 0) fighter.specialCooldown--;
  if (fighter.uniqueCooldown > 0) fighter.uniqueCooldown--;
  if (fighter.tauntCooldown > 0) fighter.tauntCooldown--;
  if (fighter.dashCooldown > 0) fighter.dashCooldown--;
  if (fighter.exFlash > 0) fighter.exFlash--;
  if (fighter.landingSquash > 0) fighter.landingSquash--;
  if (fighter.dashTimer > 0) {
    fighter.dashTimer--;
    if (fighter.dashTimer % 3 === 0) {
      spawnAfterimage(state, fighter);
    }
  }
  if (fighter.comboTimer > 0) {
    fighter.comboTimer--;
    if (fighter.comboTimer === 0) {
      fighter.comboCount = 0;
      fighter.comboProration = 1;
      fighter.usedReverseBeat = false;
    }
  }
  fighter.displayHp += (fighter.hp - fighter.displayHp) * 0.14;

  const isCrackTarget =
    state.screenCrack !== null &&
    state.screenCrack.targetSide === fighter.side &&
    state.screenCrack.invertedTimer > 0;

  if (fighter.isPlayer && canAct(state, fighter)) {
    const goLeft = isCrackTarget ? playerInput.right : playerInput.left;
    const goRight = isCrackTarget ? playerInput.left : playerInput.right;
    const walkSpeed = getFighterProfile(fighter.fighterId).speed;
    const jumpMult = SIZE_CLASS_SPECS[fighter.sizeClass].jumpMult;
    const leftEdge = goLeft && !fighter.prevLeft;
    const rightEdge = goRight && !fighter.prevRight;
    const upEdge = playerInput.up && !fighter.prevUp;
    fighter.prevLeft = goLeft;
    fighter.prevRight = goRight;
    fighter.prevUp = playerInput.up;

    const tapDir: -1 | 0 | 1 = leftEdge ? -1 : rightEdge ? 1 : 0;
    if (tapDir !== 0 && fighter.y >= GROUND_Y && !playerInput.down) {
      if (
        fighter.dashCooldown <= 0 &&
        tapDir === fighter.lastTapDir &&
        state.tick - fighter.lastTapTick <= DOUBLE_TAP_WINDOW_TICKS
      ) {
        fighter.lastTapDir = 0;
        startDash(state, fighter, tapDir, rng);
      } else {
        fighter.lastTapDir = tapDir;
        fighter.lastTapTick = state.tick;
      }
    }

    if (fighter.dashTimer > 0) {
      fighter.vx *= 0.94;
    } else if (playerInput.down && fighter.y >= GROUND_Y) {
      fighter.state = "crouch";
      fighter.vx = 0;
    } else if (goLeft) {
      fighter.vx = -walkSpeed;
      if (fighter.y >= GROUND_Y) fighter.state = "walk";
    } else if (goRight) {
      fighter.vx = walkSpeed;
      if (fighter.y >= GROUND_Y) fighter.state = "walk";
    } else if (fighter.y >= GROUND_Y) {
      fighter.vx *= 0.6;
      fighter.state = "idle";
    }

    if (playerInput.up && fighter.y >= GROUND_Y) {
      fighter.vy = PLAYER_JUMP_VELOCITY * jumpMult;
      fighter.state = "jump";
      fighter.dashTimer = 0;
      fighter.landingSquash = 4;
      fighter.airJumpsLeft = canDoubleJump(fighter.fighterId) ? 1 : 0;
      emitSfx(state, "jump");
      spawnParticles(state, rng, fighter.x, GROUND_Y, "#d6d3d1", 7, 3.2);
    } else if (upEdge && fighter.y < GROUND_Y - 12 && fighter.airJumpsLeft > 0) {
      fighter.airJumpsLeft--;
      fighter.vy = PLAYER_JUMP_VELOCITY * jumpMult * 0.88;
      if (goLeft) fighter.vx = -walkSpeed * 1.15;
      else if (goRight) fighter.vx = walkSpeed * 1.15;
      fighter.state = "jump";
      emitSfx(state, "jump");
      spawnAfterimage(state, fighter);
      spawnParticles(state, rng, fighter.x, fighter.y - 10, "#38bdf8", 10, 4.5);
      addFloatingText(state, fighter.x, fighter.y - 156, "PULO DUPLO!", "#38bdf8", 14);
    }
  } else if (fighter.isPlayer) {
    fighter.prevLeft = isCrackTarget ? playerInput.right : playerInput.left;
    fighter.prevRight = isCrackTarget ? playerInput.left : playerInput.right;
    fighter.prevUp = playerInput.up;
  } else if (state.phase === "round_end" && fighter.y >= GROUND_Y && fighter.state !== "ko") {
    fighter.vx *= 0.6;
    if (Math.abs(fighter.vx) < VELOCITY_STOP_EPSILON) fighter.vx = 0;
  } else if (!fighter.isPlayer && fighter.dashTimer > 0) {
    fighter.vx *= 0.94;
  } else if (!fighter.isPlayer && fighter.state === "crouch" && fighter.y >= GROUND_Y) {
    fighter.vx *= 0.65;
    if (Math.abs(fighter.vx) < VELOCITY_STOP_EPSILON) fighter.vx = 0;
  }

  if (fighter.state === "dash_forward" || fighter.state === "dash_back") {
    fighter.stateTimer++;
    fighter.vx *= 0.94;
  }

  if (TIMED_STATES.includes(fighter.state)) {
    fighter.stateTimer++;
    if (
      fighter.y >= GROUND_Y &&
      fighter.state !== "hurt" &&
      fighter.state !== "block" &&
      fighter.state !== "crouch_block" &&
      fighter.state !== "special_forward" &&
      fighter.state !== "unique" &&
      fighter.state !== "roll"
    ) {
      fighter.vx *= 0.84;
    } else if (fighter.state === "roll") {
      fighter.vx *= 0.96;
      fighter.renderAngle =
        fighter.facing * (fighter.stateTimer / Math.max(1, fighter.stateDur)) * Math.PI * 2;
    } else if (fighter.state === "special_forward" || fighter.state === "unique") {
      fighter.vx *= 0.93;
    }

    if (
      (fighter.state === "kick" ||
        fighter.state === "kick_3" ||
        fighter.state === "punch_3" ||
        fighter.state === "jump_kick" ||
        fighter.state === "unique" ||
        fighter.state === "special_forward" ||
        fighter.state === "special_down" ||
        fighter.state === "super") &&
      fighter.stateTimer % 4 === 0
    ) {
      spawnAfterimage(state, fighter);
    }

    if (fighter.state === "grab_attempt") {
      tryResolveGrabAttempt(state, fighter, other, rng);
    } else if (fighter.state === "grab_throw") {
      const releaseTick = fighter.throwKind === "air" ? 10 : 11;
      if (fighter.stateTimer < releaseTick) {
        updateGrabAnimation(fighter, other);
      } else if (fighter.stateTimer === releaseTick) {
        finishGrabThrow(state, fighter, other, playerInput, rng);
      }
    } else if (fighter.state === "clinch_hold") {
      updateGrabAnimation(fighter, other);
      if (!fighter.isPlayer && fighter.stateTimer === 16) {
        const roll = rng();
        const choice = roll < 0.4 ? "punch" : roll < 0.72 ? "kick" : "special";
        resolveClinchFollowup(state, fighter, other, choice, playerInput, rng);
      } else if (fighter.stateTimer >= fighter.stateDur) {
        finishGrabThrow(state, fighter, other, playerInput, rng);
      }
    }

    const melee = getFighterMeleeSpec(fighter, fighter.state);
    if (melee && !fighter.hasHit) {
      if (fighter.stateTimer >= melee.activeStart && fighter.stateTimer <= melee.activeEnd) {
        const hitBox = getMeleeHitbox(fighter, melee);
        const hurtBox = getFighterHurtbox(other);
        if (other.invuln <= 0 && boxesOverlap(hitBox, hurtBox)) {
          fighter.hasHit = true;
          const dmg =
            fighter.furyTimer > 0
              ? Math.round(melee.damage * FURY_DAMAGE_MULTIPLIER)
              : melee.damage;
          applyDamage(
            state,
            fighter,
            other,
            dmg,
            melee.knockX,
            melee.knockY,
            melee.isHeavy,
            melee.isLow,
            playerInput,
            rng,
            undefined,
            {
              isOverhead: melee.isOverhead,
              launches: melee.launches,
              hardKnockdown: melee.hardKnockdown,
              wallBounce: melee.wallBounce,
            },
          );
        }
      }
    }

    if (fighter.stateTimer >= fighter.stateDur) {
      if (fighter.state === "taunt") {
        completeFighterTaunt(state, fighter, rng);
      }
      fighter.armorHits = 0;
      fighter.counterWindow = 0;
      fighter.counterTriggered = false;
      fighter.chainCount = 0;
      fighter.usedReverseBeat = false;
      fighter.renderAngle = 0;
      if (fighter.state === "hurt" && fighter.hardKnockdownPending && fighter.y >= GROUND_Y) {
        fighter.hardKnockdownPending = false;
        fighter.state = "wakeup";
        fighter.stateTimer = 0;
        fighter.stateDur = 14;
        fighter.invuln = Math.max(fighter.invuln, 12);
        fighter.vx = 0;
      } else {
        fighter.state =
          fighter.y < GROUND_Y ? "jump" : fighter.isPlayer && playerInput.down ? "crouch" : "idle";
      }
    }
  }

  if (fighter.state === "walk" && fighter.y >= GROUND_Y && state.tick % 14 === 0) {
    spawnParticles(state, rng, fighter.x - fighter.facing * 12, GROUND_Y - 2, "#cbd5e1", 2, 2.2);
  }

  fighter.x += fighter.vx;
  fighter.y += fighter.vy;
  if (fighter.y < GROUND_Y) {
    const juggleGravityBoost =
      fighter.state === "juggle" ? 1 + Math.min(3, fighter.juggleCount) * 0.15 : 1;
    fighter.vy += GRAVITY * juggleGravityBoost;
  } else {
    if (fighter.groundBouncePending && !fighter.groundBounceUsed && fighter.state !== "ko") {
      fighter.groundBouncePending = false;
      fighter.groundBounceUsed = true;
      fighter.y = GROUND_Y - 2;
      fighter.vy = -11.4;
      fighter.vx *= 0.45;
      fighter.state = "juggle";
      fighter.stateTimer = 0;
      fighter.stateDur = 38;
      fighter.renderAngle = 0;
      state.shake = Math.max(state.shake, 11);
      emitSfx(state, "hitHeavy");
      spawnParticles(state, rng, fighter.x, GROUND_Y - 4, "#facc15", 16, 6.5);
      addFloatingText(state, fighter.x, GROUND_Y - 172, "GROUND BOUNCE!!", "#facc15", 18);
    } else {
      if (fighter.vy > 3 && fighter.state !== "ko") {
        fighter.landingSquash = 4;
        spawnParticles(state, rng, fighter.x, GROUND_Y, "#d6d3d1", 7, 3);
      }
      fighter.y = GROUND_Y;
      fighter.vy = 0;
      fighter.airDashUsed = false;
      fighter.airJumpsLeft = canDoubleJump(fighter.fighterId) ? 1 : 0;
      fighter.groundBouncePending = false;
      fighter.groundBounceUsed = false;
      if (fighter.state !== "roll" && fighter.state !== "grabbed") {
        fighter.renderAngle = 0;
      }
      if (fighter.state === "juggle") {
        fighter.juggleCount = 0;
        fighter.hardKnockdownPending = false;
        fighter.state = "wakeup";
        fighter.stateTimer = 0;
        fighter.stateDur = 14;
        fighter.invuln = Math.max(fighter.invuln, 12);
        fighter.vx *= 0.35;
      } else if (
        fighter.state === "jump" ||
        fighter.state === "jump_kick" ||
        fighter.state === "air_punch" ||
        fighter.state === "dash_forward" ||
        fighter.state === "dash_back"
      ) {
        fighter.state = "idle";
      }
      if (fighter.state === "ko") fighter.vx *= 0.85;
      if (fighter.state === "win") fighter.vx = 0;
    }
  }

  fighter.x = Math.max(ARENA_MARGIN_X, Math.min(STAGE_WIDTH - ARENA_MARGIN_X, fighter.x));
  if (TURNABLE_STATES.includes(fighter.state) && other.state !== "ko") {
    fighter.facing = other.x >= fighter.x ? 1 : -1;
  }
}

export function separateFighters(state: GameState): void {
  if (
    state.p1.state === "roll" ||
    state.p2.state === "roll" ||
    state.p1.state === "grabbed" ||
    state.p2.state === "grabbed"
  ) {
    return;
  }
  const dx = state.p2.x - state.p1.x;
  const minDist = Math.max(48, Math.round((state.p1.w + state.p2.w) * 0.48));
  if (Math.abs(dx) < minDist && Math.abs(state.p2.y - state.p1.y) < PUSH_VERTICAL_THRESHOLD) {
    const push = (minDist - Math.abs(dx)) / 2;
    const sign = dx >= 0 ? 1 : -1;
    state.p1.x = Math.max(
      ARENA_MARGIN_X,
      Math.min(STAGE_WIDTH - ARENA_MARGIN_X, state.p1.x - sign * push),
    );
    state.p2.x = Math.max(
      ARENA_MARGIN_X,
      Math.min(STAGE_WIDTH - ARENA_MARGIN_X, state.p2.x + sign * push),
    );
  }
}

export function constrainFighterSeparation(state: GameState): void {
  const dx = state.p2.x - state.p1.x;
  const absDx = Math.abs(dx);
  if (absDx <= MAX_FIGHTER_SEPARATION) return;

  const excess = absDx - MAX_FIGHTER_SEPARATION;
  const dir = dx >= 0 ? 1 : -1;
  const p1MovingOut = state.p1.vx * -dir > 0.05;
  const p2MovingOut = state.p2.vx * dir > 0.05;

  if (p1MovingOut && !p2MovingOut) {
    state.p1.x += dir * excess;
  } else if (p2MovingOut && !p1MovingOut) {
    state.p2.x -= dir * excess;
  } else {
    state.p1.x += dir * (excess * 0.5);
    state.p2.x -= dir * (excess * 0.5);
  }

  state.p1.x = Math.max(ARENA_MARGIN_X, Math.min(STAGE_WIDTH - ARENA_MARGIN_X, state.p1.x));
  state.p2.x = Math.max(ARENA_MARGIN_X, Math.min(STAGE_WIDTH - ARENA_MARGIN_X, state.p2.x));
}

export function updateCameraX(state: GameState): void {
  const minX = Math.min(state.p1.x, state.p2.x);
  const maxX = Math.max(state.p1.x, state.p2.x);
  const targetX = (minX + maxX) * 0.5 - ARENA_WIDTH * 0.5;
  const minCam = Math.max(0, maxX - (ARENA_WIDTH - ARENA_MARGIN_X));
  const maxCam = Math.min(MAX_CAMERA_X, minX - ARENA_MARGIN_X);
  const clampedTarget = Math.max(minCam, Math.min(maxCam, targetX));
  state.cameraX += (clampedTarget - state.cameraX) * 0.22;
  state.cameraX = Math.max(minCam, Math.min(maxCam, state.cameraX));
}

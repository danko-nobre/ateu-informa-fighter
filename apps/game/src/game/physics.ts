import { applyDamage, canAct } from "./combat";
import {
  ARENA_MARGIN_X,
  ARENA_WIDTH,
  FURY_DAMAGE_MULTIPLIER,
  GRAVITY,
  GROUND_Y,
  MIN_FIGHTER_DISTANCE,
  PLAYER_JUMP_VELOCITY,
  PLAYER_WALK_SPEED,
  PUSH_VERTICAL_THRESHOLD,
} from "./constants";
import { emitSfx } from "./events";
import { spawnAfterimage, spawnParticles } from "./state";
import type { DirectionalInput, Fighter, FighterStateName, GameState, Rng } from "./types";

const TIMED_STATES: readonly FighterStateName[] = [
  "punch",
  "crouch_punch",
  "kick",
  "crouch_kick",
  "jump_kick",
  "special",
  "super",
  "taunt",
  "hurt",
  "block",
  "crouch_block",
];

const MELEE_STATES: readonly FighterStateName[] = [
  "punch",
  "crouch_punch",
  "kick",
  "crouch_kick",
  "jump_kick",
];

const TURNABLE_STATES: readonly FighterStateName[] = ["idle", "walk", "crouch"];

export function updateFighter(
  state: GameState,
  fighter: Fighter,
  other: Fighter,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (fighter.invuln > 0) fighter.invuln--;
  if (fighter.furyTimer > 0) fighter.furyTimer--;
  if (fighter.frozenTimer > 0) {
    fighter.frozenTimer--;
    fighter.vx *= 0.8;
    return;
  }
  if (fighter.specialCooldown > 0) fighter.specialCooldown--;
  if (fighter.tauntCooldown > 0) fighter.tauntCooldown--;
  if (fighter.comboTimer > 0) {
    fighter.comboTimer--;
    if (fighter.comboTimer === 0) fighter.comboCount = 0;
  }
  fighter.displayHp += (fighter.hp - fighter.displayHp) * 0.14;

  if (fighter.isPlayer && canAct(state, fighter)) {
    const inverted = (state.screenCrack?.invertedTimer ?? 0) > 0;
    const goLeft = inverted ? playerInput.right : playerInput.left;
    const goRight = inverted ? playerInput.left : playerInput.right;

    if (playerInput.down && fighter.y >= GROUND_Y) {
      fighter.state = "crouch";
      fighter.vx = 0;
    } else if (goLeft) {
      fighter.vx = -PLAYER_WALK_SPEED;
      if (fighter.y >= GROUND_Y) fighter.state = "walk";
    } else if (goRight) {
      fighter.vx = PLAYER_WALK_SPEED;
      if (fighter.y >= GROUND_Y) fighter.state = "walk";
    } else if (fighter.y >= GROUND_Y) {
      fighter.vx *= 0.6;
      fighter.state = "idle";
    }

    if (playerInput.up && fighter.y >= GROUND_Y) {
      fighter.vy = PLAYER_JUMP_VELOCITY;
      fighter.state = "jump";
      emitSfx(state, "jump");
      spawnParticles(state, rng, fighter.x, GROUND_Y, "#d6d3d1", 7, 3.2);
    }
  }

  if (TIMED_STATES.includes(fighter.state)) {
    fighter.stateTimer++;
    if (
      fighter.y >= GROUND_Y &&
      fighter.state !== "hurt" &&
      fighter.state !== "block" &&
      fighter.state !== "crouch_block"
    ) {
      fighter.vx *= 0.78;
    }
    if (
      (fighter.state === "kick" || fighter.state === "jump_kick" || fighter.state === "super") &&
      fighter.stateTimer % 4 === 0
    ) {
      spawnAfterimage(state, fighter);
    }

    if (MELEE_STATES.includes(fighter.state) && !fighter.hasHit) {
      const isKick = fighter.state.includes("kick");
      const isLow = fighter.state === "crouch_kick" || fighter.state === "crouch_punch";
      const activeStart = isKick ? 6 : 4;
      const activeEnd = isKick ? 16 : 11;
      if (fighter.stateTimer >= activeStart && fighter.stateTimer <= activeEnd) {
        const reach = fighter.state === "crouch_kick" ? 128 : isKick ? 122 : 102;
        const dx = (other.x - fighter.x) * fighter.facing;
        const dy = Math.abs(other.y - fighter.y);
        if (dx > -16 && dx < reach && dy < 115) {
          fighter.hasHit = true;
          const baseDmg = fighter.state === "crouch_kick" ? 10 : isKick ? 11 : 7;
          const dmg =
            fighter.furyTimer > 0 ? Math.round(baseDmg * FURY_DAMAGE_MULTIPLIER) : baseDmg;
          const kx = fighter.state === "crouch_kick" ? 8.5 : isKick ? 9.5 : 5.5;
          const ky = fighter.state === "crouch_kick" ? -7.5 : isKick ? -4.5 : 0;
          applyDamage(state, fighter, other, dmg, kx, ky, isKick, isLow, playerInput, rng);
        }
      }
    }

    if (fighter.stateTimer >= fighter.stateDur) {
      fighter.state =
        fighter.y < GROUND_Y ? "jump" : fighter.isPlayer && playerInput.down ? "crouch" : "idle";
    }
  }

  fighter.x += fighter.vx;
  fighter.y += fighter.vy;
  if (fighter.y < GROUND_Y) {
    fighter.vy += GRAVITY;
  } else {
    if (fighter.vy > 3 && fighter.state !== "ko") {
      spawnParticles(state, rng, fighter.x, GROUND_Y, "#d6d3d1", 7, 3);
    }
    fighter.y = GROUND_Y;
    fighter.vy = 0;
    if (fighter.state === "jump" || fighter.state === "jump_kick") fighter.state = "idle";
    if (fighter.state === "ko") fighter.vx *= 0.85;
  }

  fighter.x = Math.max(ARENA_MARGIN_X, Math.min(ARENA_WIDTH - ARENA_MARGIN_X, fighter.x));
  if (TURNABLE_STATES.includes(fighter.state) && other.state !== "ko") {
    fighter.facing = other.x >= fighter.x ? 1 : -1;
  }
}

export function separateFighters(state: GameState): void {
  const dx = state.p2.x - state.p1.x;
  if (
    Math.abs(dx) < MIN_FIGHTER_DISTANCE &&
    Math.abs(state.p2.y - state.p1.y) < PUSH_VERTICAL_THRESHOLD
  ) {
    const push = (MIN_FIGHTER_DISTANCE - Math.abs(dx)) / 2;
    const sign = dx >= 0 ? 1 : -1;
    state.p1.x = Math.max(ARENA_MARGIN_X, state.p1.x - sign * push);
    state.p2.x = Math.min(ARENA_WIDTH - ARENA_MARGIN_X, state.p2.x + sign * push);
  }
}

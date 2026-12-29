import {
  canAct,
  executeGrabTech,
  isHoldingBack,
  isHoldingForward,
  triggerBasicAction,
  triggerGrabAction,
} from "./combat";
import { GROUND_Y, MAX_METER } from "./constants";
import { emitSfx } from "./events";
import { beginFightFromIntro } from "./match";
import { triggerSpecialAction } from "./specials";
import { addFloatingText, getOpponentFighter } from "./state";
import { triggerSuperAction, triggerSuperClash } from "./supers";
import type {
  ActionType,
  DirectionalInput,
  Fighter,
  GameState,
  Rng,
  SpecialDirection,
} from "./types";

const GRAB_CHORD_WINDOW_TICKS = 3;

function isPlayerSilencedByCrack(state: Readonly<GameState>, fighter: Readonly<Fighter>): boolean {
  const crack = state.screenCrack;
  return Boolean(fighter.isPlayer && crack && (crack.timer > 0 || crack.invertedTimer > 0));
}

export function resolveSpecialDirection(
  fighter: Readonly<Fighter>,
  input: Readonly<DirectionalInput>,
): SpecialDirection {
  if (!fighter.isPlayer) return "neutral";
  if (fighter.y < GROUND_Y - 10) return "air";
  if (input.down) return "down";
  if (isHoldingForward(fighter, input)) return "forward";
  if (isHoldingBack(fighter, input)) return "back";
  return "neutral";
}

export function canHitCancelInto(
  state: Readonly<GameState>,
  fighter: Readonly<Fighter>,
  action: ActionType,
): boolean {
  if (state.phase !== "fight" || state.superCutin !== null) return false;
  if (
    (fighter.state === "special" ||
      fighter.state === "special_forward" ||
      fighter.state === "special_down") &&
    fighter.stateTimer >= 10
  ) {
    return action === "super" && fighter.meter >= MAX_METER;
  }
  if (!fighter.hasHit) return false;
  if (fighter.state === "punch") {
    return (
      (fighter.chainCount < 3 && (action === "punch" || action === "kick")) ||
      action === "special" ||
      action === "super"
    );
  }
  if (fighter.state === "punch_2") {
    return (
      (fighter.chainCount < 3 && (action === "punch" || action === "kick")) ||
      action === "special" ||
      action === "super"
    );
  }
  if (fighter.state === "crouch_punch") {
    return (
      (fighter.chainCount < 3 && action === "kick") || action === "special" || action === "super"
    );
  }
  if (fighter.state === "kick") {
    return (
      (fighter.chainCount < 3 && (action === "kick" || action === "punch")) ||
      action === "special" ||
      action === "super"
    );
  }
  if (fighter.state === "kick_2") {
    return (
      (fighter.chainCount < 3 && (action === "kick" || action === "punch")) ||
      action === "special" ||
      action === "super"
    );
  }
  if (
    fighter.state === "punch_3" ||
    fighter.state === "kick_3" ||
    fighter.state === "overhead" ||
    fighter.state === "crouch_kick" ||
    fighter.state === "jump_kick" ||
    fighter.state === "air_punch"
  ) {
    return action === "special" || action === "super";
  }
  return false;
}

export function triggerAction(
  state: GameState,
  fighter: Fighter,
  action: ActionType,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
  specialDirectionOverride?: SpecialDirection,
): void {
  if (state.phase === "intro" && fighter.isPlayer && state.roundFade <= 8) {
    beginFightFromIntro(state);
  }

  if (action === "punch") fighter.recentPunchTick = state.tick;
  if (action === "kick") fighter.recentKickTick = state.tick;

  const isGrabChord =
    (action === "punch" && state.tick - fighter.recentKickTick <= GRAB_CHORD_WINDOW_TICKS) ||
    (action === "kick" && state.tick - fighter.recentPunchTick <= GRAB_CHORD_WINDOW_TICKS);

  if (isGrabChord && fighter.state === "grabbed" && fighter.grabTechTimer > 0) {
    const other = getOpponentFighter(state, fighter.side);
    executeGrabTech(state, fighter, other, rng);
    return;
  }

  if (
    isGrabChord &&
    fighter.y >= GROUND_Y - 4 &&
    (canAct(state, fighter) ||
      ((fighter.state === "punch" ||
        fighter.state === "kick" ||
        fighter.state === "overhead" ||
        fighter.state === "kick_2") &&
        fighter.stateTimer <= GRAB_CHORD_WINDOW_TICKS &&
        !fighter.hasHit))
  ) {
    triggerGrabAction(state, fighter);
    return;
  }

  if (
    action === "super" &&
    state.phase === "fight" &&
    state.superCutin !== null &&
    state.superCutin.fighterSide !== fighter.side &&
    fighter.meter >= MAX_METER
  ) {
    if (isPlayerSilencedByCrack(state, fighter)) {
      emitSfx(state, "whiff");
      addFloatingText(state, fighter.x, fighter.y - 172, "ULTIMATE BLOQUEADO!", "#ef4444", 16);
      return;
    }
    triggerSuperClash(state, fighter, rng);
    return;
  }

  if (!canAct(state, fighter) && !canHitCancelInto(state, fighter, action)) return;

  if (action === "special") {
    if (isPlayerSilencedByCrack(state, fighter)) {
      emitSfx(state, "whiff");
      addFloatingText(state, fighter.x, fighter.y - 172, "BLOQUEADO PELO RACHA!", "#ef4444", 16);
      return;
    }
    const dir = specialDirectionOverride ?? resolveSpecialDirection(fighter, playerInput);
    triggerSpecialAction(state, fighter, rng, dir);
    return;
  }

  if (action === "super") {
    if (isPlayerSilencedByCrack(state, fighter)) {
      emitSfx(state, "whiff");
      addFloatingText(state, fighter.x, fighter.y - 172, "ULTIMATE BLOQUEADO!", "#ef4444", 16);
      return;
    }
    triggerSuperAction(state, fighter, rng);
    return;
  }

  triggerBasicAction(state, fighter, action, playerInput, rng);
}

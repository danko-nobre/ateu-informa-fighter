import {
  canAct,
  canAirThrow,
  executeGrabTech,
  resolveClinchFollowup,
  triggerBasicAction,
  triggerComboBreaker,
  triggerGrabAction,
} from "./combat";
import { EX_METER_COST, GROUND_Y, MAX_METER } from "./constants";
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
import { triggerExAction, triggerUniqueAction } from "./unique";

const CHORD_WINDOW_TICKS = 3;

function isSilencedByCrack(state: Readonly<GameState>, fighter: Readonly<Fighter>): boolean {
  const crack = state.screenCrack;
  return Boolean(
    crack && crack.targetSide === fighter.side && (crack.timer > 0 || crack.invertedTimer > 0),
  );
}

export function resolveSpecialDirection(
  fighter: Readonly<Fighter>,
  input: Readonly<DirectionalInput>,
): SpecialDirection {
  if (!fighter.isPlayer) return "neutral";
  if (input.down && fighter.y >= GROUND_Y - 10) return "down";
  return "neutral";
}

export function canHitCancelInto(
  state: Readonly<GameState>,
  fighter: Readonly<Fighter>,
  action: ActionType,
): boolean {
  if (state.phase !== "fight" || state.superCutin !== null) return false;

  if (fighter.state === "dash_forward" && (action === "punch" || action === "kick")) {
    return true;
  }

  if (
    action === "punch" &&
    !fighter.hasHit &&
    fighter.state === "kick" &&
    !fighter.usedReverseBeat &&
    fighter.stateTimer >= 8
  ) {
    return true;
  }

  if (
    (fighter.state === "special" ||
      fighter.state === "special_forward" ||
      fighter.state === "special_down" ||
      fighter.state === "unique" ||
      fighter.state === "unique_alt") &&
    fighter.stateTimer >= 9
  ) {
    if (action === "super" && fighter.meter >= MAX_METER) return true;
    if (action === "ex" && fighter.meter >= EX_METER_COST) return true;
    if (
      (fighter.state === "unique" || fighter.state === "unique_alt") &&
      fighter.hasHit &&
      action === "special"
    ) {
      return true;
    }
  }

  if (!fighter.hasHit) return false;

  if (fighter.state === "punch" || fighter.state === "punch_2") {
    return (
      (fighter.chainCount < 3 && (action === "punch" || action === "kick")) ||
      action === "unique" ||
      action === "special" ||
      action === "ex" ||
      action === "super"
    );
  }
  if (fighter.state === "crouch_punch") {
    return (
      (fighter.chainCount < 3 && action === "kick") ||
      action === "unique" ||
      action === "special" ||
      action === "ex" ||
      action === "super"
    );
  }
  if (fighter.state === "kick" || fighter.state === "kick_2") {
    return (
      (fighter.chainCount < 3 && (action === "kick" || action === "punch")) ||
      action === "unique" ||
      action === "special" ||
      action === "ex" ||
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
    return action === "unique" || action === "special" || action === "ex" || action === "super";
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
  if (action === "special") fighter.recentSpecialTick = state.tick;
  if (action === "unique") fighter.recentUniqueTick = state.tick;

  if (
    fighter.state === "clinch_hold" &&
    (action === "punch" || action === "kick" || action === "special")
  ) {
    const other = getOpponentFighter(state, fighter.side);
    resolveClinchFollowup(state, fighter, other, action, playerInput, rng);
    return;
  }

  const isGrabChord =
    action === "grab" ||
    (action === "punch" && state.tick - fighter.recentKickTick <= CHORD_WINDOW_TICKS) ||
    (action === "kick" && state.tick - fighter.recentPunchTick <= CHORD_WINDOW_TICKS);

  if (isGrabChord && fighter.state === "grabbed" && fighter.grabTechTimer > 0) {
    const other = getOpponentFighter(state, fighter.side);
    executeGrabTech(state, fighter, other, rng);
    return;
  }

  if (
    isGrabChord &&
    (fighter.y >= GROUND_Y - 4 || canAirThrow(fighter.fighterId)) &&
    (canAct(state, fighter) ||
      ((fighter.state === "punch" ||
        fighter.state === "kick" ||
        fighter.state === "overhead" ||
        fighter.state === "kick_2" ||
        fighter.state === "air_punch" ||
        fighter.state === "jump_kick") &&
        fighter.stateTimer <= CHORD_WINDOW_TICKS &&
        !fighter.hasHit))
  ) {
    triggerGrabAction(state, fighter, playerInput);
    return;
  }

  if (action === "grab") return;

  const isExChord =
    (action === "special" && state.tick - fighter.recentUniqueTick <= CHORD_WINDOW_TICKS) ||
    (action === "unique" && state.tick - fighter.recentSpecialTick <= CHORD_WINDOW_TICKS);

  if (
    (action === "ex" || isExChord) &&
    (fighter.state === "hurt" || fighter.state === "juggle") &&
    fighter.meter >= EX_METER_COST
  ) {
    if (isSilencedByCrack(state, fighter)) {
      emitSfx(state, "whiff");
      addFloatingText(state, fighter.x, fighter.y - 172, "BLOQUEADO PELO RACHA!", "#ef4444", 16);
      return;
    }
    const other = getOpponentFighter(state, fighter.side);
    triggerComboBreaker(state, fighter, other, rng);
    return;
  }

  if (isExChord && fighter.meter >= EX_METER_COST) {
    if (isSilencedByCrack(state, fighter)) {
      emitSfx(state, "whiff");
      addFloatingText(state, fighter.x, fighter.y - 172, "BLOQUEADO PELO RACHA!", "#ef4444", 16);
      return;
    }
    triggerExAction(state, fighter, playerInput, rng);
    return;
  }

  if (
    action === "super" &&
    state.phase === "fight" &&
    state.superCutin !== null &&
    state.superCutin.fighterSide !== fighter.side &&
    fighter.meter >= MAX_METER
  ) {
    if (isSilencedByCrack(state, fighter)) {
      emitSfx(state, "whiff");
      addFloatingText(state, fighter.x, fighter.y - 172, "ULTIMATE BLOQUEADO!", "#ef4444", 16);
      return;
    }
    triggerSuperClash(state, fighter, rng);
    return;
  }

  if (!canAct(state, fighter) && !canHitCancelInto(state, fighter, action)) return;

  if (action === "ex") {
    if (isSilencedByCrack(state, fighter)) {
      emitSfx(state, "whiff");
      addFloatingText(state, fighter.x, fighter.y - 172, "BLOQUEADO PELO RACHA!", "#ef4444", 16);
      return;
    }
    triggerExAction(state, fighter, playerInput, rng);
    return;
  }

  if (action === "unique") {
    if (isSilencedByCrack(state, fighter)) {
      emitSfx(state, "whiff");
      addFloatingText(state, fighter.x, fighter.y - 172, "BLOQUEADO PELO RACHA!", "#ef4444", 16);
      return;
    }
    triggerUniqueAction(state, fighter, playerInput, rng, false);
    return;
  }

  if (action === "special") {
    if (fighter.isPlayer && fighter.y < GROUND_Y - 10 && !specialDirectionOverride) {
      return;
    }
    if (isSilencedByCrack(state, fighter)) {
      emitSfx(state, "whiff");
      addFloatingText(state, fighter.x, fighter.y - 172, "BLOQUEADO PELO RACHA!", "#ef4444", 16);
      return;
    }
    const dir = specialDirectionOverride ?? resolveSpecialDirection(fighter, playerInput);
    triggerSpecialAction(state, fighter, rng, dir);
    return;
  }

  if (action === "super") {
    if (isSilencedByCrack(state, fighter)) {
      emitSfx(state, "whiff");
      addFloatingText(state, fighter.x, fighter.y - 172, "ULTIMATE BLOQUEADO!", "#ef4444", 16);
      return;
    }
    triggerSuperAction(state, fighter, rng);
    return;
  }

  triggerBasicAction(state, fighter, action, playerInput, rng);
}

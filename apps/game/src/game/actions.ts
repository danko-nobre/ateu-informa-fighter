import { canAct, triggerBasicAction } from "./combat";
import { MAX_METER } from "./constants";
import { emitSfx } from "./events";
import { beginFightFromIntro } from "./match";
import { triggerSpecialAction } from "./specials";
import { addFloatingText } from "./state";
import { triggerSuperAction, triggerSuperClash } from "./supers";
import type { ActionType, DirectionalInput, Fighter, GameState, Rng } from "./types";

function isPlayerSilencedByCrack(state: Readonly<GameState>, fighter: Readonly<Fighter>): boolean {
  const crack = state.screenCrack;
  return Boolean(fighter.isPlayer && crack && (crack.timer > 0 || crack.invertedTimer > 0));
}

export function canHitCancelInto(
  state: Readonly<GameState>,
  fighter: Readonly<Fighter>,
  action: ActionType,
): boolean {
  if (state.phase !== "fight" || state.superCutin !== null) return false;
  if (fighter.state === "special" && fighter.stateTimer >= 10) {
    return action === "super" && fighter.meter >= MAX_METER;
  }
  if (!fighter.hasHit) return false;
  if (fighter.state === "punch" || fighter.state === "crouch_punch") {
    return action === "kick" || action === "special" || action === "super";
  }
  if (
    fighter.state === "kick" ||
    fighter.state === "crouch_kick" ||
    fighter.state === "jump_kick"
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
): void {
  if (state.phase === "intro" && fighter.isPlayer && state.roundFade <= 8) {
    beginFightFromIntro(state);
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
    triggerSpecialAction(state, fighter, rng);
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

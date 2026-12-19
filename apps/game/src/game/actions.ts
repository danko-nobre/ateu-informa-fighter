import { canAct, triggerBasicAction } from "./combat";
import { emitSfx } from "./events";
import { triggerSpecialAction } from "./specials";
import { addFloatingText } from "./state";
import { triggerSuperAction } from "./supers";
import type { ActionType, DirectionalInput, Fighter, GameState, Rng } from "./types";

function isPlayerSilencedByCrack(state: Readonly<GameState>, fighter: Readonly<Fighter>): boolean {
  const crack = state.screenCrack;
  return Boolean(fighter.isPlayer && crack && (crack.timer > 0 || crack.invertedTimer > 0));
}

export function triggerAction(
  state: GameState,
  fighter: Fighter,
  action: ActionType,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (!canAct(state, fighter)) return;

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

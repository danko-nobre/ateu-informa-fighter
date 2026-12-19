import { canAct, triggerBasicAction } from "./combat";
import { triggerSpecialAction } from "./specials";
import { triggerSuperAction } from "./supers";
import type { ActionType, DirectionalInput, Fighter, GameState, Rng } from "./types";

export function triggerAction(
  state: GameState,
  fighter: Fighter,
  action: ActionType,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (!canAct(state, fighter)) return;

  if (action === "special") {
    triggerSpecialAction(state, fighter, rng);
    return;
  }

  if (action === "super") {
    triggerSuperAction(state, fighter, rng);
    return;
  }

  triggerBasicAction(state, fighter, action, playerInput, rng);
}

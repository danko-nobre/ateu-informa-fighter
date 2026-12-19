import type { ActionType, DirectionalInput, GamePhase } from "../../game/types";
import { detectIsMobileDevice } from "./device";

export interface KeyboardBindingCallbacks {
  getPhase(): GamePhase;
  onDesktopActivity(): void;
  onTowerConfirm(): void;
  onEscape(): void;
  onFightAction(action: ActionType): void;
  onQteOrAction(action: ActionType): void;
}

const PREVENTED_FIGHT_KEYS = new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", " "]);

export function bindKeyboardInput(
  keys: DirectionalInput,
  callbacks: KeyboardBindingCallbacks,
): () => void {
  function clearKeys(): void {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;

    if (!detectIsMobileDevice()) {
      callbacks.onDesktopActivity();
    }

    const phase = callbacks.getPhase();
    if (phase === "tower" && !e.repeat && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      callbacks.onTowerConfirm();
      return;
    }

    if (e.key === "Escape" && !e.repeat && phase !== "menu") {
      clearKeys();
      callbacks.onEscape();
      return;
    }

    if (phase !== "fight") return;

    const k = e.key.toLowerCase();
    if (PREVENTED_FIGHT_KEYS.has(k)) {
      e.preventDefault();
    }

    if (k === "a" || k === "arrowleft") keys.left = true;
    if (k === "d" || k === "arrowright") keys.right = true;
    if (k === "w" || k === "arrowup") keys.up = true;
    if (k === "s" || k === "arrowdown") keys.down = true;

    if (e.repeat) return;

    if (k === "j" || k === "z") callbacks.onQteOrAction("punch");
    else if (k === "k" || k === "x") callbacks.onFightAction("kick");
    else if (k === "l" || k === "c") callbacks.onFightAction("special");
    else if (k === "u" || k === "v" || k === " ") callbacks.onQteOrAction("super");
    else if (k === "t") callbacks.onFightAction("taunt");
  }

  function onKeyUp(e: KeyboardEvent): void {
    const k = e.key.toLowerCase();
    if (k === "a" || k === "arrowleft") keys.left = false;
    if (k === "d" || k === "arrowright") keys.right = false;
    if (k === "w" || k === "arrowup") keys.up = false;
    if (k === "s" || k === "arrowdown") keys.down = false;
  }

  function onVisibilityChange(): void {
    if (document.hidden) clearKeys();
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearKeys);
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", clearKeys);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
}

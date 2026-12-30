import type { ActionType, DirectionalInput, GamePhase } from "../../game/types";
import { detectIsMobileDevice } from "./device";

export interface KeyboardBindingCallbacks {
  getPhase(): GamePhase;
  isOverlayActive(): boolean;
  onDesktopActivity(): void;
  onKeyCastDown(key: string): void;
  onKeyCastUp(key: string): void;
  onKeyCastClear(): void;
  onOverlayNavigate(dx: -1 | 0 | 1, dy: -1 | 0 | 1): void;
  onOverlayCycleTab(delta: -1 | 1): void;
  onOverlayConfirm(): void;
  onOverlayBack(): void;
  onPauseToggle(): void;
  onBrawlerJump(): void;
  onFightAction(action: ActionType): void;
  onQteOrAction(action: ActionType): void;
}

const PREVENTED_KEYS = new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", " "]);

export function bindKeyboardInput(
  keys: DirectionalInput,
  callbacks: KeyboardBindingCallbacks,
): () => void {
  function clearKeys(): void {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
    callbacks.onKeyCastClear();
  }

  function onKeyDown(e: KeyboardEvent): void {
    const active = document.activeElement;
    if (active && (active.tagName === "INPUT" || active.tagName === "SELECT")) return;

    if (!detectIsMobileDevice()) {
      callbacks.onDesktopActivity();
    }

    if (!e.repeat) {
      callbacks.onKeyCastDown(e.key);
    }

    const phase = callbacks.getPhase();
    const k = e.key.toLowerCase();

    if (callbacks.isOverlayActive()) {
      if (
        PREVENTED_KEYS.has(k) ||
        k === "enter" ||
        k === "escape" ||
        k === "backspace" ||
        k === "tab"
      ) {
        e.preventDefault();
      }
      if (k === "arrowup" || k === "w") callbacks.onOverlayNavigate(0, -1);
      else if (k === "arrowdown" || k === "s") callbacks.onOverlayNavigate(0, 1);
      else if (k === "arrowleft" || k === "a") callbacks.onOverlayNavigate(-1, 0);
      else if (k === "arrowright" || k === "d") callbacks.onOverlayNavigate(1, 0);
      else if (!e.repeat && (k === "q" || k === "[" || (k === "tab" && e.shiftKey))) {
        callbacks.onOverlayCycleTab(-1);
      } else if (!e.repeat && (k === "e" || k === "]" || (k === "tab" && !e.shiftKey))) {
        callbacks.onOverlayCycleTab(1);
      } else if (!e.repeat && (k === "enter" || k === " ")) callbacks.onOverlayConfirm();
      else if (!e.repeat && (k === "escape" || k === "backspace")) callbacks.onOverlayBack();
      return;
    }

    if (e.key === "Escape" && !e.repeat) {
      e.preventDefault();
      clearKeys();
      callbacks.onPauseToggle();
      return;
    }

    if (phase !== "fight" && phase !== "intro" && phase !== "brawler") return;

    if (PREVENTED_KEYS.has(k)) {
      e.preventDefault();
    }

    if (k === "a" || k === "arrowleft") keys.left = true;
    if (k === "d" || k === "arrowright") keys.right = true;
    if (k === "w" || k === "arrowup") keys.up = true;
    if (k === "s" || k === "arrowdown") keys.down = true;

    if (e.repeat) return;

    if (phase === "brawler" && (k === "i" || k === "shift")) {
      callbacks.onBrawlerJump();
      return;
    }

    if (k === "j" || k === "z") callbacks.onQteOrAction("punch");
    else if (k === "k" || k === "x") callbacks.onFightAction("kick");
    else if (k === "l" || k === "c") callbacks.onFightAction("special");
    else if (k === "i" || k === "v") callbacks.onFightAction("unique");
    else if (k === "o") callbacks.onFightAction("ex");
    else if (k === "u" || k === " ") callbacks.onQteOrAction("super");
    else if (k === "t" || (phase === "brawler" && k === "q")) callbacks.onFightAction("taunt");
  }

  function onKeyUp(e: KeyboardEvent): void {
    const k = e.key.toLowerCase();
    callbacks.onKeyCastUp(e.key);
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

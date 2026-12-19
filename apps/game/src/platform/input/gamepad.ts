import type { ActionType, DirectionalInput } from "../../game/types";

interface GamepadPollResult {
  readonly connected: boolean;
  readonly activeInput: boolean;
  readonly directions: DirectionalInput;
  readonly menuDelta: -1 | 0 | 1;
  readonly confirmPressed: boolean;
  readonly quickStartPressed: boolean;
  readonly cancelPressed: boolean;
  readonly pausePressed: boolean;
  readonly fightAction: ActionType | null;
  readonly qtePressed: boolean;
}

export interface GamepadReader {
  poll(inMenu: boolean): GamepadPollResult;
  hasConnectedPad(): boolean;
  reset(): void;
}

export function createGamepadReader(): GamepadReader {
  let prevButtons: boolean[] = [];
  let navCooldown = 0;

  function findConnectedPad(): Gamepad | null {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (const pad of pads) {
      if (pad && pad.connected) return pad;
    }
    return null;
  }

  return {
    hasConnectedPad() {
      return findConnectedPad() !== null;
    },
    reset() {
      prevButtons = [];
      navCooldown = 0;
    },
    poll(inMenu: boolean): GamepadPollResult {
      const pad = findConnectedPad();
      if (!pad) {
        return {
          connected: false,
          activeInput: false,
          directions: { left: false, right: false, up: false, down: false },
          menuDelta: 0,
          confirmPressed: false,
          quickStartPressed: false,
          cancelPressed: false,
          pausePressed: false,
          fightAction: null,
          qtePressed: false,
        };
      }

      const isPressed = (idx: number): boolean => {
        const btn = pad.buttons[idx];
        return Boolean(btn && (btn.pressed || btn.value > 0.5));
      };
      const justPressed = (idx: number): boolean => isPressed(idx) && !prevButtons[idx];

      const axX = pad.axes[0] ?? 0;
      const axY = pad.axes[1] ?? 0;
      const left = isPressed(14) || axX < -0.35;
      const right = isPressed(15) || axX > 0.35;
      const up = isPressed(12) || axY < -0.48;
      const down = isPressed(13) || axY > 0.42;

      const activeInput =
        left ||
        right ||
        up ||
        down ||
        pad.buttons.some((btn) => Boolean(btn && (btn.pressed || btn.value > 0.5)));

      if (navCooldown > 0) navCooldown--;
      let menuDelta: -1 | 0 | 1 = 0;
      if (inMenu && navCooldown === 0 && (left || right)) {
        menuDelta = right ? 1 : -1;
        navCooldown = 12;
      }

      const punchPress = justPressed(2) || justPressed(0);
      const kickPress = justPressed(1);
      const specPress = justPressed(3);
      const superPress = justPressed(5) || justPressed(7);
      const tauntPress = justPressed(4) || justPressed(6);

      let fightAction: ActionType | null = null;
      if (superPress) fightAction = "super";
      else if (specPress) fightAction = "special";
      else if (kickPress) fightAction = "kick";
      else if (punchPress) fightAction = "punch";
      else if (tauntPress) fightAction = "taunt";

      prevButtons = pad.buttons.map((btn) => Boolean(btn && (btn.pressed || btn.value > 0.5)));

      return {
        connected: true,
        activeInput,
        directions: { left, right, up, down },
        menuDelta,
        confirmPressed: justPressed(0) || justPressed(9),
        quickStartPressed: justPressed(2),
        cancelPressed: justPressed(1) || justPressed(8),
        pausePressed: justPressed(9) || justPressed(8),
        fightAction,
        qtePressed: punchPress || superPress,
      };
    },
  };
}

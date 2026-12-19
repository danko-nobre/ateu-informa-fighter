import type { ActionType, DirectionalInput } from "../../game/types";

export interface PadCastButton {
  readonly id: string;
  readonly label: string;
}

interface GamepadPollResult {
  readonly connected: boolean;
  readonly activeInput: boolean;
  readonly directions: DirectionalInput;
  readonly navX: -1 | 0 | 1;
  readonly navY: -1 | 0 | 1;
  readonly shoulderDelta: -1 | 0 | 1;
  readonly confirmPressed: boolean;
  readonly quickStartPressed: boolean;
  readonly cancelPressed: boolean;
  readonly pausePressed: boolean;
  readonly fightAction: ActionType | null;
  readonly qtePressed: boolean;
  readonly heldButtons: readonly PadCastButton[];
}

export interface GamepadReader {
  poll(inMenu: boolean): GamepadPollResult;
  hasConnectedPad(): boolean;
  reset(): void;
}

const PAD_BUTTON_LABELS: readonly (readonly [number, string, string])[] = [
  [0, "pad_a", "A"],
  [1, "pad_b", "B"],
  [2, "pad_x", "X"],
  [3, "pad_y", "Y"],
  [4, "pad_l1", "L1"],
  [5, "pad_r1", "R1"],
  [6, "pad_l2", "L2"],
  [7, "pad_r2", "R2"],
  [12, "pad_up", "↑"],
  [13, "pad_down", "↓"],
  [14, "pad_left", "←"],
  [15, "pad_right", "→"],
];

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
          navX: 0,
          navY: 0,
          shoulderDelta: 0,
          confirmPressed: false,
          quickStartPressed: false,
          cancelPressed: false,
          pausePressed: false,
          fightAction: null,
          qtePressed: false,
          heldButtons: [],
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
      let navX: -1 | 0 | 1 = 0;
      let navY: -1 | 0 | 1 = 0;
      if (inMenu && navCooldown === 0) {
        if (left) navX = -1;
        else if (right) navX = 1;
        if (up) navY = -1;
        else if (down) navY = 1;
        if (navX !== 0 || navY !== 0) navCooldown = 11;
      }

      const shoulderDelta: -1 | 0 | 1 = justPressed(4) ? -1 : justPressed(5) ? 1 : 0;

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

      const heldButtons: PadCastButton[] = [];
      for (const [idx, id, label] of PAD_BUTTON_LABELS) {
        if (isPressed(idx)) heldButtons.push({ id, label });
      }

      prevButtons = pad.buttons.map((btn) => Boolean(btn && (btn.pressed || btn.value > 0.5)));

      return {
        connected: true,
        activeInput,
        directions: { left, right, up, down },
        navX,
        navY,
        shoulderDelta,
        confirmPressed: justPressed(0) || justPressed(9),
        quickStartPressed: justPressed(2),
        cancelPressed: justPressed(1) || justPressed(8),
        pausePressed: justPressed(9) || justPressed(8),
        fightAction,
        qtePressed: punchPress || superPress,
        heldButtons,
      };
    },
  };
}

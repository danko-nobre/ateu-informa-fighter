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
  readonly jumpHeld: boolean;
  readonly jumpPressed: boolean;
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

const INITIAL_REPEAT_TICKS = 16;
const HELD_REPEAT_TICKS = 7;

function buttonActive(pad: Gamepad, idx: number): boolean {
  const btn = pad.buttons[idx];
  return Boolean(btn && (btn.pressed || btn.value > 0.5));
}

function readPovHat(axisValue: number | undefined): DirectionalInput {
  if (axisValue === undefined || axisValue > 1.1 || axisValue < -1.1) {
    return { left: false, right: false, up: false, down: false };
  }
  const near = (target: number) => Math.abs(axisValue - target) < 0.16;
  return {
    up: near(-1) || near(-0.714) || near(1),
    right: near(-0.714) || near(-0.429) || near(-0.143),
    down: near(-0.143) || near(0.143) || near(0.429),
    left: near(0.429) || near(0.714) || near(1),
  };
}

function readDirections(pad: Gamepad): DirectionalInput {
  const axX = pad.axes[0] ?? 0;
  const axY = pad.axes[1] ?? 0;
  const pov = pad.mapping === "standard" ? null : readPovHat(pad.axes[9]);
  return {
    left: buttonActive(pad, 14) || axX < -0.35 || Boolean(pov?.left),
    right: buttonActive(pad, 15) || axX > 0.35 || Boolean(pov?.right),
    up: buttonActive(pad, 12) || axY < -0.48 || Boolean(pov?.up),
    down: buttonActive(pad, 13) || axY > 0.42 || Boolean(pov?.down),
  };
}

function hasAnyInput(pad: Gamepad): boolean {
  const dirs = readDirections(pad);
  if (dirs.left || dirs.right || dirs.up || dirs.down) return true;
  return pad.buttons.some((btn) => Boolean(btn && (btn.pressed || btn.value > 0.5)));
}

export function createGamepadReader(): GamepadReader {
  let prevButtons: boolean[] = [];
  let prevNavX: -1 | 0 | 1 = 0;
  let prevNavY: -1 | 0 | 1 = 0;
  let repeatTimerX = 0;
  let repeatTimerY = 0;
  let activePadIndex: number | null = null;

  function selectConnectedPad(): Gamepad | null {
    if (typeof navigator === "undefined" || !navigator.getGamepads) return null;
    const pads = Array.from(navigator.getGamepads()).filter((p): p is Gamepad =>
      Boolean(p && p.connected && p.buttons.length > 0),
    );
    if (pads.length === 0) {
      activePadIndex = null;
      return null;
    }

    const withInput = pads.find((p) => hasAnyInput(p));
    if (withInput) {
      if (activePadIndex !== withInput.index) {
        prevButtons = [];
        activePadIndex = withInput.index;
      }
      return withInput;
    }

    if (activePadIndex !== null) {
      const remembered = pads.find((p) => p.index === activePadIndex);
      if (remembered) return remembered;
    }

    const standard = pads.find((p) => p.mapping === "standard");
    const chosen = standard ?? pads[0] ?? null;
    activePadIndex = chosen ? chosen.index : null;
    return chosen;
  }

  return {
    hasConnectedPad() {
      return selectConnectedPad() !== null;
    },
    reset() {
      prevButtons = [];
      prevNavX = 0;
      prevNavY = 0;
      repeatTimerX = 0;
      repeatTimerY = 0;
      activePadIndex = null;
    },
    poll(inMenu: boolean): GamepadPollResult {
      const pad = selectConnectedPad();
      if (!pad) {
        prevButtons = [];
        prevNavX = 0;
        prevNavY = 0;
        repeatTimerX = 0;
        repeatTimerY = 0;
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
          jumpHeld: false,
          jumpPressed: false,
          fightAction: null,
          qtePressed: false,
          heldButtons: [],
        };
      }

      const isPressed = (idx: number): boolean => buttonActive(pad, idx);
      const justPressed = (idx: number): boolean => isPressed(idx) && !prevButtons[idx];

      const directions = readDirections(pad);
      const activeInput = hasAnyInput(pad);

      const rawX: -1 | 0 | 1 = directions.left ? -1 : directions.right ? 1 : 0;
      const rawY: -1 | 0 | 1 = directions.up ? -1 : directions.down ? 1 : 0;

      let navX: -1 | 0 | 1 = 0;
      let navY: -1 | 0 | 1 = 0;

      if (inMenu) {
        if (rawX === 0) {
          repeatTimerX = 0;
        } else if (rawX !== prevNavX) {
          navX = rawX;
          repeatTimerX = INITIAL_REPEAT_TICKS;
        } else if (repeatTimerX <= 1) {
          navX = rawX;
          repeatTimerX = HELD_REPEAT_TICKS;
        } else {
          repeatTimerX--;
        }

        if (rawY === 0) {
          repeatTimerY = 0;
        } else if (rawY !== prevNavY) {
          navY = rawY;
          repeatTimerY = INITIAL_REPEAT_TICKS;
        } else if (repeatTimerY <= 1) {
          navY = rawY;
          repeatTimerY = HELD_REPEAT_TICKS;
        } else {
          repeatTimerY--;
        }
      } else {
        repeatTimerX = 0;
        repeatTimerY = 0;
      }

      prevNavX = rawX;
      prevNavY = rawY;

      const shoulderDelta: -1 | 0 | 1 = justPressed(4) ? -1 : justPressed(5) ? 1 : 0;

      const jumpHeld = isPressed(0);
      const jumpPressed = justPressed(0);
      const grabPress = (justPressed(1) && isPressed(3)) || (justPressed(3) && isPressed(1));
      const punchPress = justPressed(2);
      const kickPress = justPressed(1);
      const specPress = justPressed(3);
      const uniquePress = justPressed(4);
      const superPress = justPressed(5);
      const exPress = justPressed(7);
      const tauntPress = justPressed(6);

      let fightAction: ActionType | null = null;
      if (superPress) fightAction = "super";
      else if (exPress) fightAction = "ex";
      else if (grabPress) fightAction = "grab";
      else if (uniquePress) fightAction = "unique";
      else if (specPress) fightAction = "special";
      else if (kickPress) fightAction = "kick";
      else if (punchPress) fightAction = "punch";
      else if (tauntPress) fightAction = "taunt";

      const confirmPressed = justPressed(0) || justPressed(9);
      const quickStartPressed = justPressed(2);
      const cancelPressed = justPressed(1) || justPressed(8);
      const pausePressed = justPressed(9) || justPressed(8);

      const heldButtons: PadCastButton[] = [];
      for (const [idx, id, label] of PAD_BUTTON_LABELS) {
        if (isPressed(idx)) heldButtons.push({ id, label });
      }

      prevButtons = pad.buttons.map((btn) => Boolean(btn && (btn.pressed || btn.value > 0.5)));

      return {
        connected: true,
        activeInput,
        directions,
        navX,
        navY,
        shoulderDelta,
        confirmPressed,
        quickStartPressed,
        cancelPressed,
        pausePressed,
        jumpHeld,
        jumpPressed,
        fightAction,
        qtePressed: punchPress || superPress,
        heldButtons,
      };
    },
  };
}

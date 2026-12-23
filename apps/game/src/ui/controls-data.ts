import type { InputDeviceMode } from "../game/types";

export interface ControlHintItem {
  readonly keys: readonly string[];
  readonly label: string;
  readonly isSuper?: boolean;
}

export interface ControlHintGroups {
  readonly move: readonly ControlHintItem[];
  readonly actions: readonly ControlHintItem[];
}

const KEYBOARD_CONTROLS: ControlHintGroups = {
  move: [
    { keys: ["WASD", "Setas"], label: "Mover" },
    { keys: ["←←", "→→"], label: "Dash" },
    { keys: ["Trás"], label: "Defender" },
    { keys: ["S", "↓"], label: "Abaixar" },
  ],
  actions: [
    { keys: ["J"], label: "Soco" },
    { keys: ["K"], label: "Chute / Rasteira" },
    { keys: ["L"], label: "Xingar" },
    { keys: ["Espaço"], label: "Ultimate", isSuper: true },
    { keys: ["T"], label: "Rir" },
  ],
};

const GAMEPAD_CONTROLS: ControlHintGroups = {
  move: [
    { keys: ["D-Pad", "Stick"], label: "Mover" },
    { keys: ["←←", "→→"], label: "Dash" },
    { keys: ["A"], label: "Pular" },
    { keys: ["Trás"], label: "Defender" },
  ],
  actions: [
    { keys: ["X"], label: "Soco" },
    { keys: ["B"], label: "Chute" },
    { keys: ["Y"], label: "Xingar" },
    { keys: ["R1", "R2"], label: "Ultimate", isSuper: true },
    { keys: ["L1"], label: "Rir" },
  ],
};

export function getControlHints(mode: InputDeviceMode): ControlHintGroups {
  return mode === "gamepad" ? GAMEPAD_CONTROLS : KEYBOARD_CONTROLS;
}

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
    { keys: ["J+K"], label: "Agarrão" },
  ],
  actions: [
    { keys: ["J"], label: "Soco (→J)" },
    { keys: ["K"], label: "Chute (↓K)" },
    { keys: ["L"], label: "Especial (↓L)" },
    { keys: ["I"], label: "Único (U)" },
    { keys: ["O", "L+I"], label: "EX 50%" },
    { keys: ["Espaço"], label: "Ultimate", isSuper: true },
    { keys: ["T"], label: "Rir" },
  ],
};

const GAMEPAD_CONTROLS: ControlHintGroups = {
  move: [
    { keys: ["D-Pad", "Stick"], label: "Mover" },
    { keys: ["←←", "→→"], label: "Dash" },
    { keys: ["A"], label: "Pular" },
    { keys: ["X+B"], label: "Agarrão" },
  ],
  actions: [
    { keys: ["X"], label: "Soco" },
    { keys: ["B"], label: "Chute" },
    { keys: ["Y"], label: "Especial" },
    { keys: ["L1"], label: "Único (U)" },
    { keys: ["R2"], label: "EX 50%" },
    { keys: ["R1"], label: "Ultimate", isSuper: true },
    { keys: ["L2"], label: "Rir" },
  ],
};

const TOUCH_CONTROLS: ControlHintGroups = {
  move: [
    { keys: ["Analógico"], label: "Mover / Pular / Abaixar" },
    { keys: ["←←", "→→"], label: "Dash" },
    { keys: ["Agarrar"], label: "Agarrão" },
  ],
  actions: [
    { keys: ["Verde"], label: "Soco" },
    { keys: ["Azul"], label: "Chute" },
    { keys: ["Amarelo"], label: "Especial" },
    { keys: ["Ciano"], label: "Único (U)" },
    { keys: ["Vermelho"], label: "EX 50% / Ultimate", isSuper: true },
    { keys: ["Roxo"], label: "Rir" },
  ],
};

export function getControlHints(mode: InputDeviceMode): ControlHintGroups {
  if (mode === "gamepad") return GAMEPAD_CONTROLS;
  if (mode === "mobile") return TOUCH_CONTROLS;
  return KEYBOARD_CONTROLS;
}

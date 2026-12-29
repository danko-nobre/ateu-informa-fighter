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
    { keys: ["J"], label: "Soco (J·J·J / →J)" },
    { keys: ["K"], label: "Chute (K·K·K / ↓K)" },
    { keys: ["L"], label: "Especial (←/→/↓+L)" },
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
    { keys: ["X"], label: "Soco / Combos" },
    { keys: ["B"], label: "Chute / Rasteira" },
    { keys: ["Y"], label: "Especial (←/→/↓+Y)" },
    { keys: ["R1", "R2"], label: "Ultimate", isSuper: true },
    { keys: ["L1"], label: "Rir" },
  ],
};

const TOUCH_CONTROLS: ControlHintGroups = {
  move: [
    { keys: ["Analógico"], label: "Mover / Pular / Abaixar" },
    { keys: ["←←", "→→"], label: "Dash" },
    { keys: ["Verde+Azul"], label: "Agarrão" },
  ],
  actions: [
    { keys: ["Verde"], label: "Soco / Combos" },
    { keys: ["Azul"], label: "Chute / Rasteira" },
    { keys: ["Amarelo"], label: "Especial (←/→/↓)" },
    { keys: ["Vermelho"], label: "Ultimate", isSuper: true },
    { keys: ["Roxo"], label: "Rir / Provocar" },
  ],
};

export function getControlHints(mode: InputDeviceMode): ControlHintGroups {
  if (mode === "gamepad") return GAMEPAD_CONTROLS;
  if (mode === "mobile") return TOUCH_CONTROLS;
  return KEYBOARD_CONTROLS;
}

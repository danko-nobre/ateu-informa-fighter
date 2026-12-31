import { OPPONENTS } from "@ateu-informa-fighter/game/game/roster";
import type {
  FighterStateName,
  OpponentDefinition,
  SheetKey,
} from "@ateu-informa-fighter/game/game/types";

export type LabBackdrop = "dark" | "grid" | "training" | "kremlin";

export interface LabCharacterEntry {
  readonly id: SheetKey;
  readonly label: string;
  readonly isPlayer: boolean;
  readonly opp: OpponentDefinition | null;
}

export interface StateGroup {
  readonly title: string;
  readonly states: readonly FighterStateName[];
}

export interface SequenceStep {
  readonly state: FighterStateName;
  readonly durationTicks: number;
}

export interface SequencePreset {
  readonly id: string;
  readonly label: string;
  readonly steps: readonly SequenceStep[];
}

export const LAB_CHARACTERS: readonly LabCharacterEntry[] = [
  { id: "pedro", label: "PEDRO IVO", isPlayer: true, opp: null },
  { id: "pedro_evil", label: "PEDRO EVIL", isPlayer: true, opp: null },
  ...OPPONENTS.map((opp) => ({
    id: opp.id as SheetKey,
    label: opp.shortName,
    isPlayer: false,
    opp,
  })),
];

export const STATE_GROUPS: readonly StateGroup[] = [
  { title: "Base & Dash", states: ["idle", "walk", "jump", "crouch", "dash_forward", "dash_back"] },
  {
    title: "Defesa & Counter",
    states: ["block", "crouch_block", "counter_stance", "counter_punish"],
  },
  {
    title: "Combos & Normais",
    states: [
      "punch",
      "punch_2",
      "punch_3",
      "dash_punch",
      "overhead",
      "crouch_punch",
      "air_punch",
      "kick",
      "kick_2",
      "kick_3",
      "dash_kick",
      "crouch_kick",
      "jump_kick",
    ],
  },
  {
    title: "Agarrão & Especiais",
    states: [
      "grab_attempt",
      "grab_throw",
      "unique",
      "unique_alt",
      "special",
      "special_forward",
      "special_down",
      "super",
      "taunt",
    ],
  },
  { title: "Reações", states: ["hurt", "juggle", "wakeup", "ko", "win"] },
];

export const ALL_STATES: readonly FighterStateName[] = STATE_GROUPS.flatMap((g) => g.states);

export const SPEED_OPTIONS = [0.1, 0.25, 0.5, 1, 2] as const;
export const ZOOM_OPTIONS = [1, 1.5, 2] as const;

export const BACKDROP_OPTIONS: readonly { readonly id: LabBackdrop; readonly label: string }[] = [
  { id: "dark", label: "Escuro" },
  { id: "grid", label: "Grade" },
  { id: "training", label: "Sala Branca" },
  { id: "kremlin", label: "Praça Vermelha" },
];

export const SEQUENCE_PRESETS: readonly SequencePreset[] = [
  {
    id: "combat",
    label: "Combo J·J·J",
    steps: [
      { state: "idle", durationTicks: 24 },
      { state: "dash_forward", durationTicks: 14 },
      { state: "punch", durationTicks: 16 },
      { state: "punch_2", durationTicks: 19 },
      { state: "punch_3", durationTicks: 24 },
      { state: "special_forward", durationTicks: 28 },
      { state: "super", durationTicks: 40 },
    ],
  },
  {
    id: "defense_ko",
    label: "Defesa & K.O.",
    steps: [
      { state: "idle", durationTicks: 24 },
      { state: "block", durationTicks: 20 },
      { state: "crouch", durationTicks: 18 },
      { state: "crouch_block", durationTicks: 20 },
      { state: "hurt", durationTicks: 22 },
      { state: "ko", durationTicks: 48 },
    ],
  },
  {
    id: "air_low",
    label: "Pulo & Baixos",
    steps: [
      { state: "walk", durationTicks: 30 },
      { state: "jump", durationTicks: 18 },
      { state: "jump_kick", durationTicks: 24 },
      { state: "crouch_punch", durationTicks: 18 },
      { state: "crouch_kick", durationTicks: 24 },
      { state: "taunt", durationTicks: 36 },
    ],
  },
  {
    id: "all",
    label: "Todos",
    steps: ALL_STATES.map((state) => ({ state, durationTicks: 24 })),
  },
];

export function resolveSequenceStep(
  steps: readonly SequenceStep[],
  sequenceTick: number,
): { readonly stepIndex: number; readonly step: SequenceStep; readonly tickInStep: number } | null {
  if (steps.length === 0) return null;
  const total = steps.reduce((acc, s) => acc + Math.max(1, s.durationTicks), 0);
  const wrapped = ((sequenceTick % total) + total) % total;
  let cursor = 0;
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (!step) continue;
    const dur = Math.max(1, step.durationTicks);
    if (wrapped < cursor + dur) {
      return { stepIndex: i, step, tickInStep: wrapped - cursor };
    }
    cursor += dur;
  }
  const fallback = steps[0];
  return fallback ? { stepIndex: 0, step: fallback, tickInStep: 0 } : null;
}

import type { FighterStateName } from "./types";

export type MeleeAttackState = "punch" | "crouch_punch" | "kick" | "crouch_kick" | "jump_kick";

export interface MeleeFrameSpec {
  readonly duration: number;
  readonly activeStart: number;
  readonly activeEnd: number;
  readonly reach: number;
  readonly verticalTolerance: number;
  readonly damage: number;
  readonly knockX: number;
  readonly knockY: number;
  readonly isHeavy: boolean;
  readonly isLow: boolean;
}

export const MELEE_FRAME_DATA: Record<MeleeAttackState, MeleeFrameSpec> = {
  punch: {
    duration: 17,
    activeStart: 4,
    activeEnd: 11,
    reach: 102,
    verticalTolerance: 115,
    damage: 7,
    knockX: 5.5,
    knockY: 0,
    isHeavy: false,
    isLow: false,
  },
  crouch_punch: {
    duration: 15,
    activeStart: 4,
    activeEnd: 11,
    reach: 102,
    verticalTolerance: 115,
    damage: 7,
    knockX: 5.5,
    knockY: 0,
    isHeavy: false,
    isLow: true,
  },
  kick: {
    duration: 24,
    activeStart: 6,
    activeEnd: 16,
    reach: 122,
    verticalTolerance: 115,
    damage: 11,
    knockX: 9.5,
    knockY: -4.5,
    isHeavy: true,
    isLow: false,
  },
  crouch_kick: {
    duration: 24,
    activeStart: 6,
    activeEnd: 16,
    reach: 128,
    verticalTolerance: 115,
    damage: 10,
    knockX: 8.5,
    knockY: -7.5,
    isHeavy: true,
    isLow: true,
  },
  jump_kick: {
    duration: 24,
    activeStart: 6,
    activeEnd: 16,
    reach: 122,
    verticalTolerance: 115,
    damage: 11,
    knockX: 9.5,
    knockY: -4.5,
    isHeavy: true,
    isLow: false,
  },
};

export function getMeleeFrameSpec(state: FighterStateName): MeleeFrameSpec | null {
  if (
    state === "punch" ||
    state === "crouch_punch" ||
    state === "kick" ||
    state === "crouch_kick" ||
    state === "jump_kick"
  ) {
    return MELEE_FRAME_DATA[state];
  }
  return null;
}

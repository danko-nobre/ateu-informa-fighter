import type { Fighter, FighterArchetype, FighterStateName, SizeClass } from "./types";

export type MeleeAttackState = "punch" | "crouch_punch" | "kick" | "crouch_kick" | "jump_kick";

export interface SizeClassSpec {
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly durationMult: number;
  readonly startupOffset: number;
  readonly reachMult: number;
  readonly damageMult: number;
  readonly knockMult: number;
  readonly chipRatio: number;
  readonly jumpMult: number;
}

export const SIZE_CLASS_SPECS: Readonly<Record<SizeClass, SizeClassSpec>> = {
  small: {
    label: "PEQUENO",
    width: 78,
    height: 178,
    durationMult: 0.82,
    startupOffset: -1,
    reachMult: 0.9,
    damageMult: 0.78,
    knockMult: 0.82,
    chipRatio: 0.26,
    jumpMult: 1.06,
  },
  medium: {
    label: "MÉDIO",
    width: 92,
    height: 192,
    durationMult: 1,
    startupOffset: 0,
    reachMult: 1,
    damageMult: 1,
    knockMult: 1,
    chipRatio: 0.18,
    jumpMult: 1,
  },
  large: {
    label: "GRANDE",
    width: 110,
    height: 206,
    durationMult: 1.24,
    startupOffset: 3,
    reachMult: 1.18,
    damageMult: 1.35,
    knockMult: 1.28,
    chipRatio: 0.22,
    jumpMult: 0.9,
  },
};

export const ARCHETYPE_LABELS: Readonly<Record<FighterArchetype, string>> = {
  shoto: "SHOTO",
  rushdown: "GENTE RUIM",
  zoner: "ZONER",
  grappler: "TAPORRA",
  footsies: "RASTEIRO",
  mixup: "DOIDÃO",
  bait_punish: "BAITEIRO",
  pixie: "PENTELHO",
  trapper: "SACANA",
  big_body: "INSUPORTÁVEL",
  frouxo: "FROUXO",
};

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
  readonly isOverhead: boolean;
}

export const MELEE_FRAME_DATA: Record<MeleeAttackState, MeleeFrameSpec> = {
  punch: {
    duration: 17,
    activeStart: 4,
    activeEnd: 11,
    reach: 98,
    verticalTolerance: 115,
    damage: 7,
    knockX: 5.5,
    knockY: 0,
    isHeavy: false,
    isLow: false,
    isOverhead: false,
  },
  crouch_punch: {
    duration: 15,
    activeStart: 4,
    activeEnd: 11,
    reach: 98,
    verticalTolerance: 115,
    damage: 7,
    knockX: 5.5,
    knockY: 0,
    isHeavy: false,
    isLow: true,
    isOverhead: false,
  },
  kick: {
    duration: 24,
    activeStart: 6,
    activeEnd: 16,
    reach: 118,
    verticalTolerance: 115,
    damage: 11,
    knockX: 9.5,
    knockY: -4.5,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
  },
  crouch_kick: {
    duration: 24,
    activeStart: 6,
    activeEnd: 16,
    reach: 124,
    verticalTolerance: 115,
    damage: 10,
    knockX: 8.5,
    knockY: -7.5,
    isHeavy: true,
    isLow: true,
    isOverhead: false,
  },
  jump_kick: {
    duration: 24,
    activeStart: 6,
    activeEnd: 16,
    reach: 118,
    verticalTolerance: 115,
    damage: 11,
    knockX: 9.5,
    knockY: -4.5,
    isHeavy: true,
    isLow: false,
    isOverhead: true,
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

export interface CombatBox {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

const CROUCHING_STATES: readonly FighterStateName[] = [
  "crouch",
  "crouch_block",
  "crouch_punch",
  "crouch_kick",
];

const MELEE_HITBOX_BANDS: Readonly<
  Record<MeleeAttackState, { readonly centerY: number; readonly halfH: number }>
> = {
  punch: { centerY: -108, halfH: 36 },
  crouch_punch: { centerY: -64, halfH: 32 },
  kick: { centerY: -92, halfH: 44 },
  crouch_kick: { centerY: -32, halfH: 32 },
  jump_kick: { centerY: -68, halfH: 44 },
};

export function getFighterHurtbox(fighter: Readonly<Fighter>): CombatBox {
  const heightRatio =
    fighter.state === "ko" ? 0.35 : CROUCHING_STATES.includes(fighter.state) ? 0.74 : 1;
  const h = Math.round(fighter.h * heightRatio);
  const halfW = fighter.w * 0.5;
  return {
    left: fighter.x - halfW,
    right: fighter.x + halfW,
    top: fighter.y - h,
    bottom: fighter.y,
  };
}

export function getMeleeHitbox(
  fighter: Readonly<Fighter>,
  melee: Readonly<MeleeFrameSpec>,
): CombatBox {
  const attackState: MeleeAttackState =
    fighter.state === "crouch_punch" ||
    fighter.state === "kick" ||
    fighter.state === "crouch_kick" ||
    fighter.state === "jump_kick"
      ? fighter.state
      : "punch";
  const band = MELEE_HITBOX_BANDS[attackState];
  const x1 = fighter.x + fighter.facing * 8;
  const x2 = fighter.x + fighter.facing * melee.reach;
  return {
    left: Math.min(x1, x2),
    right: Math.max(x1, x2),
    top: fighter.y + band.centerY - band.halfH,
    bottom: fighter.y + band.centerY + band.halfH,
  };
}

export function boxesOverlap(a: Readonly<CombatBox>, b: Readonly<CombatBox>): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function getFighterMeleeSpec(
  fighter: Readonly<Fighter>,
  state: FighterStateName,
): MeleeFrameSpec | null {
  const base = getMeleeFrameSpec(state);
  if (!base) return null;
  const size = SIZE_CLASS_SPECS[fighter.sizeClass];
  const duration = Math.max(10, Math.round(base.duration * size.durationMult));
  const activeStart = Math.max(2, base.activeStart + size.startupOffset);
  const activeSpan = Math.max(
    4,
    Math.round((base.activeEnd - base.activeStart) * size.durationMult),
  );
  const activeEnd = Math.min(duration - 2, activeStart + activeSpan);
  return {
    duration,
    activeStart,
    activeEnd,
    reach: Math.round(base.reach * size.reachMult),
    verticalTolerance: Math.round(size.height * 0.78),
    damage: Math.max(4, Math.round(base.damage * size.damageMult)),
    knockX: Number((base.knockX * size.knockMult).toFixed(2)),
    knockY: Number((base.knockY * size.knockMult).toFixed(2)),
    isHeavy: base.isHeavy,
    isLow: base.isLow,
    isOverhead: base.isOverhead,
  };
}

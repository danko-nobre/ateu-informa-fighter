import type { Fighter, FighterArchetype, FighterStateName, SizeClass } from "./types";
import { getFighterVfxAnchor, type VfxAnchor, type VfxAnchorKey } from "./vfx-anchors";

export type MeleeAttackState =
  | "punch"
  | "punch_2"
  | "punch_3"
  | "dash_punch"
  | "overhead"
  | "crouch_punch"
  | "air_punch"
  | "kick"
  | "kick_2"
  | "kick_3"
  | "dash_kick"
  | "crouch_kick"
  | "jump_kick"
  | "counter_punish"
  | "unique"
  | "unique_alt"
  | "special_forward"
  | "special_down";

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
  readonly launches?: boolean;
  readonly hardKnockdown?: boolean;
  readonly wallBounce?: boolean;
  readonly antiAirInvuln?: boolean;
  readonly projectileArmor?: boolean;
  readonly vfxAnchorKey: Exclude<VfxAnchorKey, "special">;
}

export const MELEE_FRAME_DATA: Record<MeleeAttackState, MeleeFrameSpec> = {
  punch: {
    duration: 14,
    activeStart: 3,
    activeEnd: 8,
    reach: 88,
    verticalTolerance: 115,
    damage: 5,
    knockX: 4.0,
    knockY: 0,
    isHeavy: false,
    isLow: false,
    isOverhead: false,
    vfxAnchorKey: "punch",
  },
  punch_2: {
    duration: 17,
    activeStart: 4,
    activeEnd: 10,
    reach: 98,
    verticalTolerance: 115,
    damage: 7,
    knockX: 5.6,
    knockY: 0,
    isHeavy: false,
    isLow: false,
    isOverhead: false,
    vfxAnchorKey: "punch",
  },
  punch_3: {
    duration: 24,
    activeStart: 6,
    activeEnd: 14,
    reach: 110,
    verticalTolerance: 130,
    damage: 11,
    knockX: 5.4,
    knockY: -13.5,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
    launches: true,
    vfxAnchorKey: "uppercut",
  },
  dash_punch: {
    duration: 26,
    activeStart: 5,
    activeEnd: 13,
    reach: 126,
    verticalTolerance: 115,
    damage: 9,
    knockX: 8.4,
    knockY: -2.4,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
    vfxAnchorKey: "punch",
  },
  overhead: {
    duration: 26,
    activeStart: 10,
    activeEnd: 17,
    reach: 114,
    verticalTolerance: 120,
    damage: 12,
    knockX: 6.8,
    knockY: -4.5,
    isHeavy: true,
    isLow: false,
    isOverhead: true,
    projectileArmor: true,
    vfxAnchorKey: "overhead",
  },
  crouch_punch: {
    duration: 14,
    activeStart: 3,
    activeEnd: 10,
    reach: 96,
    verticalTolerance: 115,
    damage: 6,
    knockX: 4.2,
    knockY: 0,
    isHeavy: false,
    isLow: true,
    isOverhead: false,
    vfxAnchorKey: "crouch_punch",
  },
  air_punch: {
    duration: 18,
    activeStart: 3,
    activeEnd: 12,
    reach: 100,
    verticalTolerance: 115,
    damage: 7,
    knockX: 5.4,
    knockY: -3.5,
    isHeavy: false,
    isLow: false,
    isOverhead: true,
    vfxAnchorKey: "air_punch",
  },
  kick: {
    duration: 24,
    activeStart: 7,
    activeEnd: 15,
    reach: 124,
    verticalTolerance: 115,
    damage: 10,
    knockX: 8.2,
    knockY: -3.5,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
    vfxAnchorKey: "kick",
  },
  kick_2: {
    duration: 26,
    activeStart: 7,
    activeEnd: 16,
    reach: 132,
    verticalTolerance: 115,
    damage: 11,
    knockX: 11.2,
    knockY: -3.0,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
    vfxAnchorKey: "kick",
  },
  kick_3: {
    duration: 29,
    activeStart: 8,
    activeEnd: 17,
    reach: 142,
    verticalTolerance: 120,
    damage: 13,
    knockX: 13.0,
    knockY: -6.8,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
    wallBounce: true,
    vfxAnchorKey: "kick",
  },
  dash_kick: {
    duration: 34,
    activeStart: 7,
    activeEnd: 16,
    reach: 156,
    verticalTolerance: 120,
    damage: 13,
    knockX: 12.2,
    knockY: -6.5,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
    hardKnockdown: true,
    vfxAnchorKey: "kick",
  },
  crouch_kick: {
    duration: 24,
    activeStart: 6,
    activeEnd: 15,
    reach: 124,
    verticalTolerance: 115,
    damage: 10,
    knockX: 7.4,
    knockY: -8.5,
    isHeavy: true,
    isLow: true,
    isOverhead: false,
    hardKnockdown: true,
    vfxAnchorKey: "crouch_kick",
  },
  jump_kick: {
    duration: 24,
    activeStart: 5,
    activeEnd: 16,
    reach: 118,
    verticalTolerance: 115,
    damage: 11,
    knockX: 9.2,
    knockY: -4.5,
    isHeavy: true,
    isLow: false,
    isOverhead: true,
    vfxAnchorKey: "jump_kick",
  },
  counter_punish: {
    duration: 20,
    activeStart: 3,
    activeEnd: 12,
    reach: 124,
    verticalTolerance: 120,
    damage: 14,
    knockX: 11.2,
    knockY: -8.5,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
    vfxAnchorKey: "punch",
  },
  unique: {
    duration: 22,
    activeStart: 5,
    activeEnd: 14,
    reach: 118,
    verticalTolerance: 120,
    damage: 10,
    knockX: 6.8,
    knockY: -3.4,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
    vfxAnchorKey: "punch",
  },
  unique_alt: {
    duration: 24,
    activeStart: 6,
    activeEnd: 15,
    reach: 120,
    verticalTolerance: 120,
    damage: 11,
    knockX: 7.4,
    knockY: -4.2,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
    vfxAnchorKey: "punch",
  },
  special_forward: {
    duration: 28,
    activeStart: 7,
    activeEnd: 18,
    reach: 126,
    verticalTolerance: 120,
    damage: 13,
    knockX: 12.0,
    knockY: -5.8,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
    wallBounce: true,
    vfxAnchorKey: "punch",
  },
  special_down: {
    duration: 28,
    activeStart: 4,
    activeEnd: 14,
    reach: 108,
    verticalTolerance: 150,
    damage: 12,
    knockX: 5.2,
    knockY: -14.5,
    isHeavy: true,
    isLow: false,
    isOverhead: false,
    launches: true,
    antiAirInvuln: true,
    vfxAnchorKey: "uppercut",
  },
};

export function isMeleeAttackState(state: FighterStateName): state is MeleeAttackState {
  return Object.prototype.hasOwnProperty.call(MELEE_FRAME_DATA, state);
}

export function getMeleeFrameSpec(state: FighterStateName): MeleeFrameSpec | null {
  return isMeleeAttackState(state) ? MELEE_FRAME_DATA[state] : null;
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
  "wakeup",
];

const MELEE_HITBOX_HALF_H: Readonly<Record<Exclude<VfxAnchorKey, "special">, number>> = {
  punch: 36,
  uppercut: 46,
  overhead: 42,
  crouch_punch: 32,
  air_punch: 34,
  kick: 44,
  crouch_kick: 30,
  jump_kick: 44,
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
  anchorOverride?: Partial<VfxAnchor>,
): CombatBox {
  const anchorKey = melee.vfxAnchorKey;
  const anchor = getFighterVfxAnchor(fighter, anchorKey, anchorOverride);
  const isRising = fighter.state === "punch_3" || fighter.state === "special_down";
  const halfH = Math.round(MELEE_HITBOX_HALF_H[anchorKey] * anchor.scaleY * (isRising ? 1.45 : 1));
  const startOffset = 8 + anchor.offsetX;
  const span = Math.max(48, Math.round((melee.reach - 8) * anchor.scaleX));
  const x1 = fighter.x + fighter.facing * startOffset;
  const x2 = fighter.x + fighter.facing * (startOffset + span);
  const rawBottom = fighter.y + anchor.offsetY + halfH - (isRising ? 22 : 0);
  const bottom = Math.min(fighter.y, rawBottom);
  const top = bottom - halfH * 2;
  return {
    left: Math.min(x1, x2),
    right: Math.max(x1, x2),
    top,
    bottom,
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
  const isNandoOverhead = fighter.fighterId === "nando_duo" && state === "unique";
  const isUniqueLow =
    (fighter.fighterId === "nando_duo" && state === "unique_alt") ||
    (fighter.fighterId === "capitao_burnout" && state === "unique");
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
    isLow: base.isLow || isUniqueLow,
    isOverhead: base.isOverhead || isNandoOverhead,
    launches: base.launches,
    hardKnockdown: base.hardKnockdown,
    wallBounce: base.wallBounce,
    antiAirInvuln: base.antiAirInvuln,
    projectileArmor: base.projectileArmor,
    vfxAnchorKey: isNandoOverhead ? "overhead" : isUniqueLow ? "crouch_kick" : base.vfxAnchorKey,
  };
}

import type { GameEvent, OpponentId, PlayerId, SheetKey } from "../types";

export type BrawlerPhase = "intro" | "fight" | "perk" | "travel" | "won" | "lost";

export type BrawlerPerkId = "forca" | "vigor" | "recarga" | "especial";

export type BrawlerActorAnim =
  | "idle"
  | "walk"
  | "jump"
  | "jump_kick"
  | "punch"
  | "kick"
  | "special"
  | "super"
  | "hurt"
  | "ko";

export type BrawlerAttackKind = "melee" | "coin" | "note" | "sectario" | "slam" | "doll";

export type BrawlerProjectileKind = "word" | "coin" | "note" | "sectario";

export interface BrawlerPerkOption {
  readonly id: BrawlerPerkId;
  readonly title: string;
  readonly desc: string;
}

export interface BrawlerDialogueLine {
  readonly speaker: string;
  readonly text: string;
}

export interface BrawlerStageDef {
  readonly index: number;
  readonly name: string;
  readonly introText: string;
  readonly preDialogue: readonly BrawlerDialogueLine[];
  readonly clearText: string;
  readonly clearDialogue: readonly BrawlerDialogueLine[];
  readonly foes: readonly OpponentId[];
  readonly unlockLabel: string | null;
  readonly perks: readonly BrawlerPerkOption[];
}

export interface BrawlerEnemyConfig {
  readonly id: OpponentId;
  readonly name: string;
  readonly hp: number;
  readonly speed: number;
  readonly damage: number;
  readonly windTicks: number;
  readonly recoveryTicks: number;
  readonly range: number;
  readonly xp: number;
  readonly color: string;
  readonly drawSize: number;
  readonly boss?: boolean;
}

export interface BrawlerPlayerAction {
  readonly kind: "punch" | "kick" | "special" | "super" | "taunt";
  readonly durationTicks: number;
  readonly activeTick: number;
  readonly damage: number;
  readonly reach: number;
  readonly depth: number;
  readonly knockback: number;
  readonly radius: number;
  readonly energyCost: number;
  readonly anim: BrawlerActorAnim;
  tick: number;
  hasHit: boolean;
}

export interface BrawlerPlayer {
  id: PlayerId;
  x: number;
  y: number;
  z: number;
  vz: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  energy: number;
  anim: BrawlerActorAnim;
  invulnTicks: number;
  hurtTicks: number;
  attackLockTicks: number;
  specialCd: number;
  banCd: number;
  ultimateCd: number;
  combo: number;
  comboTicks: number;
  action: BrawlerPlayerAction | null;
}

export interface BrawlerEnemy {
  readonly id: OpponentId;
  readonly name: string;
  readonly color: string;
  readonly drawSize: number;
  readonly boss: boolean;
  readonly speed: number;
  readonly damage: number;
  readonly windTicks: number;
  readonly recoveryTicks: number;
  readonly range: number;
  readonly xp: number;
  x: number;
  y: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  anim: BrawlerActorAnim;
  mode: "seek" | "wind" | "strike" | "recover" | "dead";
  modeTicks: number;
  hurtTicks: number;
  deadTicks: number;
  knockVx: number;
  attackCount: number;
  attackKind: BrawlerAttackKind;
  aimY: number;
}

export interface BrawlerProjectile {
  readonly owner: "player" | "enemy";
  readonly kind: BrawlerProjectileKind;
  readonly damage: number;
  x: number;
  y: number;
  vx: number;
  lifeTicks: number;
}

export interface BrawlerParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lifeTicks: number;
  maxLifeTicks: number;
  color: string;
  size: number;
}

export interface BrawlerFloater {
  readonly text: string;
  readonly color: string;
  x: number;
  y: number;
  lifeTicks: number;
}

export interface BrawlerCheckpoint {
  readonly stageIndex: number;
  readonly unlocks: number;
  readonly perks: readonly BrawlerPerkId[];
  readonly xp: number;
  readonly kos: number;
}

export interface BrawlerAfterimage {
  readonly sheetKey: SheetKey;
  readonly anim: BrawlerActorAnim;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: 1 | -1;
  readonly drawSize: number;
  lifeTicks: number;
  readonly maxLifeTicks: number;
}

export interface BrawlerState {
  phase: BrawlerPhase;
  playerId: PlayerId;
  stageIndex: number;
  previousStageIndex: number;
  unlocks: number;
  perks: BrawlerPerkId[];
  xp: number;
  kos: number;
  cameraX: number;
  tick: number;
  hitstopTicks: number;
  shake: number;
  flashTicks: number;
  clearWaitTicks: number;
  noticeText: string;
  noticeTicks: number;
  bannerText: string;
  bannerTicks: number;
  player: BrawlerPlayer;
  enemies: BrawlerEnemy[];
  projectiles: BrawlerProjectile[];
  particles: BrawlerParticle[];
  afterimages: BrawlerAfterimage[];
  floaters: BrawlerFloater[];
  events: GameEvent[];
}

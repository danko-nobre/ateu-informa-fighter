export type OpponentId =
  | "velho_fascista"
  | "nando_duo"
  | "pavanaton"
  | "deputado_reels"
  | "brasao_armas"
  | "tijolo"
  | "chimarrao"
  | "f50"
  | "krupskaia"
  | "stalin_kawaii"
  | "capitao_burnout"
  | "crepe"
  | "gaiofato"
  | "pescador_mmt"
  | "grande_lider"
  | "stalin_vargas";

export type ArcadeChapterId =
  | "olavismo"
  | "oportunismo_direita"
  | "bolsonarismo"
  | "esquerdismo"
  | "covardismo"
  | "oportunismo_esquerda";

export interface ArcadeChapter {
  readonly id: ArcadeChapterId;
  readonly number: number;
  readonly title: string;
  readonly subtitle: string;
  readonly accent: string;
  readonly opponentIds: readonly OpponentId[];
}

export type PlayerId = "pedro" | "pedro_evil";

export type FighterId = PlayerId | OpponentId;

export type SheetKey = FighterId;

export type StageId = "olavismo" | "nile" | "esquerdismo" | "covardismo" | "kremlin" | "training";
export type StagePreference = "auto" | StageId;
export type Difficulty = "easy" | "normal" | "hard";
export type GameMode = "arcade" | "quick" | "brawler" | "training";
export type TrainingDummyMode = "stand" | "guard" | "crouch_guard" | "jump";
export type InputDeviceMode = "desktop" | "mobile" | "gamepad";
export type SizeClass = "small" | "medium" | "large";
export type FighterArchetype =
  | "shoto"
  | "rushdown"
  | "zoner"
  | "grappler"
  | "footsies"
  | "mixup"
  | "bait_punish"
  | "pixie"
  | "trapper"
  | "big_body"
  | "frouxo";

export type GamePhase =
  | "menu"
  | "tower"
  | "brawler"
  | "intro"
  | "fight"
  | "wo_cutscene"
  | "round_end"
  | "match_end";

export type FighterSide = "p1" | "p2";

export type FighterStateName =
  | "idle"
  | "walk"
  | "jump"
  | "crouch"
  | "block"
  | "crouch_block"
  | "dash_forward"
  | "dash_back"
  | "roll"
  | "dash_punch"
  | "dash_kick"
  | "punch"
  | "punch_2"
  | "punch_3"
  | "overhead"
  | "crouch_punch"
  | "air_punch"
  | "kick"
  | "kick_2"
  | "kick_3"
  | "crouch_kick"
  | "jump_kick"
  | "grab_attempt"
  | "grab_throw"
  | "clinch_hold"
  | "grabbed"
  | "counter_stance"
  | "counter_punish"
  | "unique"
  | "unique_alt"
  | "special"
  | "special_forward"
  | "special_down"
  | "super"
  | "taunt"
  | "hurt"
  | "juggle"
  | "wakeup"
  | "ko"
  | "win";

export type ActionType =
  | "punch"
  | "kick"
  | "grab"
  | "special"
  | "unique"
  | "ex"
  | "super"
  | "taunt";

export type SpecialDirection = "neutral" | "forward" | "back" | "down" | "air";

type SpecialType =
  | "jet"
  | "mate_boil"
  | "f50_missiles"
  | "walltext"
  | "ratio"
  | "lecture"
  | "pipe_smoke"
  | "fake_mustang"
  | "golden_coin"
  | "reels_poop"
  | "templar_lore"
  | "crepe_tactic"
  | "pikachu_shock"
  | "mmt_fishing"
  | "sectario_wave"
  | "siberia";

export type ProjectileKind =
  | "rant"
  | "book"
  | "hmissile"
  | "missile"
  | "sectario"
  | "ice"
  | "ban"
  | "guitar_note"
  | "shopee_box"
  | "mustang_part"
  | "mega_wave"
  | "cancel_tweet"
  | "rgb_keyboard"
  | "ratio_spam"
  | "templar_tome"
  | "crepe_scroll"
  | "shock_bolt"
  | "scorpion_hook"
  | "bobber_trap"
  | "pelegao_fish"
  | "mate_splash"
  | "backstab_knife"
  | "clarity_bolt"
  | "golden_frog"
  | "poop"
  | SpecialType;

export type SfxId =
  | "whiff"
  | "hitLight"
  | "hitHeavy"
  | "block"
  | "bleep"
  | "special"
  | "superFlash"
  | "thunder"
  | "flex"
  | "jet"
  | "jump"
  | "ko"
  | "roundStart"
  | "towerStep"
  | "win"
  | "hyperCutin"
  | "squawk"
  | "crack";

export type VoiceId =
  | "intro_capitao_burnout_1"
  | "intro_chimarrao_1"
  | "intro_chimarrao_2"
  | "intro_crepe_1"
  | "intro_f50_1"
  | "intro_gaiofato_1"
  | "intro_gaiofato_2"
  | "intro_grande_lider_1"
  | "intro_krupskaia_1"
  | "intro_krupskaia_2"
  | "intro_nando_duo_1"
  | "intro_nando_duo_2"
  | "intro_pavanaton_1"
  | "intro_pescador_mmt_1"
  | "intro_pescador_mmt_2"
  | "intro_pescador_mmt_3"
  | "intro_pescador_mmt_4"
  | "intro_pescador_mmt_5"
  | "intro_stalin_kawaii_1"
  | "intro_stalin_kawaii_2"
  | "intro_stalin_vargas_1"
  | "intro_stalin_vargas_2"
  | "intro_stalin_vargas_3"
  | "intro_tijolo_1"
  | "intro_velho_fascista_1"
  | "intro_velho_fascista_2"
  | "select_brasao"
  | "select_cap_burnout"
  | "select_chimarrao"
  | "select_crepe"
  | "select_dep_reels"
  | "select_f50"
  | "select_grande_lider"
  | "select_grande_lider_2"
  | "select_grande_lider_3"
  | "select_grande_lider_4"
  | "select_grande_lider_5"
  | "select_grande_lider_6"
  | "select_krupskaia"
  | "select_nando"
  | "select_pavanaton"
  | "select_pescador_mmt"
  | "select_pikachu"
  | "select_stalin_kawaii"
  | "select_stalin_vargas"
  | "select_stalin_vargas_2"
  | "select_tijolo"
  | "select_velho_fascista"
  | "round_um"
  | "lutem"
  | "wo_sectario"
  | "taunt_camisa"
  | "super_pedro"
  | "ko_pedro"
  | "ko_derrota"
  | "pedro_calma"
  | "pedro_vtnc"
  | "pedro_seu_cretino"
  | "pedro_anime"
  | "pedro_dce"
  | "pedro_livro"
  | "pedro_merda"
  | "pedro_puta"
  | "pedro_puta_youtuber"
  | "pedro_esfaquear"
  | "pedro_cinico"
  | "pedro_cadela"
  | "pedro_beijo_alegre"
  | "pedro_beijo_entediado"
  | "pedro_taunt"
  | "pedro_banido"
  | "pedro_dourado_ahhhh"
  | "pedro_dourado_clareza"
  | "pedro_suruba"
  | "pedro_evil_aposta"
  | "pedro_evil_aposta_2"
  | "pedro_evil_aposta_3"
  | "pedro_evil_bolinha"
  | "pedro_evil_bruno"
  | "pedro_evil_calma_cacete"
  | "pedro_evil_calma_caralho"
  | "pedro_evil_campones_digital"
  | "pedro_evil_celular"
  | "pedro_evil_cinco_minutos"
  | "pedro_evil_escritorio"
  | "pedro_evil_financiamento"
  | "pedro_evil_pai"
  | "pedro_evil_pai_2"
  | "pedro_evil_rabo_peludo"
  | "pedro_evil_raciocinio"
  | "pedro_evil_risada";

export type Rng = () => number;

export interface DirectionalInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

export interface ChatAuthor {
  name: string;
  color: string;
}

export interface ChatMessage {
  id: number;
  author: ChatAuthor;
  text: string;
}

export interface OpponentDefinition {
  readonly id: OpponentId;
  readonly name: string;
  readonly shortName: string;
  readonly handle: string;
  readonly stage: StageId;
  readonly color: string;
  readonly hp: number;
  readonly speed: number;
  readonly aggr: number;
  readonly sizeClass: SizeClass;
  readonly archetype: FighterArchetype;
  readonly specialName: string;
  readonly specialType: SpecialType;
  readonly projText: string;
  readonly taunts: readonly string[];
  readonly winQuote: string;
  readonly pedroWinQuote: string;
}

export interface PlayerDefinition {
  readonly id: PlayerId;
  readonly name: string;
  readonly shortName: string;
  readonly title: string;
  readonly color: string;
  readonly specialName: string;
  readonly ultimateName: string;
  readonly unlockHint: string | null;
}

export interface PedroRant {
  readonly text: string;
  readonly voice: VoiceId;
  readonly orb: string;
}

export interface Fighter {
  readonly side: FighterSide;
  readonly isPlayer: boolean;
  readonly fighterId: FighterId;
  readonly playerId: PlayerId;
  readonly opp: OpponentDefinition | null;
  readonly name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  readonly w: number;
  readonly h: number;
  readonly sizeClass: SizeClass;
  readonly archetype: FighterArchetype;
  hp: number;
  displayHp: number;
  readonly maxHp: number;
  meter: number;
  state: FighterStateName;
  stateTimer: number;
  stateDur: number;
  hasHit: boolean;
  specialCooldown: number;
  uniqueCooldown: number;
  tauntCooldown: number;
  tauntMeterPending: number;
  tauntFuryPending: number;
  comboCount: number;
  comboTimer: number;
  comboProration: number;
  invuln: number;
  aiTimer: number;
  frozenTimer: number;
  furyTimer: number;
  dashTimer: number;
  dashCooldown: number;
  lastTapDir: -1 | 0 | 1;
  lastTapTick: number;
  prevLeft: boolean;
  prevRight: boolean;
  prevUp: boolean;
  airJumpsLeft: number;
  throwKind: "forward" | "back" | "air" | "clinch";
  groundBouncePending: boolean;
  groundBounceUsed: boolean;
  renderAngle: number;
  armorHits: number;
  armorFlash: number;
  exFlash: number;
  counterWindow: number;
  counterTriggered: boolean;
  juggleCount: number;
  chainCount: number;
  usedReverseBeat: boolean;
  airDashUsed: boolean;
  shockCharged: boolean;
  recentPunchTick: number;
  recentKickTick: number;
  recentSpecialTick: number;
  recentUniqueTick: number;
  pressureHits: number;
  pressureTimer: number;
  guardHoldTimer: number;
  grabTechTimer: number;
  hardKnockdownPending: boolean;
  hookPullTargetX: number | null;
  landingSquash: number;
}

export interface Projectile {
  owner: FighterSide;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity?: number;
  drag?: number;
  waveAmp?: number;
  waveFreq?: number;
  baseY?: number;
  age?: number;
  drainMeter?: number;
  drainLabel?: string;
  drainColor?: string;
  shatterOnHit?: boolean;
  bouncesLeft?: number;
  isSuper?: boolean;
  isHook?: boolean;
  hookReturning?: boolean;
  trapGround?: boolean;
  trapArmed?: boolean;
  smokeTrap?: boolean;
  matePuddle?: boolean;
  boomerang?: boolean;
  boomerangReturned?: boolean;
  destroyProjectiles?: boolean;
  exBoost?: boolean;
  w: number;
  h: number;
  dmg: number;
  text: string;
  kind: ProjectileKind;
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export type HitBurstKind = "light" | "heavy" | "block";

export interface HitBurst {
  x: number;
  y: number;
  kind: HitBurstKind;
  facing: 1 | -1;
  owner?: FighterSide;
  life: number;
  maxLife: number;
}

export interface Afterimage {
  sheetKey: SheetKey;
  sheet?: "base" | "extra";
  frameIdx: number;
  fallbackIdx: number;
  flipX?: boolean;
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
  maxLife: number;
}

export interface JetEntity {
  owner: FighterSide;
  x: number;
  y: number;
  vx: number;
  dropped: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export type SpeechTarget = FighterSide | "cameo" | "cockatoo" | "f50";

export interface SpeechBubble {
  target: SpeechTarget;
  text: string;
  color: string;
  bg: string;
  life: number;
  maxLife: number;
}

export interface TelegraphLine {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  color: string;
  timer: number;
  maxTimer: number;
}

export interface BurnoutGagEntity {
  owner: FighterSide;
  x: number;
  y: number;
  facing: 1 | -1;
  timer: number;
  maxTimer: number;
  stabbed: boolean;
}

export interface CameoLider {
  x: number;
  y: number;
  targetY: number;
  facing: 1 | -1;
  yelled: boolean;
}

export type SuperCutinPayload =
  | { kind: "pedro_ban" }
  | { kind: "pedro_evil_frog" }
  | { kind: "pedro_evil_raging_frog" }
  | { kind: "tijolo_cockatoo" }
  | { kind: "chimarrao_super" }
  | { kind: "f50_barrage" }
  | { kind: "velho_fascista_super" }
  | { kind: "nando_duo_super" }
  | { kind: "pavanaton_super" }
  | { kind: "deputado_reels_super" }
  | { kind: "brasao_history" }
  | { kind: "crepe_super" }
  | { kind: "gaiofato_super" }
  | { kind: "pescador_super" }
  | { kind: "capitao_burnout_super" }
  | { kind: "lider_stampede" }
  | { kind: "lider_crack" }
  | { kind: "stalin_vargas_plan" }
  | { kind: "stalin_kawaii_super" }
  | { kind: "cancel_thread" };

export interface SuperCutin {
  fighterSide: FighterSide;
  sheetKey: SheetKey;
  title: string;
  subtitle: string;
  color: string;
  timer: number;
  maxTimer: number;
  payload: SuperCutinPayload;
}

export interface CockatooEntity {
  owner: FighterSide;
  x: number;
  y: number;
  vx: number;
  shout: string;
  hasHit: boolean;
  dmg?: number;
  isSuper?: boolean;
}

export interface StampedeEntity {
  owner: FighterSide;
  sheetKey: SheetKey;
  x: number;
  y: number;
  vx: number;
  hasHit: boolean;
  isSuper?: boolean;
}

export interface ScreenCrack {
  owner: FighterSide;
  targetSide: FighterSide;
  timer: number;
  qteTimer: number;
  qteHits: number;
  qteNeeded: number;
  resolved: boolean;
  invertedTimer: number;
}

export interface VortexEntity {
  owner: FighterSide;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  hitTick: number;
}

export interface ShockwaveEntity {
  owner: FighterSide;
  x: number;
  y: number;
  r: number;
  maxR: number;
  hasHit: boolean;
  telegraph?: number;
  maxTelegraph?: number;
  color?: string;
  dmg?: number;
  drainMeter?: number;
  drainLabel?: string;
  drainColor?: string;
  isSuper?: boolean;
}

export interface ConspiracyTendril {
  x: number;
  delay: number;
  telegraph: number;
  active: number;
  hasHit: boolean;
  label: string;
}

export interface ConspiracyWebEntity {
  owner: FighterSide;
  timer: number;
  maxTimer: number;
  tendrils: ConspiracyTendril[];
}

export interface HistoryRewriteEntity {
  owner: FighterSide;
  timer: number;
  maxTimer: number;
}

export interface PodiumRantEntity {
  owner: FighterSide;
  x: number;
  y: number;
  facing: 1 | -1;
  timer: number;
  maxTimer: number;
}

export type GoldenFrogStateName =
  | "idle"
  | "hop_windup"
  | "hop"
  | "land"
  | "tongue_windup"
  | "tongue_strike"
  | "croak";

export interface GoldenFrogEntity {
  owner: FighterSide;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  state: GoldenFrogStateName;
  stateTimer: number;
  stateDur: number;
  meter: number;
  notifiedFull: boolean;
  tongueCooldown: number;
  tongueLength: number;
  tongueMaxLength: number;
  tongueTargetY: number;
  hasHit: boolean;
}

export type RagingFrogPhase = "dash" | "blackout" | "finish";

export interface RagingFrogHitFlash {
  readonly x: number;
  readonly y: number;
  readonly age: number;
  readonly kanji: string;
}

export interface RagingFrogEntity {
  owner: FighterSide;
  phase: RagingFrogPhase;
  timer: number;
  maxTimer: number;
  startX: number;
  x: number;
  y: number;
  facing: 1 | -1;
  hitFlashes: RagingFrogHitFlash[];
}

export interface TankEntity {
  owner: FighterSide;
  x: number;
  y: number;
  vx: number;
  hasHit: boolean;
  isSuper?: boolean;
}

export type ScheduledAction =
  | { kind: "pedro_intro_reply" }
  | { kind: "stalin_vargas_shockwave"; owner: FighterSide }
  | { kind: "execute_special"; owner: FighterSide }
  | { kind: "spawn_telegraph"; telegraph: TelegraphLine }
  | { kind: "spawn_projectile"; projectile: Projectile; sfx?: SfxId }
  | { kind: "spawn_stampede"; entry: StampedeEntity }
  | { kind: "spawn_tank"; entry: TankEntity }
  | { kind: "spawn_jet"; entry: JetEntity }
  | { kind: "spawn_cockatoo"; entry: CockatooEntity }
  | { kind: "emit_chat"; text: string; author: ChatAuthor };

interface ScheduledTask {
  ticksLeft: number;
  onlyDuringFight: boolean;
  action: ScheduledAction;
}

export interface MatchResultSummary {
  playerWon: boolean;
  badge: string;
  title: string;
  speaker: string;
  quote: string;
  canAdvanceTower: boolean;
  unlockedEvilPedro?: boolean;
}

export type GameEvent =
  | { type: "sfx"; id: SfxId }
  | { type: "voice"; id: VoiceId }
  | { type: "voice_stop" }
  | { type: "chat"; text: string; author?: ChatAuthor }
  | { type: "match_result"; result: MatchResultSummary };

export interface GameState {
  gameMode: GameMode;
  trainingDummyMode: TrainingDummyMode;
  trainingIdleTicks: number;
  difficulty: Difficulty;
  playerId: PlayerId;
  p1FighterId: FighterId;
  p2FighterId: FighterId;
  stagePreference: StagePreference;
  selectedOppIndex: number;
  currentOppIndex: number;
  phase: GamePhase;
  phaseTimer: number;
  roundNum: number;
  roundTime: number;
  roundTimeAcc: number;
  p1Wins: number;
  p2Wins: number;
  hitstop: number;
  shake: number;
  superFlash: number;
  cameraX: number;
  tick: number;
  announcerText: string;
  announcerSubtitle: string;
  announcerTimer: number;
  introWaitingForPlayer: boolean;
  roundFade: number;
  tideTimer: number;
  fightElapsed: number;
  burnoutWOTriggered: boolean;
  lastWinWasWO: boolean;
  cameoLider: CameoLider | null;
  burnoutGag: BurnoutGagEntity | null;
  goldenFrog: GoldenFrogEntity | null;
  ragingFrog: RagingFrogEntity | null;
  telegraphs: TelegraphLine[];
  superCutin: SuperCutin | null;
  cockatoos: CockatooEntity[];
  stampede: StampedeEntity[];
  screenCrack: ScreenCrack | null;
  conspiracyWeb: ConspiracyWebEntity | null;
  historyRewrite: HistoryRewriteEntity | null;
  podiumRant: PodiumRantEntity | null;
  vortex: VortexEntity | null;
  shockwaves: ShockwaveEntity[];
  tanks: TankEntity[];
  p1: Fighter;
  p2: Fighter;
  projectiles: Projectile[];
  particles: Particle[];
  hitBursts: HitBurst[];
  afterimages: Afterimage[];
  jets: JetEntity[];
  floatingTexts: FloatingText[];
  speechBubbles: SpeechBubble[];
  scheduled: ScheduledTask[];
  events: GameEvent[];
  lastResult: MatchResultSummary | null;
}

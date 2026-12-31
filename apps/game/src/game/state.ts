import { getFighterSheetKey, getFighterSpriteFrame } from "./animation";
import {
  ARENA_WIDTH,
  DIFFICULTY_HP_MULT,
  GROUND_Y,
  INITIAL_CAMERA_X,
  INITIAL_ROUND_TIME,
  OPPONENT_START_X,
  PLAYER_START_X,
  STAGE_WIDTH,
} from "./constants";
import { SIZE_CLASS_SPECS } from "./frame-data";
import { getFighterProfile, getOpponentByIndex } from "./roster";
import type {
  Difficulty,
  Fighter,
  FighterId,
  FighterSide,
  GameState,
  HitBurstKind,
  OpponentDefinition,
  PlayerId,
  Projectile,
  Rng,
  ScheduledAction,
  SfxId,
  SpeechTarget,
  TelegraphLine,
} from "./types";

export function createFighter(
  isPlayer: boolean,
  difficulty: Difficulty,
  oppData: OpponentDefinition | null = null,
  fighterIdOverride: FighterId = "pedro",
): Fighter {
  const fighterId: FighterId = isPlayer ? fighterIdOverride : (oppData?.id ?? fighterIdOverride);
  const profile = getFighterProfile(fighterId);
  const hpMult = isPlayer ? 1 : DIFFICULTY_HP_MULT[difficulty];
  const baseHp = isPlayer ? profile.playableHp : (oppData?.hp ?? profile.playableHp);
  const maxHp = Math.round(baseHp * hpMult);
  const sizeClass = profile.sizeClass;
  const archetype = profile.archetype;
  const sizeSpec = SIZE_CLASS_SPECS[sizeClass];
  const playerId: PlayerId = fighterId === "pedro_evil" ? "pedro_evil" : "pedro";
  return {
    side: isPlayer ? "p1" : "p2",
    isPlayer,
    fighterId,
    playerId,
    opp: oppData,
    name: profile.shortName,
    x: isPlayer ? PLAYER_START_X : OPPONENT_START_X,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: isPlayer ? 1 : -1,
    w: sizeSpec.width,
    h: sizeSpec.height,
    sizeClass,
    archetype,
    hp: maxHp,
    displayHp: maxHp,
    maxHp,
    meter: 0,
    state: "idle",
    stateTimer: 0,
    stateDur: 0,
    hasHit: false,
    specialCooldown: 0,
    uniqueCooldown: 0,
    tauntCooldown: 90,
    tauntMeterPending: 0,
    tauntFuryPending: 0,
    comboCount: 0,
    comboTimer: 0,
    comboProration: 1,
    invuln: 0,
    aiTimer: 22,
    frozenTimer: 0,
    furyTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    lastTapDir: 0,
    lastTapTick: -30,
    prevLeft: false,
    prevRight: false,
    prevUp: false,
    airJumpsLeft: 0,
    throwKind: "forward",
    groundBouncePending: false,
    groundBounceUsed: false,
    renderAngle: 0,
    armorHits: 0,
    armorFlash: 0,
    exFlash: 0,
    counterWindow: 0,
    counterTriggered: false,
    juggleCount: 0,
    chainCount: 0,
    usedReverseBeat: false,
    airDashUsed: false,
    shockCharged: false,
    recentPunchTick: -20,
    recentKickTick: -20,
    recentSpecialTick: -20,
    recentUniqueTick: -20,
    pressureHits: 0,
    pressureTimer: 0,
    guardHoldTimer: 0,
    grabTechTimer: 0,
    hardKnockdownPending: false,
    hookPullTargetX: null,
    landingSquash: 0,
  };
}

export function createGameState(): GameState {
  const firstOpp = getOpponentByIndex(0);
  return {
    gameMode: "arcade",
    trainingDummyMode: "stand",
    trainingIdleTicks: 0,
    difficulty: "normal",
    playerId: "pedro",
    p1FighterId: "pedro",
    p2FighterId: firstOpp.id,
    stagePreference: "auto",
    selectedOppIndex: 0,
    currentOppIndex: 0,
    phase: "menu",
    phaseTimer: 0,
    roundNum: 1,
    roundTime: INITIAL_ROUND_TIME,
    roundTimeAcc: 0,
    p1Wins: 0,
    p2Wins: 0,
    hitstop: 0,
    shake: 0,
    superFlash: 0,
    cameraX: INITIAL_CAMERA_X,
    tick: 0,
    announcerText: "",
    announcerSubtitle: "",
    announcerTimer: 0,
    introWaitingForPlayer: false,
    roundFade: 0,
    tideTimer: 0,
    fightElapsed: 0,
    burnoutWOTriggered: false,
    lastWinWasWO: false,
    cameoLider: null,
    burnoutGag: null,
    goldenFrog: null,
    ragingFrog: null,
    telegraphs: [],
    superCutin: null,
    cockatoos: [],
    stampede: [],
    screenCrack: null,
    conspiracyWeb: null,
    historyRewrite: null,
    podiumRant: null,
    vortex: null,
    shockwaves: [],
    tanks: [],
    p1: createFighter(true, "normal", null),
    p2: createFighter(false, "normal", firstOpp),
    projectiles: [],
    particles: [],
    hitBursts: [],
    afterimages: [],
    jets: [],
    floatingTexts: [],
    speechBubbles: [],
    scheduled: [],
    events: [],
    lastResult: null,
  };
}

export function getFighterBySide(state: GameState, side: FighterSide): Fighter {
  return side === "p1" ? state.p1 : state.p2;
}

export function getOpponentFighter(state: GameState, side: FighterSide): Fighter {
  return side === "p1" ? state.p2 : state.p1;
}

function speechSlot(target: SpeechTarget): "left" | "right_main" | "right_guest" {
  if (target === "p1") return "left";
  if (target === "p2") return "right_main";
  return "right_guest";
}

export function addSpeech(
  state: GameState,
  target: SpeechTarget,
  text: string,
  color = "#fff",
  bg = "#111",
  life = 95,
): void {
  const slot = speechSlot(target);
  state.speechBubbles = state.speechBubbles.filter((b) => speechSlot(b.target) !== slot);
  state.speechBubbles.push({ target, text, color, bg, life, maxLife: life });
}

export function spawnParticles(
  state: GameState,
  rng: Rng,
  x: number,
  y: number,
  color: string,
  count = 12,
  speed = 5.5,
): void {
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const spd = 1.5 + rng() * speed;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 1.5,
      size: 3 + rng() * 5,
      color,
      life: 16 + rng() * 14,
      maxLife: 30,
    });
  }
}

export function spawnHitBurst(
  state: GameState,
  x: number,
  y: number,
  kind: HitBurstKind,
  facing: 1 | -1,
  owner?: FighterSide,
): void {
  const maxLife = kind === "heavy" ? 15 : 11;
  state.hitBursts.push({ x, y, kind, facing, owner, life: maxLife, maxLife });
}

export function addFloatingText(
  state: GameState,
  x: number,
  y: number,
  text: string,
  color = "#facc15",
  size = 20,
): void {
  state.floatingTexts.push({ x, y, text, color, size, life: 54, maxLife: 54 });
}

export function spawnAfterimage(state: GameState, fighter: Readonly<Fighter>): void {
  const frame = getFighterSpriteFrame(fighter, state.tick);
  state.afterimages.push({
    sheetKey: getFighterSheetKey(fighter),
    sheet: frame.sheet,
    frameIdx: frame.index,
    fallbackIdx: frame.fallbackIndex,
    flipX: frame.flipX,
    x: fighter.x,
    y: fighter.y,
    facing: fighter.facing,
    life: 10,
    maxLife: 10,
  });
}

export function scheduleAction(
  state: GameState,
  ticksLeft: number,
  action: ScheduledAction,
  onlyDuringFight = true,
): void {
  state.scheduled.push({ ticksLeft, onlyDuringFight, action });
}

export function spawnTelegraph(
  state: GameState,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  duration: number,
  color = "#ef4444",
): void {
  state.telegraphs.push({
    startX,
    startY,
    targetX,
    targetY,
    color,
    timer: duration,
    maxTimer: duration,
  });
}

export function scheduleTelegraphedProjectile(
  state: GameState,
  delayTicks: number,
  leadTicks: number,
  projectile: Projectile,
  color: string,
  sfx?: SfxId,
): void {
  const viewLeft = state.cameraX;
  const viewRight = state.cameraX + ARENA_WIDTH;
  const startX = Math.max(viewLeft + 14, Math.min(viewRight - 14, projectile.x));
  const startY = Math.max(18, Math.min(GROUND_Y - 18, projectile.y));
  const falling = projectile.vy > 0;
  const targetX = falling
    ? Math.max(
        28,
        Math.min(
          STAGE_WIDTH - 28,
          projectile.x + projectile.vx * ((GROUND_Y - 36 - projectile.y) / projectile.vy),
        ),
      )
    : projectile.vx >= 0
      ? viewRight - 28
      : viewLeft + 28;
  const targetY = falling ? GROUND_Y - 36 : startY;
  const telegraph: TelegraphLine = {
    startX,
    startY,
    targetX,
    targetY,
    color,
    timer: leadTicks,
    maxTimer: leadTicks,
  };
  if (delayTicks <= 0) {
    state.telegraphs.push(telegraph);
  } else {
    scheduleAction(state, delayTicks, { kind: "spawn_telegraph", telegraph });
  }
  scheduleAction(state, delayTicks + leadTicks, {
    kind: "spawn_projectile",
    projectile,
    sfx,
  });
}

export function scheduleLaneTelegraph(
  state: GameState,
  delayTicks: number,
  leadTicks: number,
  fromRight: boolean,
  y: number,
  color: string,
  action: ScheduledAction,
): void {
  const viewLeft = state.cameraX;
  const viewRight = state.cameraX + ARENA_WIDTH;
  const telegraph: TelegraphLine = {
    startX: fromRight ? viewRight - 14 : viewLeft + 14,
    startY: y,
    targetX: fromRight ? viewLeft + 36 : viewRight - 36,
    targetY: y,
    color,
    timer: leadTicks,
    maxTimer: leadTicks,
  };
  if (delayTicks <= 0) {
    state.telegraphs.push(telegraph);
  } else {
    scheduleAction(state, delayTicks, { kind: "spawn_telegraph", telegraph });
  }
  scheduleAction(state, delayTicks + leadTicks, action);
}

export function pickRandom<T>(items: readonly T[], rng: Rng): T {
  const idx = Math.min(items.length - 1, Math.floor(rng() * items.length));
  const item = items[idx];
  if (item === undefined) {
    throw new RangeError("Cannot pick from an empty array");
  }
  return item;
}

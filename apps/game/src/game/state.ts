import {
  DIFFICULTY_HP_MULT,
  FIGHTER_HEIGHT,
  FIGHTER_WIDTH,
  GROUND_Y,
  INITIAL_ROUND_TIME,
  OPPONENT_START_X,
  PLAYER_MAX_HP,
  PLAYER_START_X,
} from "./constants";
import { getOpponentByIndex } from "./roster";
import type {
  Difficulty,
  Fighter,
  FighterSide,
  GameState,
  OpponentDefinition,
  Rng,
  ScheduledAction,
  SheetKey,
} from "./types";

export function getFighterFrameIndex(fighter: Readonly<Fighter>, tick: number): number {
  if (fighter.isPlayer) {
    switch (fighter.state) {
      case "idle":
        return 0;
      case "walk": {
        const seq = [1, 2, 3, 2] as const;
        return seq[Math.floor(tick / 6) % 4] ?? 0;
      }
      case "block":
        return 4;
      case "crouch":
      case "crouch_block":
        return 5;
      case "crouch_punch":
        return 6;
      case "crouch_kick":
        return 7;
      case "punch":
        return 8;
      case "kick":
        return 9;
      case "jump":
        return 1;
      case "jump_kick":
        return 10;
      case "special":
        return 11;
      case "super":
        return 12;
      case "hurt":
        return 13;
      case "ko":
        return 14;
      case "win":
      case "taunt":
        return 15;
    }
  }

  const oppId = fighter.opp?.id;
  if (oppId === "grande_lider" || oppId === "stalin_vargas") {
    switch (fighter.state) {
      case "idle":
      case "crouch":
      case "block":
      case "crouch_block":
        return 0;
      case "walk":
        return Math.floor(tick / 7) % 2;
      case "jump":
      case "jump_kick":
      case "kick":
      case "crouch_kick":
        return 3;
      case "punch":
      case "crouch_punch":
        return 2;
      case "special":
      case "super":
        return 4;
      case "taunt":
      case "win":
        return 5;
      case "hurt":
        return 6;
      case "ko":
        return 7;
    }
  }

  switch (fighter.state) {
    case "idle":
      return 0;
    case "walk":
      return Math.floor(tick / 7) % 2;
    case "jump":
    case "jump_kick":
    case "kick":
    case "crouch_kick":
      return 3;
    case "crouch":
    case "block":
    case "crouch_block":
      return 5;
    case "punch":
    case "crouch_punch":
      return 2;
    case "special":
    case "super":
    case "win":
    case "taunt":
      return 4;
    case "hurt":
      return 6;
    case "ko":
      return 7;
  }
}

export function getFighterSheetKey(fighter: Readonly<Fighter>): SheetKey {
  if (fighter.isPlayer || !fighter.opp) return "pedro";
  return fighter.opp.id;
}

export function createFighter(
  isPlayer: boolean,
  difficulty: Difficulty,
  oppData: OpponentDefinition | null = null,
): Fighter {
  const hpMult = isPlayer ? 1 : DIFFICULTY_HP_MULT[difficulty];
  const maxHp = isPlayer ? PLAYER_MAX_HP : Math.round((oppData?.hp ?? 100) * hpMult);
  return {
    side: isPlayer ? "p1" : "p2",
    isPlayer,
    opp: oppData,
    name: isPlayer ? "PEDRO IVO" : (oppData?.shortName ?? "OPONENTE"),
    x: isPlayer ? PLAYER_START_X : OPPONENT_START_X,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: isPlayer ? 1 : -1,
    w: FIGHTER_WIDTH,
    h: FIGHTER_HEIGHT,
    hp: maxHp,
    displayHp: maxHp,
    maxHp,
    meter: 0,
    state: "idle",
    stateTimer: 0,
    stateDur: 0,
    hasHit: false,
    specialCooldown: 0,
    tauntCooldown: 90,
    comboCount: 0,
    comboTimer: 0,
    invuln: 0,
    aiTimer: 22,
    frozenTimer: 0,
    furyTimer: 0,
  };
}

export function createGameState(): GameState {
  const firstOpp = getOpponentByIndex(0);
  return {
    gameMode: "arcade",
    difficulty: "normal",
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
    tick: 0,
    announcerText: "",
    announcerTimer: 0,
    fightElapsed: 0,
    burnoutWOTriggered: false,
    lastWinWasWO: false,
    cameoLider: null,
    superCutin: null,
    cockatoos: [],
    stampede: [],
    screenCrack: null,
    vortex: null,
    shockwaves: [],
    tanks: [],
    p1: createFighter(true, "normal", null),
    p2: createFighter(false, "normal", firstOpp),
    projectiles: [],
    particles: [],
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

export function addSpeech(
  state: GameState,
  target: FighterSide | "cameo",
  text: string,
  color = "#fff",
  bg = "#111",
  life = 95,
): void {
  state.speechBubbles = state.speechBubbles.filter((b) => b.target !== target);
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
  state.afterimages.push({
    sheetKey: getFighterSheetKey(fighter),
    frameIdx: getFighterFrameIndex(fighter, state.tick),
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

export function pickRandom<T>(items: readonly T[], rng: Rng): T {
  const idx = Math.min(items.length - 1, Math.floor(rng() * items.length));
  const item = items[idx];
  if (item === undefined) {
    throw new RangeError("Cannot pick from an empty array");
  }
  return item;
}

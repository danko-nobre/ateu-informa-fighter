import { OPPONENTS } from "../game/roster";
import type { Difficulty, PlayerId } from "../game/types";
import { readStorage, writeStorage } from "./storage";

const ARCADE_SAVE_KEY = "aif_arcade_save_v1";

export interface ArcadeSaveData {
  readonly currentOppIndex: number;
  readonly difficulty: Difficulty;
  readonly selectedPlayer: PlayerId;
  readonly hasActiveRun: boolean;
  readonly evilPedroUnlocked: boolean;
}

const DEFAULT_ARCADE_SAVE: ArcadeSaveData = {
  currentOppIndex: 0,
  difficulty: "normal",
  selectedPlayer: "pedro",
  hasActiveRun: false,
  evilPedroUnlocked: false,
};

function isDifficulty(value: unknown): value is Difficulty {
  return value === "easy" || value === "normal" || value === "hard";
}

function isPlayerId(value: unknown): value is PlayerId {
  return value === "pedro" || value === "pedro_evil";
}

export function loadArcadeSave(): ArcadeSaveData {
  const raw = readStorage(ARCADE_SAVE_KEY);
  if (!raw) return DEFAULT_ARCADE_SAVE;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return DEFAULT_ARCADE_SAVE;
    const obj = parsed as Record<string, unknown>;
    const rawIdx = typeof obj.currentOppIndex === "number" ? Math.floor(obj.currentOppIndex) : 0;
    const currentOppIndex = Math.max(0, Math.min(OPPONENTS.length - 1, rawIdx));
    const difficulty = isDifficulty(obj.difficulty) ? obj.difficulty : "normal";
    const evilPedroUnlocked = obj.evilPedroUnlocked === true;
    const rawPlayer = isPlayerId(obj.selectedPlayer) ? obj.selectedPlayer : "pedro";
    const selectedPlayer: PlayerId =
      rawPlayer === "pedro_evil" && !evilPedroUnlocked ? "pedro" : rawPlayer;
    const hasActiveRun = obj.hasActiveRun === true && currentOppIndex > 0;
    return {
      currentOppIndex,
      difficulty,
      selectedPlayer,
      hasActiveRun,
      evilPedroUnlocked,
    };
  } catch {
    return DEFAULT_ARCADE_SAVE;
  }
}

export function saveArcadeSave(data: Readonly<ArcadeSaveData>): void {
  const clampedIdx = Math.max(0, Math.min(OPPONENTS.length - 1, Math.floor(data.currentOppIndex)));
  const selectedPlayer: PlayerId =
    data.selectedPlayer === "pedro_evil" && !data.evilPedroUnlocked ? "pedro" : data.selectedPlayer;
  const payload: ArcadeSaveData = {
    currentOppIndex: clampedIdx,
    difficulty: data.difficulty,
    selectedPlayer,
    hasActiveRun: data.hasActiveRun && clampedIdx > 0,
    evilPedroUnlocked: data.evilPedroUnlocked,
  };
  writeStorage(ARCADE_SAVE_KEY, JSON.stringify(payload));
}

export function clearArcadeRun(current: Readonly<ArcadeSaveData>): ArcadeSaveData {
  const next: ArcadeSaveData = {
    currentOppIndex: 0,
    difficulty: current.difficulty,
    selectedPlayer: current.selectedPlayer,
    hasActiveRun: false,
    evilPedroUnlocked: current.evilPedroUnlocked,
  };
  saveArcadeSave(next);
  return next;
}

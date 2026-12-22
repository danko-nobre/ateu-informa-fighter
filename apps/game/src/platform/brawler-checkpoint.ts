import type { BrawlerCheckpoint, BrawlerPerkId } from "../game/brawler/types";
import { readStorage, removeStorage, writeStorage } from "./storage";

const CHECKPOINT_KEY = "aif_brawler_checkpoint_v1";
const VALID_PERKS: readonly BrawlerPerkId[] = ["forca", "vigor", "recarga", "especial"];

function isPerkId(value: unknown): value is BrawlerPerkId {
  return typeof value === "string" && (VALID_PERKS as readonly string[]).includes(value);
}

export function loadBrawlerCheckpoint(): BrawlerCheckpoint | null {
  const raw = readStorage(CHECKPOINT_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Record<string, unknown>;
    if (
      typeof obj.stageIndex !== "number" ||
      !Number.isInteger(obj.stageIndex) ||
      obj.stageIndex < 1 ||
      obj.stageIndex > 3
    ) {
      return null;
    }
    if (typeof obj.unlocks !== "number" || !Number.isInteger(obj.unlocks)) return null;
    if (!Array.isArray(obj.perks) || !obj.perks.every(isPerkId)) return null;
    return {
      stageIndex: obj.stageIndex,
      unlocks: obj.unlocks,
      perks: obj.perks,
      xp: typeof obj.xp === "number" ? obj.xp : 0,
      kos: typeof obj.kos === "number" ? obj.kos : 0,
    };
  } catch {
    return null;
  }
}

export function saveBrawlerCheckpoint(checkpoint: Readonly<BrawlerCheckpoint>): void {
  writeStorage(CHECKPOINT_KEY, JSON.stringify(checkpoint));
}

export function clearBrawlerCheckpoint(): void {
  removeStorage(CHECKPOINT_KEY);
}

import type { Fighter, SheetKey } from "./types";

const DEFAULT_DRAW_SIZE = 256;
const V2_EXTRA_SHEETS: ReadonlySet<SheetKey> = new Set(["pedro", "pedro_evil"]);
const V3_EXTRA_SHEETS: ReadonlySet<SheetKey> = new Set([
  "deputado_reels",
  "gaiofato",
  "f50",
  "pavanaton",
]);
const V4_EXTRA_SHEETS: ReadonlySet<SheetKey> = new Set([
  "velho_fascista",
  "nando_duo",
  "brasao_armas",
  "tijolo",
  "chimarrao",
  "krupskaia",
  "stalin_kawaii",
  "capitao_burnout",
  "crepe",
  "pescador_mmt",
  "grande_lider",
  "stalin_vargas",
]);
const CROUCH_BLOCK_EXTRA_SHEETS: ReadonlySet<SheetKey> = new Set(["pavanaton", "capitao_burnout"]);
const SPECIAL_FORWARD_UNIQUE_SHEETS: ReadonlySet<SheetKey> = new Set([
  "f50",
  "pavanaton",
  "grande_lider",
  "stalin_vargas",
]);

export interface FighterSpriteFrame {
  readonly sheet: "base" | "extra";
  readonly index: number;
  readonly fallbackIndex: number;
  readonly flipX?: boolean;
}

export function getFighterSheetKey(fighter: Readonly<Fighter>): SheetKey {
  return fighter.fighterId;
}

export function getFighterDrawSize(): number {
  return DEFAULT_DRAW_SIZE;
}

export function getFighterSpriteFrame(
  fighter: Readonly<Fighter>,
  tick: number,
): FighterSpriteFrame {
  const sheetKey = getFighterSheetKey(fighter);
  const isV2Extra = V2_EXTRA_SHEETS.has(sheetKey);
  const isV3Extra = V3_EXTRA_SHEETS.has(sheetKey);
  const isV4Extra = V4_EXTRA_SHEETS.has(sheetKey);
  const hasIdle2AndFall = isV2Extra || isV3Extra;

  switch (fighter.state) {
    case "idle":
      return { sheet: "base", index: 0, fallbackIndex: 0 };
    case "walk": {
      const seq = [1, 2, 3, 2] as const;
      const idx = seq[Math.floor(tick / 6) % 4] ?? 0;
      return { sheet: "base", index: idx, fallbackIndex: idx };
    }
    case "jump":
      if (hasIdle2AndFall && fighter.vy > 1.5) {
        return { sheet: "extra", index: 13, fallbackIndex: 4 };
      }
      return { sheet: "base", index: 4, fallbackIndex: 4 };
    case "jump_kick":
      return { sheet: "base", index: 5, fallbackIndex: 5 };
    case "block":
      return { sheet: "base", index: 6, fallbackIndex: 6 };
    case "crouch":
      return { sheet: "base", index: 7, fallbackIndex: 7 };
    case "crouch_block":
      if (CROUCH_BLOCK_EXTRA_SHEETS.has(sheetKey)) {
        return { sheet: "extra", index: 6, fallbackIndex: 7 };
      }
      return { sheet: "base", index: 7, fallbackIndex: 7 };
    case "punch":
      return { sheet: "base", index: 8, fallbackIndex: 8 };
    case "kick":
      return { sheet: "base", index: 9, fallbackIndex: 9 };
    case "punch_2":
    case "dash_punch":
      return { sheet: "extra", index: 0, fallbackIndex: 8 };
    case "punch_3":
      return { sheet: "extra", index: 1, fallbackIndex: 8 };
    case "special_down":
      if (isV4Extra) {
        return { sheet: "extra", index: 6, fallbackIndex: 8 };
      }
      return { sheet: "extra", index: 1, fallbackIndex: 8 };
    case "overhead":
      return { sheet: "extra", index: 2, fallbackIndex: 8 };
    case "kick_2":
    case "dash_kick":
      return { sheet: "extra", index: 3, fallbackIndex: 9 };
    case "kick_3":
      return { sheet: "extra", index: 4, fallbackIndex: 9 };
    case "crouch_punch":
      return { sheet: "extra", index: 5, fallbackIndex: 10 };
    case "crouch_kick":
      return { sheet: "base", index: 10, fallbackIndex: 10 };
    case "air_punch":
      return { sheet: "extra", index: 7, fallbackIndex: 5 };
    case "dash_forward":
    case "roll":
      return { sheet: "extra", index: 8, fallbackIndex: 4 };
    case "dash_back":
      return { sheet: "extra", index: 9, fallbackIndex: 4 };
    case "grab_attempt":
    case "clinch_hold":
      return { sheet: "extra", index: 10, fallbackIndex: 8 };
    case "grab_throw":
      return { sheet: "extra", index: 11, fallbackIndex: 11 };
    case "counter_stance":
      if (isV2Extra) {
        return { sheet: "base", index: 6, fallbackIndex: 6 };
      }
      return { sheet: "extra", index: 12, fallbackIndex: 6 };
    case "counter_punish":
      if (isV4Extra) {
        return { sheet: "extra", index: 13, fallbackIndex: 8 };
      }
      return { sheet: "extra", index: 1, fallbackIndex: 8 };
    case "unique":
      if (isV2Extra) {
        return { sheet: "extra", index: 8, fallbackIndex: 11 };
      }
      return { sheet: "extra", index: 12, fallbackIndex: 11 };
    case "unique_alt":
      if (isV4Extra) {
        return { sheet: "extra", index: 13, fallbackIndex: 11 };
      }
      return { sheet: "extra", index: 12, fallbackIndex: 11 };
    case "special_forward":
      if (sheetKey === "tijolo") {
        return { sheet: "extra", index: 13, fallbackIndex: 11 };
      }
      if (SPECIAL_FORWARD_UNIQUE_SHEETS.has(sheetKey)) {
        return { sheet: "extra", index: 12, fallbackIndex: 11 };
      }
      if (hasIdle2AndFall) {
        return { sheet: "extra", index: 8, fallbackIndex: 11 };
      }
      return { sheet: "extra", index: 13, fallbackIndex: 11 };
    case "special":
      if (sheetKey === "pescador_mmt") {
        return { sheet: "extra", index: 13, fallbackIndex: 11 };
      }
      return { sheet: "base", index: 11, fallbackIndex: 11 };
    case "super":
      return { sheet: "base", index: 12, fallbackIndex: 12 };
    case "hurt":
    case "grabbed":
      return { sheet: "base", index: 13, fallbackIndex: 13 };
    case "juggle":
      return { sheet: "extra", index: 14, fallbackIndex: 13 };
    case "wakeup":
      return { sheet: "extra", index: 15, fallbackIndex: 7 };
    case "ko":
      return { sheet: "base", index: 14, fallbackIndex: 14 };
    case "taunt":
      if (isV2Extra) {
        return { sheet: "extra", index: 12, fallbackIndex: 15 };
      }
      return { sheet: "base", index: 15, fallbackIndex: 15 };
    case "win":
      return { sheet: "base", index: 15, fallbackIndex: 15 };
  }
}

export function getFighterFrameIndex(fighter: Readonly<Fighter>, tick: number): number {
  return getFighterSpriteFrame(fighter, tick).fallbackIndex;
}

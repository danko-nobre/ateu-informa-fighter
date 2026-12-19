import type { Fighter, SheetKey } from "./types";

const DRAW_SIZE_BY_SHEET: Partial<Record<SheetKey, number>> = {
  stalin_vargas: 244,
  grande_lider: 228,
  nando_duo: 224,
};

const DEFAULT_DRAW_SIZE = 212;

export function getFighterSheetKey(fighter: Readonly<Fighter>): SheetKey {
  if (fighter.isPlayer || !fighter.opp) return "pedro";
  return fighter.opp.id;
}

export function getFighterDrawSize(sheetKey: SheetKey): number {
  return DRAW_SIZE_BY_SHEET[sheetKey] ?? DEFAULT_DRAW_SIZE;
}

const UNIFIED_4X4_SHEETS: ReadonlySet<SheetKey> = new Set([
  "pedro",
  "tijolo",
  "f50",
  "krupskaia",
  "stalin_kawaii",
  "capitao_burnout",
  "velho_fascista",
  "nando_duo",
]);

export function getFighterFrameIndex(fighter: Readonly<Fighter>, tick: number): number {
  const sheetKey = getFighterSheetKey(fighter);
  if (UNIFIED_4X4_SHEETS.has(sheetKey)) {
    switch (fighter.state) {
      case "idle":
        return 0;
      case "walk": {
        const seq = [1, 2, 3, 2] as const;
        return seq[Math.floor(tick / 6) % 4] ?? 0;
      }
      case "jump":
        return 4;
      case "jump_kick":
        return 5;
      case "block":
        return 6;
      case "crouch":
      case "crouch_block":
        return 7;
      case "punch":
        return 8;
      case "kick":
        return 9;
      case "crouch_punch":
      case "crouch_kick":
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

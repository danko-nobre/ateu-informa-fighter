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

export function getFighterFrameIndex(fighter: Readonly<Fighter>, tick: number): number {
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

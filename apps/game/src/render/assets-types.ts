import type { SheetKey } from "../game/types";

export const PORTRAIT_COLS = 4;
export const PORTRAIT_ROWS = 4;
export const PORTRAIT_CELL = 256;

export const PORTRAIT_INDEX: Readonly<
  Record<Exclude<SheetKey, "pedro_evil" | "deputado_reels">, number>
> = {
  pedro: 0,
  velho_fascista: 1,
  nando_duo: 2,
  pavanaton: 3,
  brasao_armas: 4,
  tijolo: 5,
  f50: 6,
  krupskaia: 7,
  stalin_kawaii: 8,
  capitao_burnout: 9,
  grande_lider: 10,
  stalin_vargas: 11,
  crepe: 12,
  gaiofato: 13,
  pescador_mmt: 14,
  chimarrao: 15,
};

export interface SpriteMeta {
  readonly url: string;
  readonly cols: number;
  readonly rows: number;
  readonly offsetY?: number;
}

export interface SpriteCellSize {
  readonly w: number;
  readonly h: number;
}

export function getSpriteCellSize(
  img: HTMLImageElement,
  cols: number,
  rows: number,
): SpriteCellSize {
  return {
    w: img.naturalWidth / cols,
    h: img.naturalHeight / rows,
  };
}

export interface RenderAssets {
  readonly spriteMeta: Record<SheetKey, SpriteMeta>;
  readonly extraSpriteMeta: Partial<Record<SheetKey, SpriteMeta>>;
  readonly sprites: Record<SheetKey, HTMLImageElement>;
  ensureSprite(key: SheetKey): HTMLImageElement;
  ensureExtraSprite(key: SheetKey): HTMLImageElement | null;
  preloadFightSprites(keys: readonly SheetKey[]): Promise<void>;
  loadAllSprites(): Promise<void>;
  readonly portraits: HTMLImageElement;
  readonly pedroPortrait: HTMLImageElement;
  readonly pedroEvilPortrait: HTMLImageElement;
  readonly deputadoReelsPortrait: HTMLImageElement;
  readonly pracaStage: HTMLImageElement;
  readonly pracaAnim: HTMLImageElement;
  readonly nileStage: HTMLImageElement;
  readonly nileFisherman: HTMLImageElement;
  readonly olavismoStage: HTMLImageElement;
  readonly olavismoAnim: HTMLImageElement;
  readonly esquerdismoStage: HTMLImageElement;
  readonly esquerdismoAnim: HTMLImageElement;
  readonly covardismoStage: HTMLImageElement;
  readonly covardismoAnim: HTMLImageElement;
  readonly cacatuaAtlas: HTMLImageElement;
  readonly goldenFrogAtlas: HTMLImageElement;
  readonly deputadoReelsFx: HTMLImageElement;
  readonly pescadorMmtFx: HTMLImageElement;
  readonly fxPowers: HTMLImageElement;
  readonly fxProps: HTMLImageElement;
  readonly fxUniques: HTMLImageElement;
  readonly vfxMelee: HTMLImageElement;
  readonly vfxImpacts: HTMLImageElement;
  readonly vfxAoe: HTMLImageElement;
  readonly vfxMotion: HTMLImageElement;
  readonly vfxTintBuffer: HTMLCanvasElement;
  readonly crackBuffer: HTMLCanvasElement;
}

export interface RenderPhaseTimings {
  stageMs: number;
  fightersMs: number;
  entitiesMs: number;
  hudMs: number;
}

export interface RenderOptions {
  readonly ambientFx?: boolean;
  readonly timings?: RenderPhaseTimings;
  readonly viewportPadX?: number;
}

export function isImageReady(img: HTMLImageElement | undefined): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

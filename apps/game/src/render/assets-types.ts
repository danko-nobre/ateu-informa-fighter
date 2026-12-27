import type { SheetKey } from "../game/types";

export const PORTRAIT_COLS = 4;
export const PORTRAIT_ROWS = 4;
export const PORTRAIT_CELL = 256;

export const PORTRAIT_INDEX: Readonly<Record<Exclude<SheetKey, "pedro_evil">, number>> = {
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
  readonly cell: number;
}

export interface RenderAssets {
  readonly spriteMeta: Record<SheetKey, SpriteMeta>;
  readonly sprites: Record<SheetKey, HTMLImageElement>;
  readonly portraits: HTMLImageElement;
  readonly pedroPortrait: HTMLImageElement;
  readonly pedroEvilPortrait: HTMLImageElement;
  readonly pracaStage: HTMLImageElement;
  readonly nileStage: HTMLImageElement;
  readonly nileFisherman: HTMLImageElement;
  readonly olavismoStage: HTMLImageElement;
  readonly esquerdismoStage: HTMLImageElement;
  readonly covardismoStage: HTMLImageElement;
  readonly fxAtlas: HTMLImageElement;
  readonly fxSpecials: HTMLImageElement;
  readonly propsAtlas: HTMLImageElement;
  readonly powersAtlas: HTMLImageElement;
  readonly goldenFrogAtlas: HTMLImageElement;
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
}

export function isImageReady(img: HTMLImageElement | undefined): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

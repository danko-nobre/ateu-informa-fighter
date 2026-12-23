import type { SheetKey } from "../game/types";

export interface SpriteMeta {
  readonly url: string;
  readonly cols: number;
  readonly rows: number;
  readonly cell: number;
}

export interface RenderAssets {
  readonly spriteMeta: Record<SheetKey, SpriteMeta>;
  readonly sprites: Record<SheetKey, HTMLImageElement>;
  readonly pedroPortrait: HTMLImageElement;
  readonly pracaStage: HTMLImageElement;
  readonly nileStage: HTMLImageElement;
  readonly fxAtlas: HTMLImageElement;
  readonly fxSpecials: HTMLImageElement;
}

export function isImageReady(img: HTMLImageElement | undefined): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

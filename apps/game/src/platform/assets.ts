import type { SheetKey } from "../game/types";
import type { RenderAssets, SpriteMeta } from "../render/assets-types";
import { PEDRO_PORTRAIT_SRC } from "./portrait";

export const SPRITE_META: Record<SheetKey, SpriteMeta> = {
  pedro: { url: "/sprites/fighters/pedro.png?v=7", cols: 4, rows: 4, cell: 256 },
  tijolo: { url: "/sprites/fighters/tijolo.png?v=7", cols: 4, rows: 2, cell: 256 },
  f50: { url: "/sprites/fighters/f50.png?v=7", cols: 4, rows: 2, cell: 256 },
  krupskaia: { url: "/sprites/fighters/krupskaia.png?v=19", cols: 4, rows: 2, cell: 256 },
  stalin_kawaii: { url: "/sprites/fighters/stalin_kawaii.png?v=7", cols: 4, rows: 2, cell: 256 },
  capitao_burnout: {
    url: "/sprites/fighters/capitao_burnout.png?v=7",
    cols: 4,
    rows: 2,
    cell: 256,
  },
  grande_lider: { url: "/sprites/fighters/grande_lider.png?v=7", cols: 4, rows: 2, cell: 256 },
  stalin_vargas: { url: "/sprites/fighters/stalin_vargas.png?v=14", cols: 4, rows: 2, cell: 256 },
};

function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

export function createAssetStore(): RenderAssets {
  const sprites: Record<SheetKey, HTMLImageElement> = {
    pedro: loadImage(SPRITE_META.pedro.url),
    tijolo: loadImage(SPRITE_META.tijolo.url),
    f50: loadImage(SPRITE_META.f50.url),
    krupskaia: loadImage(SPRITE_META.krupskaia.url),
    stalin_kawaii: loadImage(SPRITE_META.stalin_kawaii.url),
    capitao_burnout: loadImage(SPRITE_META.capitao_burnout.url),
    grande_lider: loadImage(SPRITE_META.grande_lider.url),
    stalin_vargas: loadImage(SPRITE_META.stalin_vargas.url),
  };

  return {
    spriteMeta: SPRITE_META,
    sprites,
    pedroPortrait: loadImage(PEDRO_PORTRAIT_SRC),
    pracaStage: loadImage("/stages/praca_vermelha/background.jpg?v=7"),
    fxAtlas: loadImage("/sprites/fx/atlas.png?v=7"),
  };
}

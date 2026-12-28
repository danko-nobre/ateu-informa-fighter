import { ARENA_HEIGHT, ARENA_WIDTH } from "../game/constants";
import type { SheetKey } from "../game/types";
import {
  PORTRAIT_COLS,
  PORTRAIT_INDEX,
  PORTRAIT_ROWS,
  type RenderAssets,
  type SpriteMeta,
} from "../render/assets-types";
import { assetUrl } from "./asset-url";

export const PEDRO_PORTRAIT_URL = assetUrl("/sprites/pedro_portrait.jpg?v=2");
const PEDRO_EVIL_PORTRAIT_URL = assetUrl("/sprites/pedro_evil_portrait.jpg?v=1");
const PORTRAITS_URL = assetUrl("/sprites/portraits.png?v=6");

export function getPortraitBgStyle(key: SheetKey): Record<string, string> {
  if (key === "pedro_evil") {
    return {
      "background-image": `url('${PEDRO_EVIL_PORTRAIT_URL}')`,
      "background-size": "cover",
      "background-position": "center",
      "background-repeat": "no-repeat",
    };
  }
  const idx = PORTRAIT_INDEX[key];
  const col = idx % PORTRAIT_COLS;
  const row = Math.floor(idx / PORTRAIT_COLS);
  const posX = PORTRAIT_COLS > 1 ? (col / (PORTRAIT_COLS - 1)) * 100 : 0;
  const posY = PORTRAIT_ROWS > 1 ? (row / (PORTRAIT_ROWS - 1)) * 100 : 0;
  return {
    "background-image": `url('${PORTRAITS_URL}')`,
    "background-size": `${PORTRAIT_COLS * 100}% ${PORTRAIT_ROWS * 100}%`,
    "background-position": `${posX}% ${posY}%`,
    "background-repeat": "no-repeat",
  };
}

export const SPRITE_META: Record<SheetKey, SpriteMeta> = {
  pedro: { url: assetUrl("/sprites/fighters/pedro.png?v=13"), cols: 4, rows: 4, cell: 256 },
  pedro_evil: {
    url: assetUrl("/sprites/fighters/pedro_evil.png?v=3"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
  tijolo: { url: assetUrl("/sprites/fighters/tijolo.png?v=12"), cols: 4, rows: 4, cell: 256 },
  chimarrao: { url: assetUrl("/sprites/fighters/chimarrao.png?v=2"), cols: 4, rows: 4, cell: 256 },
  f50: { url: assetUrl("/sprites/fighters/f50.png?v=12"), cols: 4, rows: 4, cell: 256 },
  krupskaia: { url: assetUrl("/sprites/fighters/krupskaia.png?v=24"), cols: 4, rows: 4, cell: 256 },
  stalin_kawaii: {
    url: assetUrl("/sprites/fighters/stalin_kawaii.png?v=12"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
  capitao_burnout: {
    url: assetUrl("/sprites/fighters/capitao_burnout.png?v=12"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
  velho_fascista: {
    url: assetUrl("/sprites/fighters/velho_fascista.png?v=6"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
  nando_duo: {
    url: assetUrl("/sprites/fighters/nando_duo.png?v=8"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
  pavanaton: {
    url: assetUrl("/sprites/fighters/pavanaton.png?v=4"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
  brasao_armas: {
    url: assetUrl("/sprites/fighters/brasao_armas.png?v=2"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
  crepe: {
    url: assetUrl("/sprites/fighters/crepe.png?v=4"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
  gaiofato: {
    url: assetUrl("/sprites/fighters/gaiofato.png?v=3"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
  pescador_mmt: {
    url: assetUrl("/sprites/fighters/pescador_mmt.png?v=4"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
  grande_lider: {
    url: assetUrl("/sprites/fighters/grande_lider.png?v=16"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
  stalin_vargas: {
    url: assetUrl("/sprites/fighters/stalin_vargas.png?v=18"),
    cols: 4,
    rows: 4,
    cell: 256,
  },
};

function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

export function createAssetStore(): RenderAssets {
  const sprites: Record<SheetKey, HTMLImageElement> = {
    pedro: loadImage(SPRITE_META.pedro.url),
    pedro_evil: loadImage(SPRITE_META.pedro_evil.url),
    tijolo: loadImage(SPRITE_META.tijolo.url),
    chimarrao: loadImage(SPRITE_META.chimarrao.url),
    f50: loadImage(SPRITE_META.f50.url),
    krupskaia: loadImage(SPRITE_META.krupskaia.url),
    stalin_kawaii: loadImage(SPRITE_META.stalin_kawaii.url),
    capitao_burnout: loadImage(SPRITE_META.capitao_burnout.url),
    velho_fascista: loadImage(SPRITE_META.velho_fascista.url),
    nando_duo: loadImage(SPRITE_META.nando_duo.url),
    pavanaton: loadImage(SPRITE_META.pavanaton.url),
    brasao_armas: loadImage(SPRITE_META.brasao_armas.url),
    crepe: loadImage(SPRITE_META.crepe.url),
    gaiofato: loadImage(SPRITE_META.gaiofato.url),
    pescador_mmt: loadImage(SPRITE_META.pescador_mmt.url),
    grande_lider: loadImage(SPRITE_META.grande_lider.url),
    stalin_vargas: loadImage(SPRITE_META.stalin_vargas.url),
  };

  const crackBuffer = document.createElement("canvas");
  crackBuffer.width = ARENA_WIDTH;
  crackBuffer.height = ARENA_HEIGHT;

  return {
    spriteMeta: SPRITE_META,
    sprites,
    portraits: loadImage(PORTRAITS_URL),
    pedroPortrait: loadImage(PEDRO_PORTRAIT_URL),
    pedroEvilPortrait: loadImage(PEDRO_EVIL_PORTRAIT_URL),
    pracaStage: loadImage(assetUrl("/stages/praca_vermelha/background.jpg?v=7")),
    nileStage: loadImage(assetUrl("/stages/vale_do_nilo/background.webp?v=1")),
    nileFisherman: loadImage(assetUrl("/stages/vale_do_nilo/pescador_cameo.png?v=1")),
    olavismoStage: loadImage(assetUrl("/stages/olavismo/background.jpg?v=1")),
    esquerdismoStage: loadImage(assetUrl("/stages/esquerdismo/background.jpg?v=1")),
    covardismoStage: loadImage(assetUrl("/stages/covardismo/background.jpg?v=1")),
    fxAtlas: loadImage(assetUrl("/sprites/fx/atlas.png?v=7")),
    fxSpecials: loadImage(assetUrl("/sprites/fx/specials.png?v=1")),
    propsAtlas: loadImage(assetUrl("/sprites/fx/props_extra.png?v=1")),
    powersAtlas: loadImage(assetUrl("/sprites/fx/powers_v2.png?v=1")),
    goldenFrogAtlas: loadImage(assetUrl("/sprites/fx/golden_frog.png?v=1")),
    crackBuffer,
  };
}

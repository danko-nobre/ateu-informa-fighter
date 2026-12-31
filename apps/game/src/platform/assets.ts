import { APP_VERSION, ARENA_HEIGHT, ARENA_WIDTH } from "../game/constants";
import type { SheetKey } from "../game/types";
import {
  PORTRAIT_COLS,
  PORTRAIT_INDEX,
  PORTRAIT_ROWS,
  type RenderAssets,
  type SpriteMeta,
} from "../render/assets-types";
import { assetUrl, optimizedSpriteUrl, stageBackgroundUrl } from "./asset-url";

export const STAGE_URLS = {
  olavismo: stageBackgroundUrl("olavismo", 2),
  nile: stageBackgroundUrl("vale_do_nilo", 2),
  esquerdismo: stageBackgroundUrl("esquerdismo", 2),
  covardismo: stageBackgroundUrl("covardismo", 2),
  kremlin: stageBackgroundUrl("praca_vermelha", 8),
} as const;

export const PEDRO_PORTRAIT_URL = assetUrl("/sprites/pedro_portrait.jpg?v=2");
const PEDRO_EVIL_PORTRAIT_URL = assetUrl("/sprites/pedro_evil_portrait.jpg?v=1");
const DEPUTADO_REELS_PORTRAIT_URL = assetUrl("/sprites/deputado_reels_portrait.jpg?v=1");
const PORTRAITS_URL = optimizedSpriteUrl("/sprites/portraits.png?v=6");

export function getPortraitBgStyle(key: SheetKey): Record<string, string> {
  if (key === "pedro_evil") {
    return {
      "background-image": `url('${PEDRO_EVIL_PORTRAIT_URL}')`,
      "background-size": "cover",
      "background-position": "center",
      "background-repeat": "no-repeat",
    };
  }
  if (key === "deputado_reels") {
    return {
      "background-image": `url('${DEPUTADO_REELS_PORTRAIT_URL}')`,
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
  pedro: { url: optimizedSpriteUrl("/sprites/fighters/pedro.png?v=15"), cols: 4, rows: 4 },
  pedro_evil: {
    url: optimizedSpriteUrl("/sprites/fighters/pedro_evil.png?v=5"),
    cols: 4,
    rows: 4,
  },
  tijolo: { url: optimizedSpriteUrl("/sprites/fighters/tijolo.png?v=13"), cols: 4, rows: 4 },
  chimarrao: { url: optimizedSpriteUrl("/sprites/fighters/chimarrao.png?v=3"), cols: 4, rows: 4 },
  f50: { url: optimizedSpriteUrl("/sprites/fighters/f50.png?v=13"), cols: 4, rows: 4 },
  krupskaia: { url: optimizedSpriteUrl("/sprites/fighters/krupskaia.png?v=25"), cols: 4, rows: 4 },
  stalin_kawaii: {
    url: optimizedSpriteUrl("/sprites/fighters/stalin_kawaii.png?v=14"),
    cols: 4,
    rows: 4,
  },
  capitao_burnout: {
    url: optimizedSpriteUrl("/sprites/fighters/capitao_burnout.png?v=13"),
    cols: 4,
    rows: 4,
  },
  velho_fascista: {
    url: optimizedSpriteUrl("/sprites/fighters/velho_fascista.png?v=8"),
    cols: 4,
    rows: 4,
  },
  nando_duo: {
    url: optimizedSpriteUrl("/sprites/fighters/nando_duo.png?v=10"),
    cols: 4,
    rows: 4,
  },
  pavanaton: {
    url: optimizedSpriteUrl("/sprites/fighters/pavanaton.png?v=6"),
    cols: 4,
    rows: 4,
  },
  deputado_reels: {
    url: optimizedSpriteUrl("/sprites/fighters/deputado_reels.png?v=2"),
    cols: 4,
    rows: 4,
  },
  brasao_armas: {
    url: optimizedSpriteUrl("/sprites/fighters/brasao_armas.png?v=3"),
    cols: 4,
    rows: 4,
  },
  crepe: {
    url: optimizedSpriteUrl("/sprites/fighters/crepe.png?v=5"),
    cols: 4,
    rows: 4,
  },
  gaiofato: {
    url: optimizedSpriteUrl("/sprites/fighters/pikachu.png?v=1"),
    cols: 4,
    rows: 4,
  },
  pescador_mmt: {
    url: optimizedSpriteUrl("/sprites/fighters/pescador_mmt.png?v=5"),
    cols: 4,
    rows: 4,
  },
  grande_lider: {
    url: optimizedSpriteUrl("/sprites/fighters/grande_lider.png?v=18"),
    cols: 4,
    rows: 4,
  },
  stalin_vargas: {
    url: optimizedSpriteUrl("/sprites/fighters/stalin_vargas.png?v=19"),
    cols: 4,
    rows: 4,
  },
};

const EXTRA_SPRITE_META: Partial<Record<SheetKey, SpriteMeta>> = {
  pedro: { url: optimizedSpriteUrl("/sprites/fighters/pedro_extra.png?v=2"), cols: 4, rows: 4 },
  pedro_evil: {
    url: optimizedSpriteUrl("/sprites/fighters/pedro_evil_extra.png?v=2"),
    cols: 4,
    rows: 4,
  },
  velho_fascista: {
    url: optimizedSpriteUrl("/sprites/fighters/velho_fascista_extra.png?v=1"),
    cols: 4,
    rows: 4,
    offsetY: 6,
  },
  nando_duo: {
    url: optimizedSpriteUrl("/sprites/fighters/nando_duo_extra.png?v=1"),
    cols: 4,
    rows: 4,
    offsetY: 4,
  },
  brasao_armas: {
    url: optimizedSpriteUrl("/sprites/fighters/brasao_armas_extra.png?v=1"),
    cols: 4,
    rows: 4,
    offsetY: 2,
  },
  pavanaton: {
    url: optimizedSpriteUrl("/sprites/fighters/pavanaton_extra.png?v=1"),
    cols: 4,
    rows: 4,
    offsetY: 4,
  },
  deputado_reels: {
    url: optimizedSpriteUrl("/sprites/fighters/deputado_reels_extra.png?v=2"),
    cols: 4,
    rows: 4,
  },
  tijolo: {
    url: optimizedSpriteUrl("/sprites/fighters/tijolo_extra.png?v=1"),
    cols: 4,
    rows: 4,
    offsetY: 7,
  },
  chimarrao: {
    url: optimizedSpriteUrl("/sprites/fighters/chimarrao_extra.png?v=1"),
    cols: 4,
    rows: 4,
    offsetY: 3,
  },
  f50: {
    url: optimizedSpriteUrl("/sprites/fighters/f50_extra.png?v=1"),
    cols: 4,
    rows: 4,
    offsetY: 8,
  },
  krupskaia: {
    url: optimizedSpriteUrl("/sprites/fighters/krupskaia_extra.png?v=1"),
    cols: 4,
    rows: 4,
    offsetY: 2,
  },
  stalin_kawaii: {
    url: optimizedSpriteUrl("/sprites/fighters/stalin_kawaii_extra.png?v=1"),
    cols: 4,
    rows: 4,
  },
  capitao_burnout: {
    url: optimizedSpriteUrl("/sprites/fighters/capitao_burnout_extra.png?v=1"),
    cols: 4,
    rows: 4,
    offsetY: 6,
  },
  crepe: {
    url: optimizedSpriteUrl("/sprites/fighters/crepe_extra.png?v=1"),
    cols: 4,
    rows: 4,
    offsetY: 2,
  },
  gaiofato: {
    url: optimizedSpriteUrl("/sprites/fighters/pikachu_extra.png?v=1"),
    cols: 4,
    rows: 4,
  },
  pescador_mmt: {
    url: optimizedSpriteUrl("/sprites/fighters/pescador_mmt_extra.png?v=2"),
    cols: 4,
    rows: 4,
    offsetY: 7,
  },
  grande_lider: {
    url: optimizedSpriteUrl("/sprites/fighters/grande_lider_extra.png?v=2"),
    cols: 4,
    rows: 4,
    offsetY: 4,
  },
  stalin_vargas: {
    url: optimizedSpriteUrl("/sprites/fighters/stalin_vargas_extra.png?v=2"),
    cols: 4,
    rows: 4,
  },
};

const ALL_SHEET_KEYS = Object.keys(SPRITE_META) as SheetKey[];
const EXTRA_SHEET_KEYS = Object.keys(EXTRA_SPRITE_META) as SheetKey[];
const ASSET_CACHE_PREFIX = "aif-assets-v";
const ASSET_CACHE_NAME = `${ASSET_CACHE_PREFIX}${APP_VERSION}`;
const cachedObjectUrls = new Map<string, string>();
let assetCachePromise: Promise<Cache | null> | null = null;

function openVersionedAssetCache(): Promise<Cache | null> {
  if (typeof caches === "undefined") return Promise.resolve(null);
  if (!assetCachePromise) {
    assetCachePromise = (async () => {
      try {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((name) => name.startsWith(ASSET_CACHE_PREFIX) && name !== ASSET_CACHE_NAME)
            .map((name) => caches.delete(name)),
        );
        return await caches.open(ASSET_CACHE_NAME);
      } catch {
        return null;
      }
    })();
  }
  return assetCachePromise;
}

async function resolveCachedUrl(url: string): Promise<string> {
  const existing = cachedObjectUrls.get(url);
  if (existing) return existing;
  const cache = await openVersionedAssetCache();
  if (!cache) return url;
  try {
    let response = await cache.match(url);
    if (!response) {
      const fetched = await fetch(url, { cache: "force-cache" });
      if (!fetched.ok) return url;
      await cache.put(url, fetched.clone());
      response = fetched;
    }
    const blob = await response.blob();
    const objUrl = URL.createObjectURL(blob);
    cachedObjectUrls.set(url, objUrl);
    return objUrl;
  } catch {
    return url;
  }
}

function assignCachedImageSrc(img: HTMLImageElement, url: string): void {
  const existing = cachedObjectUrls.get(url);
  if (existing) {
    img.src = existing;
    return;
  }
  img.src = url;
}

function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.decoding = "async";
  assignCachedImageSrc(img, src);
  return img;
}

function createEmptyImage(): HTMLImageElement {
  const img = new Image();
  img.decoding = "async";
  return img;
}

function waitForImage(img: HTMLImageElement): Promise<void> {
  if (img.complete) {
    return img.naturalWidth > 0 ? img.decode().catch(() => undefined) : Promise.resolve();
  }
  return new Promise((resolve) => {
    const done = () => {
      img.removeEventListener("load", done);
      img.removeEventListener("error", done);
      if (img.naturalWidth > 0) {
        img
          .decode()
          .catch(() => undefined)
          .finally(resolve);
      } else {
        resolve();
      }
    };
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
  });
}

export function createAssetStore(): RenderAssets {
  const requested = new Set<SheetKey>();
  const requestedExtra = new Set<SheetKey>();
  const extraSprites: Partial<Record<SheetKey, HTMLImageElement>> = {};
  const sprites: Record<SheetKey, HTMLImageElement> = {
    pedro: createEmptyImage(),
    pedro_evil: createEmptyImage(),
    tijolo: createEmptyImage(),
    chimarrao: createEmptyImage(),
    f50: createEmptyImage(),
    krupskaia: createEmptyImage(),
    stalin_kawaii: createEmptyImage(),
    capitao_burnout: createEmptyImage(),
    velho_fascista: createEmptyImage(),
    nando_duo: createEmptyImage(),
    pavanaton: createEmptyImage(),
    deputado_reels: createEmptyImage(),
    brasao_armas: createEmptyImage(),
    crepe: createEmptyImage(),
    gaiofato: createEmptyImage(),
    pescador_mmt: createEmptyImage(),
    grande_lider: createEmptyImage(),
    stalin_vargas: createEmptyImage(),
  };

  function ensureSprite(key: SheetKey): HTMLImageElement {
    const img = sprites[key];
    if (!requested.has(key)) {
      requested.add(key);
      assignCachedImageSrc(img, SPRITE_META[key].url);
    }
    return img;
  }

  function ensureExtraSprite(key: SheetKey): HTMLImageElement | null {
    const meta = EXTRA_SPRITE_META[key];
    if (!meta) return null;
    let img = extraSprites[key];
    if (!img) {
      img = createEmptyImage();
      extraSprites[key] = img;
    }
    if (!requestedExtra.has(key)) {
      requestedExtra.add(key);
      assignCachedImageSrc(img, meta.url);
    }
    return img;
  }

  function preloadFightSprites(keys: readonly SheetKey[]): Promise<void> {
    const tasks: Promise<void>[] = [];
    for (const key of keys) {
      tasks.push(waitForImage(ensureSprite(key)));
      const extra = ensureExtraSprite(key);
      if (extra) tasks.push(waitForImage(extra));
    }
    return Promise.all(tasks).then(() => undefined);
  }

  function loadAllSprites(): Promise<void> {
    const baseLoads = ALL_SHEET_KEYS.map((key) => waitForImage(ensureSprite(key)));
    const extraLoads = EXTRA_SHEET_KEYS.map((key) => {
      const img = ensureExtraSprite(key);
      return img ? waitForImage(img) : Promise.resolve();
    });
    return Promise.all([...baseLoads, ...extraLoads]).then(() => undefined);
  }

  ensureSprite("pedro");
  ensureExtraSprite("pedro");

  if (typeof window !== "undefined" && !navigator.webdriver) {
    void openVersionedAssetCache();
    window.setTimeout(() => {
      const warmQueue = ALL_SHEET_KEYS.filter((k) => k !== "pedro");
      const warmNext = async (): Promise<void> => {
        const nextKey = warmQueue.shift();
        if (!nextKey) return;
        const baseUrl = SPRITE_META[nextKey].url;
        const extraUrl = EXTRA_SPRITE_META[nextKey]?.url;
        await resolveCachedUrl(baseUrl);
        if (extraUrl) await resolveCachedUrl(extraUrl);
        await preloadFightSprites([nextKey]);
        window.setTimeout(() => {
          void warmNext();
        }, 120);
      };
      void warmNext();
    }, 1800);
  }

  const vfxTintBuffer = document.createElement("canvas");
  vfxTintBuffer.width = 256;
  vfxTintBuffer.height = 256;

  const crackBuffer = document.createElement("canvas");
  crackBuffer.width = ARENA_WIDTH;
  crackBuffer.height = ARENA_HEIGHT;

  return {
    spriteMeta: SPRITE_META,
    extraSpriteMeta: EXTRA_SPRITE_META,
    sprites,
    ensureSprite,
    ensureExtraSprite,
    preloadFightSprites,
    loadAllSprites,
    portraits: loadImage(PORTRAITS_URL),
    pedroPortrait: loadImage(PEDRO_PORTRAIT_URL),
    pedroEvilPortrait: loadImage(PEDRO_EVIL_PORTRAIT_URL),
    deputadoReelsPortrait: loadImage(DEPUTADO_REELS_PORTRAIT_URL),
    pracaStage: loadImage(STAGE_URLS.kremlin),
    pracaAnim: loadImage(optimizedSpriteUrl("/stages/praca_vermelha/anim.png?v=1")),
    nileStage: loadImage(STAGE_URLS.nile),
    nileFisherman: loadImage(optimizedSpriteUrl("/stages/vale_do_nilo/pescador_cameo.png?v=1")),
    olavismoStage: loadImage(STAGE_URLS.olavismo),
    olavismoAnim: loadImage(optimizedSpriteUrl("/stages/olavismo/anim.png?v=1")),
    esquerdismoStage: loadImage(STAGE_URLS.esquerdismo),
    esquerdismoAnim: loadImage(optimizedSpriteUrl("/stages/esquerdismo/anim.png?v=1")),
    covardismoStage: loadImage(STAGE_URLS.covardismo),
    covardismoAnim: loadImage(optimizedSpriteUrl("/stages/covardismo/anim.png?v=1")),
    cacatuaAtlas: loadImage(optimizedSpriteUrl("/sprites/fx/cacatua.png?v=1")),
    goldenFrogAtlas: loadImage(optimizedSpriteUrl("/sprites/fx/golden_frog.png?v=2")),
    deputadoReelsFx: loadImage(optimizedSpriteUrl("/sprites/fx/deputado_reels_fx.png?v=1")),
    pescadorMmtFx: loadImage(optimizedSpriteUrl("/sprites/fx/pescador_mmt_fx.png?v=1")),
    fxPowers: loadImage(optimizedSpriteUrl("/sprites/fx/fx_powers.png?v=1")),
    fxProps: loadImage(optimizedSpriteUrl("/sprites/fx/fx_props.png?v=1")),
    fxUniques: loadImage(optimizedSpriteUrl("/sprites/fx/fx_uniques.png?v=1")),
    vfxMelee: loadImage(optimizedSpriteUrl("/sprites/fx/vfx_melee.png?v=1")),
    vfxImpacts: loadImage(optimizedSpriteUrl("/sprites/fx/vfx_impacts.png?v=1")),
    vfxAoe: loadImage(optimizedSpriteUrl("/sprites/fx/vfx_aoe.png?v=1")),
    vfxMotion: loadImage(optimizedSpriteUrl("/sprites/fx/vfx_motion.png?v=1")),
    vfxTintBuffer,
    crackBuffer,
  };
}

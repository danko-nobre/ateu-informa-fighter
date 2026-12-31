import { getFighterSheetKey } from "./animation";
import type { Fighter, SheetKey } from "./types";

export type VfxAnchorKey =
  | "punch"
  | "uppercut"
  | "overhead"
  | "crouch_punch"
  | "air_punch"
  | "kick"
  | "crouch_kick"
  | "jump_kick"
  | "special";

export interface VfxAnchor {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly angleDeg: number;
  readonly scaleX: number;
  readonly scaleY: number;
}

export type FighterVfxAnchorMap = Readonly<Record<VfxAnchorKey, VfxAnchor>>;

function makeAnchors(
  punchY: number,
  kickY: number,
  lowY: number,
  jumpKickY: number,
  specialX: number,
  specialY: number,
): FighterVfxAnchorMap {
  return {
    punch: { offsetX: 0, offsetY: punchY, angleDeg: 0, scaleX: 1, scaleY: 1 },
    uppercut: {
      offsetX: 6,
      offsetY: punchY - 26,
      angleDeg: -10,
      scaleX: 0.95,
      scaleY: 1.25,
    },
    overhead: {
      offsetX: 4,
      offsetY: punchY + 26,
      angleDeg: 28,
      scaleX: 1,
      scaleY: 1.1,
    },
    crouch_punch: {
      offsetX: 0,
      offsetY: Math.min(-64, Math.round(punchY * 0.78)),
      angleDeg: 0,
      scaleX: 1,
      scaleY: 1,
    },
    air_punch: {
      offsetX: 6,
      offsetY: jumpKickY + 22,
      angleDeg: 32,
      scaleX: 0.95,
      scaleY: 0.9,
    },
    kick: { offsetX: 0, offsetY: kickY, angleDeg: -8, scaleX: 1, scaleY: 1 },
    crouch_kick: { offsetX: 0, offsetY: Math.min(-24, lowY), angleDeg: 0, scaleX: 1, scaleY: 1 },
    jump_kick: { offsetX: 0, offsetY: jumpKickY, angleDeg: 10, scaleX: 1, scaleY: 1 },
    special: { offsetX: specialX, offsetY: specialY, angleDeg: 0, scaleX: 1, scaleY: 1 },
  };
}

export const FIGHTER_VFX_ANCHORS: Readonly<Record<SheetKey, FighterVfxAnchorMap>> = {
  pedro: makeAnchors(-145, -150, -24, -91, 68, -134),
  pedro_evil: makeAnchors(-146, -160, -24, -109, 70, -148),
  brasao_armas: makeAnchors(-131, -164, -24, -94, 72, -160),
  capitao_burnout: makeAnchors(-156, -134, -29, -113, 66, -152),
  chimarrao: makeAnchors(-103, -110, -42, -94, 68, -101),
  crepe: makeAnchors(-141, -144, -24, -98, 64, -132),
  deputado_reels: makeAnchors(-134, -158, -26, -112, 68, -144),
  f50: makeAnchors(-101, -116, -42, -124, 82, -98),
  gaiofato: makeAnchors(-119, -132, -24, -111, 70, -125),
  grande_lider: makeAnchors(-157, -172, -24, -112, 70, -160),
  krupskaia: makeAnchors(-139, -140, -24, -107, 56, -135),
  nando_duo: makeAnchors(-164, -140, -24, -121, 66, -154),
  pavanaton: makeAnchors(-142, -153, -24, -112, 66, -147),
  pescador_mmt: makeAnchors(-140, -142, -24, -99, 62, -129),
  stalin_kawaii: makeAnchors(-152, -150, -24, -99, 62, -114),
  stalin_vargas: makeAnchors(-154, -166, -24, -92, 76, -156),
  tijolo: makeAnchors(-134, -129, -37, -136, 68, -152),
  velho_fascista: makeAnchors(-154, -168, -24, -83, 66, -154),
};

export function getSheetVfxAnchor(
  sheetKey: SheetKey,
  key: VfxAnchorKey,
  override?: Partial<VfxAnchor>,
): VfxAnchor {
  const base = FIGHTER_VFX_ANCHORS[sheetKey][key];
  if (!override) return base;
  return {
    offsetX: override.offsetX ?? base.offsetX,
    offsetY: override.offsetY ?? base.offsetY,
    angleDeg: override.angleDeg ?? base.angleDeg,
    scaleX: override.scaleX ?? base.scaleX,
    scaleY: override.scaleY ?? base.scaleY,
  };
}

export function getFighterVfxAnchor(
  fighter: Readonly<Fighter>,
  key: VfxAnchorKey,
  override?: Partial<VfxAnchor>,
): VfxAnchor {
  return getSheetVfxAnchor(getFighterSheetKey(fighter), key, override);
}

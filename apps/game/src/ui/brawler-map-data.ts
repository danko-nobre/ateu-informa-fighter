import { BRAWLER_ENEMIES, BRAWLER_STAGES } from "../game/brawler/stages";
import type { CampaignMapNode, CampaignMapTerritory } from "./campaign-map-types";

const BRAWLER_NODE_COORDS: readonly { readonly x: number; readonly y: number }[] = [
  { x: 148, y: 342 },
  { x: 382, y: 248 },
  { x: 618, y: 312 },
  { x: 824, y: 204 },
];

export function buildBrawlerMapTerritories(activeStageIndex: number): CampaignMapTerritory[] {
  return [
    {
      id: "nile_banks",
      label: "ZONA 1 • MARGENS DO NILO",
      labelX: 165,
      labelY: 416,
      path: "M 42,272 C 92,228 214,230 278,274 C 306,312 292,396 226,424 C 138,442 54,412 36,356 C 24,322 28,292 42,272 Z",
      fill: "rgba(14, 116, 144, 0.28)",
      stroke: "rgba(56, 189, 248, 0.58)",
      active: activeStageIndex === 0,
    },
    {
      id: "scribe_gate",
      label: "ZONA 2 • PORTAL DOS ESCRIBAS",
      labelX: 392,
      labelY: 168,
      path: "M 272,188 C 334,142 448,144 504,194 C 536,238 518,308 456,332 C 378,348 286,320 264,264 C 254,232 256,204 272,188 Z",
      fill: "rgba(217, 119, 6, 0.25)",
      stroke: "rgba(251, 191, 36, 0.56)",
      active: activeStageIndex === 1,
    },
    {
      id: "temple_guard",
      label: "ZONA 3 • GUARDA DO TEMPLO",
      labelX: 618,
      labelY: 398,
      path: "M 516,256 C 572,218 674,224 724,274 C 750,322 732,392 664,414 C 584,428 508,392 498,334 C 492,298 498,272 516,256 Z",
      fill: "rgba(185, 28, 28, 0.28)",
      stroke: "rgba(248, 113, 113, 0.62)",
      active: activeStageIndex === 2,
    },
    {
      id: "pharaoh_palace",
      label: "ZONA 4 • PALÁCIO DO FARAÓ",
      labelX: 816,
      labelY: 122,
      path: "M 706,136 C 762,92 872,94 924,146 C 956,192 946,274 888,304 C 814,324 728,292 698,232 C 686,196 688,158 706,136 Z",
      fill: "rgba(202, 138, 4, 0.34)",
      stroke: "rgba(250, 204, 21, 0.72)",
      active: activeStageIndex === 3,
    },
  ];
}

export function buildBrawlerMapNodes(): CampaignMapNode[] {
  return BRAWLER_STAGES.map((stage, idx) => {
    const leadFoeId = stage.foes[0] ?? "pavanaton";
    const leadFoe = BRAWLER_ENEMIES[leadFoeId];
    const coords = BRAWLER_NODE_COORDS[idx] ?? { x: 480, y: 270 };
    const foeSummary = stage.foes.map((id) => BRAWLER_ENEMIES[id].name).join(" • ");
    return {
      id: `nile_${idx}`,
      code: `Z${idx + 1}`,
      shortName: stage.name,
      fullName: `${stage.name.toUpperCase()} — ${leadFoe.name}`,
      spriteKey: leadFoeId,
      x: coords.x,
      y: coords.y,
      isBoss: Boolean(leadFoe.boss),
      metaLine: stage.unlockLabel
        ? `${foeSummary} • Desbloqueia: ${stage.unlockLabel}`
        : foeSummary,
      briefing: stage.introText,
    };
  });
}

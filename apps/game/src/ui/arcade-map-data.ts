import type { ArcadeChapterId, OpponentId } from "../game/types";

export interface MapNodeLayout {
  readonly oppId: OpponentId;
  readonly code: string;
  readonly x: number;
  readonly y: number;
  readonly isBoss?: boolean;
  readonly briefing: string;
}

export interface TerritoryLayout {
  readonly id: ArcadeChapterId;
  readonly labelX: number;
  readonly labelY: number;
  readonly path: string;
  readonly fill: string;
  readonly stroke: string;
}

export const MAP_TERRITORIES: readonly TerritoryLayout[] = [
  {
    id: "olavismo",
    labelX: 165,
    labelY: 398,
    path: "M 42,265 C 72,212 162,196 248,225 C 296,242 308,325 276,385 C 232,442 104,442 54,392 C 26,356 20,304 42,265 Z",
    fill: "rgba(180, 114, 24, 0.24)",
    stroke: "rgba(245, 158, 11, 0.55)",
  },
  {
    id: "esquerdismo",
    labelX: 465,
    labelY: 96,
    path: "M 262,126 C 318,74 472,62 586,92 C 668,114 686,182 648,242 C 594,284 440,298 326,272 C 254,252 224,168 262,126 Z",
    fill: "rgba(220, 38, 38, 0.22)",
    stroke: "rgba(248, 113, 113, 0.52)",
  },
  {
    id: "covardismo",
    labelX: 645,
    labelY: 404,
    path: "M 548,308 C 596,282 692,284 734,324 C 762,364 742,424 684,438 C 618,450 538,426 526,376 C 518,344 526,322 548,308 Z",
    fill: "rgba(113, 113, 122, 0.28)",
    stroke: "rgba(161, 161, 170, 0.55)",
  },
  {
    id: "oportunismo",
    labelX: 842,
    labelY: 132,
    path: "M 728,154 C 764,96 864,86 924,132 C 966,174 964,296 914,352 C 864,392 778,368 748,304 C 718,244 704,196 728,154 Z",
    fill: "rgba(153, 27, 27, 0.3)",
    stroke: "rgba(250, 204, 21, 0.58)",
  },
];

export const MAP_NODES: readonly MapNodeLayout[] = [
  {
    oppId: "velho_fascista",
    code: "1a",
    x: 118,
    y: 318,
    briefing:
      "Direto do além com cachimbo em brasa, espalhando teorias sobre fetos na Pepsi e negacionismo.",
  },
  {
    oppId: "nando_duo",
    code: "1b",
    x: 238,
    y: 268,
    briefing:
      "A dupla no cavalinho tenta atropelar a live com um Mustang de fibra de vidro batido e riffs de guitarra.",
  },
  {
    oppId: "tijolo",
    code: "2a",
    x: 332,
    y: 174,
    briefing:
      "Abre o capítulo do Esquerdismo jogando volumes de O Capital e chamando apoio aéreo na Praça Vermelha.",
  },
  {
    oppId: "f50",
    code: "2b",
    x: 432,
    y: 224,
    briefing:
      "Superioridade aérea no chat com chuva de mísseis F-50 e flood de BASED em velocidade supersônica.",
  },
  {
    oppId: "krupskaia",
    code: "2c",
    x: 526,
    y: 158,
    briefing:
      "Armada com megafone e nota de repúdio pronta para subir uma thread de 64 tweets no X.",
  },
  {
    oppId: "stalin_kawaii",
    code: "2d",
    x: 618,
    y: 214,
    briefing:
      "Revolucionário de teclado RGB pronto para dar Ratio + L e printar o surto pro servidor do Discord.",
  },
  {
    oppId: "capitao_burnout",
    code: "3a",
    x: 636,
    y: 356,
    briefing:
      "Sem bateria após 6 horas de live tentando contextualizar tudo — mas um grito na call pode mudar tudo.",
  },
  {
    oppId: "grande_lider",
    code: "4a",
    x: 794,
    y: 274,
    isBoss: true,
    briefing:
      "Sub-chefe do Oportunismo: acusa de sectarismo, racha o partido ao meio e tira a camisa no supino.",
  },
  {
    oppId: "stalin_vargas",
    code: "4b",
    x: 874,
    y: 196,
    isBoss: true,
    briefing:
      "A fusão final de duas cabeças: Plano Quinquenal, tanques, artilharia e banimento pra Sibéria com CLT.",
  },
];

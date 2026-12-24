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
    x: 84,
    y: 334,
    briefing:
      "Direto do além com cachimbo em brasa, espalhando conspirações sobre fetos na Pepsi, vacina e pandemia.",
  },
  {
    oppId: "nando_duo",
    code: "1b",
    x: 152,
    y: 258,
    briefing:
      "A dupla olavista no cavalinho tenta atropelar o canal com um Mustang de fibra de vidro batido e riffs de guitarra.",
  },
  {
    oppId: "pavanaton",
    code: "1c",
    x: 204,
    y: 356,
    briefing:
      "O Faraó do Capital chega coberto de ouro com sua pirâmide de argumentos e teorias absurdas sobre o início da vida.",
  },
  {
    oppId: "brasao_armas",
    code: "1d",
    x: 254,
    y: 256,
    isBoss: true,
    briefing:
      "Elmo templário, terno preto e Mitologia Soviética embaixo do braço: nega a ditadura, invoca cavaleiros e reescreve a história.",
  },
  {
    oppId: "tijolo",
    code: "2a",
    x: 332,
    y: 174,
    briefing:
      "Abre o Esquerdismo surfando no antipetismo e chamando a Cacatua pra 'apaziguar' depois de bater sozinho.",
  },
  {
    oppId: "f50",
    code: "2b",
    x: 432,
    y: 224,
    briefing:
      "Bombardeia qualquer figura da esquerda no Twitter repetindo discurso de 2013 como se o MBL estivesse certo.",
  },
  {
    oppId: "krupskaia",
    code: "2c",
    x: 526,
    y: 158,
    briefing:
      "Molecada barulhenta de DCE/MES pronta pra subir thread de 64 tweets destruindo quem não bajula o caudilho.",
  },
  {
    oppId: "stalin_kawaii",
    code: "2d",
    x: 618,
    y: 214,
    briefing:
      "Jura que vai pegar em armas no teclado RGB sem nunca ter lido Lênin — a doença infantil do comunismo em pessoa.",
  },
  {
    oppId: "capitao_burnout",
    code: "3a",
    x: 636,
    y: 356,
    briefing:
      "Esfaqueado pelas costas pelo Grande Líder, finge ser o 'adulto na sala' e se rende deixando o Pedro sozinho na linha de fogo.",
  },
  {
    oppId: "crepe",
    code: "4a",
    x: 746,
    y: 196,
    briefing:
      "O Trabalhista de Schrödinger: ajoelha pedindo aprovação do Grande Líder, jura que Ciro 2030 vai, passa pano pro PL e chama templário de 'companheiro equivocado'.",
  },
  {
    oppId: "gaiofato",
    code: "4b",
    x: 822,
    y: 176,
    briefing:
      "O Historiador do Desembarque e fiscal da pureza revolucionária: ataca a esquerda institucional, grita 'Errou o timing!' e 'E o cabeleireiro?!' esperando aplauso do Grande Líder.",
  },
  {
    oppId: "grande_lider",
    code: "4c",
    x: 804,
    y: 304,
    isBoss: true,
    briefing:
      "Caudilho oportunista: faz entrismo pra implodir partidos num projeto de poder pessoal e racha a tela inteira.",
  },
  {
    oppId: "stalin_vargas",
    code: "4d",
    x: 892,
    y: 238,
    isBoss: true,
    briefing:
      "A fusão final do nazbolismo de internet: mistura cirismo, getulismo, stalinismo e passa pano pra integralista em nome da 'frente patriótica'.",
  },
];

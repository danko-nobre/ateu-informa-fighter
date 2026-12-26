import type { ArcadeChapterId, OpponentId } from "../game/types";
import { assetUrl } from "../platform/asset-url";

export const ARCADE_WORLD_W = 2400;
export const ARCADE_WORLD_H = 640;

export interface MapNodeLayout {
  readonly id: string;
  readonly chapterId: ArcadeChapterId;
  readonly oppId?: OpponentId;
  readonly locked?: boolean;
  readonly code: string;
  readonly placeholderName?: string;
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
  readonly imageUrl: string;
}

export const MAP_TERRITORIES: readonly TerritoryLayout[] = [
  {
    id: "olavismo",
    labelX: 215,
    labelY: 138,
    path: "M 54,164 C 110,112 315,112 372,164 C 402,240 398,448 360,510 C 296,558 118,554 62,504 C 24,432 22,238 54,164 Z",
    fill: "rgba(180, 114, 24, 0.34)",
    stroke: "rgba(245, 158, 11, 0.72)",
    imageUrl: assetUrl("/stages/olavismo/background.jpg?v=1"),
  },
  {
    id: "oportunismo_direita",
    labelX: 595,
    labelY: 138,
    path: "M 432,164 C 490,114 695,114 756,164 C 786,244 782,450 742,510 C 676,556 498,554 440,504 C 402,434 400,238 432,164 Z",
    fill: "rgba(29, 78, 216, 0.36)",
    stroke: "rgba(96, 165, 250, 0.8)",
    imageUrl: assetUrl("/stages/olavismo/background.jpg?v=1"),
  },
  {
    id: "bolsonarismo",
    labelX: 1030,
    labelY: 138,
    path: "M 818,162 C 895,108 1170,108 1244,162 C 1278,242 1274,452 1232,512 C 1152,560 896,558 824,506 C 788,432 786,238 818,162 Z",
    fill: "rgba(202, 138, 4, 0.34)",
    stroke: "rgba(250, 204, 21, 0.75)",
    imageUrl: assetUrl("/stages/vale_do_nilo/background.webp?v=1"),
  },
  {
    id: "esquerdismo",
    labelX: 1515,
    labelY: 138,
    path: "M 1304,162 C 1384,108 1648,108 1724,162 C 1758,244 1754,452 1712,512 C 1630,560 1386,558 1312,506 C 1274,432 1272,238 1304,162 Z",
    fill: "rgba(220, 38, 38, 0.32)",
    stroke: "rgba(248, 113, 113, 0.72)",
    imageUrl: assetUrl("/stages/esquerdismo/background.jpg?v=1"),
  },
  {
    id: "covardismo",
    labelX: 1865,
    labelY: 138,
    path: "M 1776,184 C 1812,134 1918,134 1954,184 C 1974,256 1972,442 1946,498 C 1906,544 1816,542 1782,494 C 1758,430 1756,248 1776,184 Z",
    fill: "rgba(82, 82, 91, 0.42)",
    stroke: "rgba(161, 161, 170, 0.72)",
    imageUrl: assetUrl("/stages/covardismo/background.jpg?v=1"),
  },
  {
    id: "oportunismo_esquerda",
    labelX: 2180,
    labelY: 138,
    path: "M 2002,162 C 2076,108 2284,108 2354,162 C 2386,244 2382,452 2342,512 C 2266,560 2074,558 2008,506 C 1976,432 1974,238 2002,162 Z",
    fill: "rgba(153, 27, 27, 0.38)",
    stroke: "rgba(250, 204, 21, 0.78)",
    imageUrl: assetUrl("/stages/praca_vermelha/background.jpg?v=7"),
  },
];

export const MAP_NODES: readonly MapNodeLayout[] = [
  {
    id: "velho_fascista",
    chapterId: "olavismo",
    oppId: "velho_fascista",
    code: "1a",
    x: 130,
    y: 390,
    briefing:
      "Direto do além com cachimbo em brasa, espalhando conspirações sobre fetos na Pepsi, vacina e pandemia.",
  },
  {
    id: "nando_duo",
    chapterId: "olavismo",
    oppId: "nando_duo",
    code: "1b",
    x: 296,
    y: 266,
    briefing:
      "A dupla olavista no cavalinho tenta atropelar o canal com um Mustang de fibra de vidro batido e riffs de guitarra.",
  },
  {
    id: "brasao_armas",
    chapterId: "oportunismo_direita",
    oppId: "brasao_armas",
    code: "2a",
    x: 515,
    y: 382,
    isBoss: true,
    briefing:
      "Elmo templário, terno preto e Mitologia Soviética embaixo do braço: nega a ditadura, invoca cavaleiros e reescreve a história.",
  },
  {
    id: "oportunismo_direita_soon",
    chapterId: "oportunismo_direita",
    locked: true,
    code: "2b",
    placeholderName: "EM BREVE",
    x: 676,
    y: 258,
    briefing:
      "Novo desafiante do Oportunismo de Direita em preparação — pulado automaticamente na campanha atual.",
  },
  {
    id: "pavanaton",
    chapterId: "bolsonarismo",
    oppId: "pavanaton",
    code: "3a",
    x: 888,
    y: 386,
    briefing:
      "O Faraó do Capital chega coberto de ouro com sua pirâmide de argumentos e teorias absurdas sobre o início da vida.",
  },
  {
    id: "bolsonarismo_soon_1",
    chapterId: "bolsonarismo",
    locked: true,
    code: "3b",
    placeholderName: "EM BREVE",
    x: 992,
    y: 248,
    briefing:
      "Desafiante secreto do Bolsonarismo em desenvolvimento — pulado automaticamente na campanha atual.",
  },
  {
    id: "bolsonarismo_soon_2",
    chapterId: "bolsonarismo",
    locked: true,
    code: "3c",
    placeholderName: "EM BREVE",
    x: 1102,
    y: 404,
    briefing:
      "Desafiante secreto do Bolsonarismo em desenvolvimento — pulado automaticamente na campanha atual.",
  },
  {
    id: "bolsonarismo_soon_3",
    chapterId: "bolsonarismo",
    locked: true,
    code: "3d",
    placeholderName: "EM BREVE",
    x: 1196,
    y: 266,
    briefing:
      "Desafiante secreto do Bolsonarismo em desenvolvimento — pulado automaticamente na campanha atual.",
  },
  {
    id: "tijolo",
    chapterId: "esquerdismo",
    oppId: "tijolo",
    code: "4a",
    x: 1352,
    y: 404,
    briefing:
      "Abre o Esquerdismo surfando no antipetismo e chamando a Cacatua pra 'apaziguar' depois de bater sozinho.",
  },
  {
    id: "chimarrao",
    chapterId: "esquerdismo",
    oppId: "chimarrao",
    code: "4b",
    x: 1432,
    y: 244,
    briefing:
      "Cuia revolucionária da turminha do Tijolo e do Caça F-50: joga erva-mate a 80°C e grita 'bah tchê, based!' no Twitter.",
  },
  {
    id: "f50",
    chapterId: "esquerdismo",
    oppId: "f50",
    code: "4c",
    x: 1516,
    y: 410,
    briefing:
      "Bombardeia qualquer figura da esquerda no Twitter repetindo discurso de 2013 como se o MBL estivesse certo.",
  },
  {
    id: "krupskaia",
    chapterId: "esquerdismo",
    oppId: "krupskaia",
    code: "4d",
    x: 1602,
    y: 244,
    briefing:
      "Molecada barulhenta de DCE/MES pronta pra subir thread de 64 tweets destruindo quem não bajula o caudilho.",
  },
  {
    id: "stalin_kawaii",
    chapterId: "esquerdismo",
    oppId: "stalin_kawaii",
    code: "4e",
    x: 1682,
    y: 402,
    briefing:
      "Jura que vai pegar em armas no teclado RGB sem nunca ter lido Lênin — a doença infantil do comunismo em pessoa.",
  },
  {
    id: "capitao_burnout",
    chapterId: "covardismo",
    oppId: "capitao_burnout",
    code: "5a",
    x: 1865,
    y: 334,
    briefing:
      "Esfaqueado pelas costas pelo Grande Líder, finge ser o 'adulto na sala' e se rende deixando o Pedro sozinho na linha de fogo.",
  },
  {
    id: "crepe",
    chapterId: "oportunismo_esquerda",
    oppId: "crepe",
    code: "6a",
    x: 2042,
    y: 410,
    briefing:
      "O Trabalhista de Schrödinger: ajoelha pedindo aprovação do Grande Líder, jura que Ciro 2030 vai, passa pano pro PL e gira no ouroboros mamatório da panelinha.",
  },
  {
    id: "gaiofato",
    chapterId: "oportunismo_esquerda",
    oppId: "gaiofato",
    code: "6b",
    x: 2108,
    y: 244,
    briefing:
      "O Historiador do Desembarque e fiscal da pureza revolucionária: ataca a esquerda institucional, grita 'Errou o timing!' e esfaqueia mini Burnout pra subir o ego.",
  },
  {
    id: "pescador_mmt",
    chapterId: "oportunismo_esquerda",
    oppId: "pescador_mmt",
    code: "6c",
    x: 2180,
    y: 412,
    briefing:
      "O 'melhor economista do YouTube' (formado em história): diz que entre Haddad e Tarcísio prefere ir pescar e corre gravar vídeo na sequência passando pano pro Grande Líder.",
  },
  {
    id: "grande_lider",
    chapterId: "oportunismo_esquerda",
    oppId: "grande_lider",
    code: "6d",
    x: 2252,
    y: 244,
    isBoss: true,
    briefing:
      "Caudilho oportunista: faz entrismo pra implodir partidos num projeto de poder pessoal e racha a tela inteira.",
  },
  {
    id: "stalin_vargas",
    chapterId: "oportunismo_esquerda",
    oppId: "stalin_vargas",
    code: "6e",
    x: 2318,
    y: 406,
    isBoss: true,
    briefing:
      "A fusão final do nazbolismo de internet: mistura cirismo, getulismo, stalinismo e passa pano pra integralista em nome da 'frente patriótica'.",
  },
];

export function getMapNodeIndexForOppId(oppId: OpponentId): number {
  const idx = MAP_NODES.findIndex((n) => n.oppId === oppId);
  return idx >= 0 ? idx : 0;
}

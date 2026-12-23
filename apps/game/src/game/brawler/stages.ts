import type { OpponentId } from "../types";
import type { BrawlerEnemyConfig, BrawlerStageDef } from "./types";

export const BRAWLER_ZONE_WIDTH = 960;
export const BRAWLER_STAGE_COUNT = 4;
export const BRAWLER_WORLD_WIDTH = BRAWLER_ZONE_WIDTH * BRAWLER_STAGE_COUNT;
export const BRAWLER_LANE_TOP = 365;
export const BRAWLER_LANE_BOTTOM = 504;

export const BRAWLER_ENEMIES: Readonly<Record<OpponentId, BrawlerEnemyConfig>> = {
  velho_fascista: {
    id: "velho_fascista",
    name: "VELHO FASCISTA MORTO",
    hp: 62,
    speed: 132,
    damage: 9,
    windTicks: 24,
    recoveryTicks: 38,
    range: 92,
    xp: 45,
    color: "#a8a29e",
    drawSize: 184,
  },
  nando_duo: {
    id: "nando_duo",
    name: "NANDO & TEEN",
    hp: 86,
    speed: 146,
    damage: 11,
    windTicks: 26,
    recoveryTicks: 40,
    range: 102,
    xp: 65,
    color: "#ca8a04",
    drawSize: 190,
  },
  pavanaton: {
    id: "pavanaton",
    name: "PAVANATON",
    hp: 310,
    speed: 118,
    damage: 18,
    windTicks: 42,
    recoveryTicks: 54,
    range: 126,
    xp: 260,
    color: "#facc15",
    drawSize: 224,
    boss: true,
  },
  brasao_armas: {
    id: "brasao_armas",
    name: "BRASÃO DE ARMAS",
    hp: 96,
    speed: 148,
    damage: 12,
    windTicks: 24,
    recoveryTicks: 38,
    range: 100,
    xp: 75,
    color: "#b91c1c",
    drawSize: 192,
  },
  tijolo: {
    id: "tijolo",
    name: "TIJOLO",
    hp: 48,
    speed: 168,
    damage: 6,
    windTicks: 16,
    recoveryTicks: 32,
    range: 76,
    xp: 30,
    color: "#dc2626",
    drawSize: 158,
  },
  f50: {
    id: "f50",
    name: "CAÇA F-50",
    hp: 72,
    speed: 98,
    damage: 14,
    windTicks: 48,
    recoveryTicks: 64,
    range: 114,
    xp: 50,
    color: "#94a3b8",
    drawSize: 174,
  },
  krupskaia: {
    id: "krupskaia",
    name: "KRUPSKAIABOLADONA",
    hp: 94,
    speed: 112,
    damage: 10,
    windTicks: 36,
    recoveryTicks: 52,
    range: 205,
    xp: 75,
    color: "#f43f5e",
    drawSize: 182,
  },
  stalin_kawaii: {
    id: "stalin_kawaii",
    name: "STALIN_KAWAII_2007",
    hp: 102,
    speed: 138,
    damage: 10,
    windTicks: 24,
    recoveryTicks: 42,
    range: 108,
    xp: 80,
    color: "#a855f7",
    drawSize: 180,
  },
  capitao_burnout: {
    id: "capitao_burnout",
    name: "CAPITÃO BURNOUT",
    hp: 90,
    speed: 104,
    damage: 8,
    windTicks: 36,
    recoveryTicks: 56,
    range: 96,
    xp: 60,
    color: "#71717a",
    drawSize: 184,
  },
  grande_lider: {
    id: "grande_lider",
    name: "GRANDE LÍDER",
    hp: 245,
    speed: 130,
    damage: 18,
    windTicks: 38,
    recoveryTicks: 50,
    range: 128,
    xp: 185,
    color: "#ef4444",
    drawSize: 220,
    boss: true,
  },
  stalin_vargas: {
    id: "stalin_vargas",
    name: "STALIN-VARGAS",
    hp: 290,
    speed: 112,
    damage: 20,
    windTicks: 44,
    recoveryTicks: 56,
    range: 134,
    xp: 220,
    color: "#65a30d",
    drawSize: 224,
    boss: true,
  },
};

export const BRAWLER_STAGES: readonly BrawlerStageDef[] = [
  {
    index: 0,
    name: "Margens do Nilo",
    introText:
      "Pedro Ivo expõe ao vivo a pirâmide de argumentos de Pavanaton, o Faraó do Capital. Encurralado, o faraó foge pelo Vale do Nilo deixando uma escolta improvisada nas margens do rio.",
    preDialogue: [
      { speaker: "Pedro Ivo", text: "Você não me escapa com uma pirâmide de argumentos!" },
    ],
    clearText:
      "A primeira barreira caiu! Pedro encontra rastros de ouro na areia e desbloqueia a Refutação à distância.",
    clearDialogue: [
      { speaker: "Pedro Ivo", text: "Até escolta do olavismo e F-50 juntos? Vamos aos fatos!" },
    ],
    foes: ["velho_fascista", "tijolo", "f50"],
    unlockLabel: "XINGAR / REFUTAÇÃO",
    perks: [
      { id: "forca", title: "Argumento Incisivo", desc: "+15% de dano em socos e chutes" },
      { id: "vigor", title: "Resistência de Live", desc: "+30 de vida máxima" },
    ],
  },
  {
    index: 1,
    name: "Portal dos Escribas",
    introText:
      "Perto das ruínas, a linha auxiliar fecha a passagem com megafone, teclado RGB e Mustang réplica. Derrote todos para abrir caminho até o templo.",
    preDialogue: [
      { speaker: "Krupskaiaboladona", text: "A passagem está cancelada! Já abri nota de repúdio." },
      { speaker: "Stalin_Kawaii_2007", text: "Ratio + L! Você não vai alcançar o faraó." },
    ],
    clearText:
      "O megafone silencia e o teclado cai na areia. Pedro desbloqueia o Ban Hammer em área!",
    clearDialogue: [
      { speaker: "Pedro Ivo", text: "Muito discurso, pouca explicação. Agora chega de enrolação!" },
    ],
    foes: ["krupskaia", "stalin_kawaii", "nando_duo"],
    unlockLabel: "BAN HAMMER (ÁREA)",
    perks: [
      { id: "recarga", title: "Réplica Rápida", desc: "-20% de recarga nos poderes" },
      { id: "vigor", title: "Fôlego para a Live", desc: "+30 de vida máxima" },
    ],
  },
  {
    index: 2,
    name: "Guarda do Templo",
    introText:
      "Na entrada do templo, o Grande Líder salta na frente bloqueando o caminho enquanto Pavanaton corre para dentro do palácio dourado.",
    preDialogue: [
      { speaker: "Grande Líder", text: "NEOLIBERAL! RACHE IMEDIATAMENTE! EU SOU O LÍDER!!!" },
      { speaker: "Pedro Ivo", text: "Que bela aliança de conveniência, hein?" },
    ],
    clearText:
      "O Grande Líder cai e o portão do palácio se abre. Pedro desbloqueia o Ultimate: Calma é o Caralho!",
    clearDialogue: [
      { speaker: "Pedro Ivo", text: "Agora sim, Faraó, vamos resolver isso de uma vez!" },
    ],
    foes: ["grande_lider", "tijolo"],
    unlockLabel: "ULTIMATE: CALMA É O CARALHO!",
    perks: [
      { id: "especial", title: "Fúria do Debate", desc: "+25% de dano nos poderes especiais" },
      { id: "vigor", title: "Último Fôlego", desc: "+30 de vida máxima" },
    ],
  },
  {
    index: 3,
    name: "Palácio do Faraó",
    introText:
      "Dentro do palácio dourado, Pavanaton não tem mais para onde fugir. Coberto de ouro, ele prepara sua chuva de moedas e a infame Teoria do Útero.",
    preDialogue: [
      {
        speaker: "Pavanaton",
        text: "Contemple meu capital! E a minha extraordinária teoria do útero!",
      },
      { speaker: "Pedro Ivo", text: "O ouro não substitui argumento, Faraó!" },
    ],
    clearText:
      "As moedas do Faraó se espalham pelo chão do palácio! A escolta inteira recuou e a denúncia está pronta para a próxima live.",
    clearDialogue: [
      { speaker: "Pedro Ivo", text: "O faraó caiu! Beijo no coração de todos, falou, valeu!" },
    ],
    foes: ["pavanaton"],
    unlockLabel: null,
    perks: [],
  },
];

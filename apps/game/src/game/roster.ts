import type { ChatAuthor, OpponentDefinition, PedroRant } from "./types";

export const OPPONENTS: readonly OpponentDefinition[] = [
  {
    id: "tijolo",
    name: "TIJOLO DA REVOLUÇÃO",
    shortName: "TIJOLO",
    handle: "@tijolo_da_revolucao",
    stage: "kremlin",
    color: "#dc2626",
    hp: 96,
    speed: 3.4,
    aggr: 0.45,
    specialName: "CAÇA F-50!",
    specialType: "jet",
    projText: "O CAPITAL!",
    taunts: ["BASED", "MOGGADO", "PETISTA!", "REVISIONISMO!", "CHAMEI O F-50!"],
    winQuote: "Não adianta discutir sem ler os 3 volumes de O Capital e sem apoio aéreo!",
    pedroWinQuote: "Um TIJOLO querendo me dar aula de história?! Vai catar coquinho, rapaz!",
  },
  {
    id: "f50",
    name: "CAÇA F-50",
    shortName: "CAÇA F-50",
    handle: "@caca_f50_proletario",
    stage: "kremlin",
    color: "#475569",
    hp: 104,
    speed: 4.2,
    aggr: 0.54,
    specialName: "MÍSSEIS F-50!",
    specialType: "f50_missiles",
    projText: "MÍSSIL F-50",
    taunts: ["BASED!", "VRRRUUUUM!", "RADAR TRAVADO!", "MOGGADO DO AR!"],
    winQuote: "Superioridade aérea total no chat! Nenhum argumento aguenta um míssil F-50!",
    pedroWinQuote: "Derrubei até o CAÇA F-50 na base do soco e do Ban Hammer!",
  },
  {
    id: "krupskaia",
    name: "KRUPSKAIABOLADONA",
    shortName: "KRUPSKAIA",
    handle: "@krupskaiaboladona",
    stage: "training",
    color: "#e11d48",
    hp: 108,
    speed: 3.9,
    aggr: 0.58,
    specialName: "NOTA DE REPÚDIO!",
    specialType: "walltext",
    projText: "NOTA DE REPÚDIO",
    taunts: ["ABRI FIO NO X!", "VOU TE CANCELAR NO X!", "VOU CHAMAR O DCE!"],
    winQuote: "Já subi uma thread de 64 tweets com foto de anime explicando sua refutação!",
    pedroWinQuote: "Manda a nota de repúdio pro meu e-mail que eu leio na live das 3h!",
  },
  {
    id: "stalin_kawaii",
    name: "STALIN_KAWAII_2007",
    shortName: "STALIN_07",
    handle: "@stalin_kawaii_2007",
    stage: "training",
    color: "#9333ea",
    hp: 114,
    speed: 4.3,
    aggr: 0.66,
    specialName: "RATIO + L + RGB!",
    specialType: "ratio",
    projText: "RATIO + L",
    taunts: ["PRINTADO PRO DISCORD!", "UWU REVOLUÇÃO!", "VAI CHORAR?"],
    winQuote: "Printei teu surto na live e mandei no servidor do Discord! Ratio + L!",
    pedroWinQuote: "Nasceu em 2007, usa foto de anime UwU e quer fazer revolução no teclado RGB!",
  },
  {
    id: "capitao_burnout",
    name: "CAPITÃO BURNOUT",
    shortName: "CAP. BURNOUT",
    handle: "@historia_publica",
    stage: "training",
    color: "#27272a",
    hp: 118,
    speed: 3.5,
    aggr: 0.56,
    specialName: "LIVE DE 6 HORAS!",
    specialType: "lecture",
    projText: "CONTEXTO HISTÓRICO",
    taunts: ["TÔ EXAUSTO...", "PRECISO DE CAFÉ...", "VAMOS CONTEXTUALIZAR..."],
    winQuote: "Pessoal, tô sem bateria nenhuma... mas historicamente falando você perdeu.",
    pedroWinQuote:
      'HAHAHAHA! O Grande Líder só gritou "SECTÁRIO!" e o Capitão Burnout já se rendeu de W.O.!',
  },
  {
    id: "grande_lider",
    name: "GRANDE LÍDER",
    shortName: "GRANDE LÍDER",
    handle: "@grande_lider_oficial",
    stage: "training",
    color: "#991b1b",
    hp: 142,
    speed: 4.2,
    aggr: 0.78,
    specialName: "SECTÁRIO!!",
    specialType: "sectario_wave",
    projText: "SECTÁRIO!!",
    taunts: [
      "SECTÁRIO!!",
      "ISSO AÍ É OLAVISMO!!",
      "NEOLIBERAL SAFADO!!",
      "FALTOU VONTADE!!",
      "ISSO AÍ É RACISMO!!",
    ],
    winQuote: "Faltou leitura de base, faltou disciplina e faltou treino no supino!",
    pedroWinQuote:
      "Derrubei o Grande Líder mesmo sem camisa! Mas espera... quem tá no topo da torre?!",
  },
  {
    id: "stalin_vargas",
    name: "STALIN-VARGAS",
    shortName: "STALIN-VARGAS",
    handle: "@estado_novo_urss",
    stage: "kremlin",
    color: "#4d5d2b",
    hp: 165,
    speed: 3.6,
    aggr: 0.8,
    specialName: "BANIMENTO PARA SIBÉRIA!",
    specialType: "siberia",
    projText: "SIBÉRIA!",
    taunts: [
      "SAIO DA VIDA PRA ENTRAR NA HISTÓRIA!",
      "VAI PRA SIBÉRIA!",
      "COLETIVIZAÇÃO TOTAL!",
      "CLT E GULAG!",
    ],
    winQuote:
      "O Plano Quinquenal do Estado Novo prevaleceu! Agora você foi banido pra Sibéria com carteira assinada!",
    pedroWinQuote:
      "ZERADO DE VERDADE!! Derrubei até o STALIN-VARGAS de duas cabeças! Agora sim acabou a live das 3 da manhã!",
  },
];

export const PEDRO_RANTS: readonly PedroRant[] = [
  { text: "CALMA É O CARALHO!", voice: "pedro_calma", orb: "CALMA É O CARALHO!" },
  { text: "VAI TOMAR NO CU!", voice: "pedro_vtnc", orb: "VAI TOMAR NO CU!" },
  { text: "SEU CRETINO!", voice: "pedro_seu_cretino", orb: "SEU CRETINO!" },
  {
    text: "CARALHO SEU MOLEQUE DE FOTO DE ANIME!!",
    voice: "pedro_anime",
    orb: "MOLEQUE DE ANIME!",
  },
  { text: "SAI DO DCE E VAI LER!", voice: "pedro_dce", orb: "SAI DO DCE!" },
  { text: "TU NEM LEU O LIVRO, ANIMAL!!", voice: "pedro_livro", orb: "NEM LEU O LIVRO!" },
  { text: "PARA DE FALAR MERDA!", voice: "pedro_merda", orb: "PARA DE MERDA!" },
];

export const CHAT_NICKS: readonly ChatAuthor[] = [
  { name: "ateu_raiz", color: "#60a5fa" },
  { name: "tijolo_da_revolucao", color: "#f87171" },
  { name: "krupskaiaboladona", color: "#f472b6" },
  { name: "lenin_do_leblon", color: "#fb923c" },
  { name: "viewer_das_3h", color: "#34d399" },
  { name: "mod_do_canal", color: "#facc15" },
  { name: "marxista_de_condominio", color: "#c084fc" },
  { name: "soberana_member", color: "#ef4444" },
];

export const AMBIENT_CHAT_LINES: readonly string[] = [
  "KKKKKKK O PEDRO NÃO AGUENTA MAIS",
  "MANDA ELE LER A FONTE PEDRO!!",
  "isso aí é revisionismo histórico",
  "foto de anime = opinião anulada",
  "BAN HAMMER NELE!! 🔨",
  "cadê o Grande Líder pra chamar de sectário??",
  "3h da manhã e o chat pegando fogo",
];

export function getOpponentByIndex(index: number): OpponentDefinition {
  const clamped = Math.max(0, Math.min(OPPONENTS.length - 1, index));
  const opp = OPPONENTS[clamped];
  if (!opp) {
    throw new RangeError(`Opponent index out of range: ${index}`);
  }
  return opp;
}

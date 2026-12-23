import type { ArcadeChapter, ChatAuthor, OpponentDefinition, OpponentId, PedroRant } from "./types";

export const OPPONENTS: readonly OpponentDefinition[] = [
  {
    id: "velho_fascista",
    name: "VELHO FASCISTA MORTO",
    shortName: "VELHO MORTO",
    handle: "@guru_do_cachimbo",
    stage: "training",
    color: "#78716c",
    hp: 96,
    speed: 3.5,
    aggr: 0.48,
    sizeClass: "medium",
    archetype: "trapper",
    specialName: "BAFORADA FILOSÓFICA!!",
    specialType: "pipe_smoke",
    projText: "GLOBALISTAS!!",
    taunts: [
      "VOCÊ É BURRO, MAS NÃO PRECISA CONTINUAR SENDO!",
      "VOCÊ É UM ANALFABETO FUNCIONAL!!",
      "A PEPSI USA FETOS ABORTADOS!!",
      "A TERRA É PLANA!",
      "TUDO CULPA DO FORO DE SÃO PAULO!!",
      "COMPRE MEU CURSO DO ALÉM!!",
    ],
    winQuote:
      "Você não está preparado para esta conversa! Tudo faz parte do Foro de São Paulo - agora assine o COF do além e pare de tomar Pepsi!",
    pedroWinQuote:
      "Anos desmontando esse charlatanismo olavista no canal: negou pandemia, negou vacina, falou de feto na Pepsi e hoje só sobrou o cachimbo!",
  },
  {
    id: "nando_duo",
    name: "NANDO MOURA & NANDO MOURA TEEN",
    shortName: "NANDO & TEEN",
    handle: "@mestres_do_mustang",
    stage: "training",
    color: "#a16207",
    hp: 106,
    speed: 3.9,
    aggr: 0.58,
    sizeClass: "medium",
    archetype: "mixup",
    specialName: "MUSTANG DA SHOPEE!!",
    specialType: "fake_mustang",
    projText: "MUSTANG FAKE!",
    taunts: [
      "PARA DE APERTAR MEU SACO, SUPER TEEN!!",
      "QUE PORCARIA É ESSA?!",
      "TÁ NA GARANTIA DA SHOPEE!!",
      "SUPER TEEN, PEGA A GUITARRA!!",
      "A FIBRA DE VIDRO AGUENTA!!",
      "NÃO É OPALA, É MUSTANG!!",
    ],
    winQuote:
      "Review nota zero! Mais um produto reprovado! Super Teen, pode embalar que eu avisei que era de fibra de vidro!",
    pedroWinQuote:
      "Dois olavistas no cavalinho tentando vender curso com um Mustang de fibra de vidro batido! Não é possível!",
  },
  {
    id: "pavanaton",
    name: "PAVANATON — FARAÓ DO CAPITAL",
    shortName: "PAVANATON",
    handle: "@farao_do_capital",
    stage: "training",
    color: "#eab308",
    hp: 126,
    speed: 3.1,
    aggr: 0.56,
    sizeClass: "large",
    archetype: "big_body",
    specialName: "MOEDA DO FARAÓ!!",
    specialType: "golden_coin",
    projText: "CAPITAL!!",
    taunts: [
      "CONTEMPLE MEU CAPITAL!!",
      "A VIDA COMEÇA NO MEU ÚTERO!!",
      "SOU ESPECIALISTA EM CAPITALISMO!!",
      "PIRÂMIDE DE ARGUMENTOS!!",
      "OLHA ESSE OURO TODO!!",
    ],
    winQuote:
      "Contemple meu capital e minha extraordinária teoria do útero! Ninguém vence o Faraó do Vale do Nilo!",
    pedroWinQuote:
      "Ouro de mentira não substitui argumento, Faraó! Mais um olavista charlatão desmontado ao vivo no canal!",
  },
  {
    id: "brasao_armas",
    name: "BRASÃO DE ARMAS",
    shortName: "BRASÃO",
    handle: "@brasao_de_armas",
    stage: "training",
    color: "#b91c1c",
    hp: 114,
    speed: 3.8,
    aggr: 0.6,
    sizeClass: "medium",
    archetype: "bait_punish",
    specialName: "FONTE: CONFIA NO PAI!!",
    specialType: "templar_lore",
    projText: "FONTE: CONFIA!",
    taunts: [
      "BOM MESMO ERA NO BRASIL IMPÉRIO...",
      "NÃO EXISTIU DITADURA!!",
      "A ESCRAVIDÃO É CULPA DOS AFRICANOS!!",
      "OS ESPARTANOS ERAM GAYS E EU PROVO!!",
      "FONTE: CONFIA NO PAI!!",
      "COMPRE MITOLOGIA SOVIÉTICA!!",
    ],
    winQuote:
      "Eu gostaria de agradecer ao meu melhor amigo, parceiro e sócio... eu mesmo. Não encontramos evidências de que você participou desta luta.",
    pedroWinQuote:
      'Revisionismo histórico de YouTube vestido de templário! Fica aí dizendo que "Ditadura não existiu" e que "escravidão é culpa dos africanos", mas a fonte é \'confia\' - vai estudar história de verdade!',
  },
  {
    id: "tijolo",
    name: "TIJOLO DA REVOLUÇÃO",
    shortName: "TIJOLO",
    handle: "@tijolo_da_revolucao",
    stage: "kremlin",
    color: "#dc2626",
    hp: 98,
    speed: 4.4,
    aggr: 0.72,
    sizeClass: "small",
    archetype: "rushdown",
    specialName: "CAÇA F-50!",
    specialType: "jet",
    projText: "O CAPITAL!",
    taunts: ["BASED!", "MOGGADO!", "LULA NEOLIBERAL!", "NUNCA FEZ NADA!", "CHAMEI A CACATUA!"],
    winQuote:
      "Moggado! O governo Lula é neoliberal e nunca fez nada pelo povo brasileiro - agora segura a Cacatua vindo apaziguar depois que eu já te espanquei!",
    pedroWinQuote:
      "Moleque de DCE que nunca leu Lênin, surfa no antipetismo e ainda chama a Cacatua pra fingir que é o adulto na sala!",
  },
  {
    id: "f50",
    name: "CAÇA F-50",
    shortName: "CAÇA F-50",
    handle: "@caca_f50_proletario",
    stage: "kremlin",
    color: "#475569",
    hp: 106,
    speed: 4.3,
    aggr: 0.54,
    sizeClass: "medium",
    archetype: "zoner",
    specialName: "MÍSSEIS F-50!",
    specialType: "f50_missiles",
    projText: "MÍSSIL F-50",
    taunts: ["BASED!", "MBL TAVA CERTO!", "RADAR TRAVADO!", "MOGGADO DO AR!", "VRRRUUUUM!"],
    winQuote:
      "Superioridade aérea no Twitter! Mais um nome da esquerda fritado a mísseis de antipetismo!",
    pedroWinQuote:
      "Ficam 24 horas no Twitter repetindo discurso do MBL de 2013 achando que vão fazer revolução de caça F-50!",
  },
  {
    id: "krupskaia",
    name: "KRUPSKAIABOLADONA",
    shortName: "KRUPSKAIA",
    handle: "@krupskaiaboladona",
    stage: "training",
    color: "#e11d48",
    hp: 102,
    speed: 4.3,
    aggr: 0.64,
    sizeClass: "small",
    archetype: "footsies",
    specialName: "NOTA DE REPÚDIO!",
    specialType: "walltext",
    projText: "NOTA DE REPÚDIO",
    taunts: [
      "ABRI FIO NO X!",
      "VOU DESTRUIR TUA REPUTAÇÃO!",
      "VOU CHAMAR O DCE!",
      "ISSO É CONCILIAÇÃO!",
    ],
    winQuote:
      "Já subi thread de 64 tweets com foto de anime destruindo sua reputação - ou lambe as bolas do Grande Líder ou tá cancelado!",
    pedroWinQuote:
      "A tática de sempre: fritam qualquer figura da esquerda que não bajula o caudilho, fingindo revolução no DCE! Ninguém vai pautar esse canal!",
  },
  {
    id: "stalin_kawaii",
    name: "STALIN_KAWAII_2007",
    shortName: "STALIN_07",
    handle: "@stalin_kawaii_2007",
    stage: "training",
    color: "#9333ea",
    hp: 94,
    speed: 5.1,
    aggr: 0.76,
    sizeClass: "small",
    archetype: "pixie",
    specialName: "RATIO + L + RGB!",
    specialType: "ratio",
    projText: "RATIO + L",
    taunts: ["PRINTADO PRO DISCORD!", "UwU REVOLUÇÃO!", "VOU DESINSCREVER!", "VAI CHORAR?"],
    winQuote:
      "Printei pro Discord e organizei desinscrição em massa lá no Reddit! Ratio + L, conciliação não passa aqui UwU!",
    pedroWinQuote:
      "Moleque de foto de anime que jura que vai pegar em armas mas nunca leu Lênin - e acha que ameaçar desinscrição vai pautar esse canal!",
  },
  {
    id: "capitao_burnout",
    name: "CAPITÃO BURNOUT",
    shortName: "CAP. BURNOUT",
    handle: "@historia_publica",
    stage: "training",
    color: "#27272a",
    hp: 124,
    speed: 3.3,
    aggr: 0.44,
    sizeClass: "medium",
    archetype: "bait_punish",
    specialName: "LIVE DE 6 HORAS!",
    specialType: "lecture",
    projText: "ADULTO NA SALA",
    taunts: [
      "TÔ EXAUSTO...",
      "SOU O ADULTO NA SALA...",
      "VAMOS CONTEXTUALIZAR...",
      "PRECISO ME ESCONDER...",
    ],
    winQuote:
      "Pessoal, eu sou o adulto na sala... não vou me meter em briga de internet porque tô sem bateria.",
    pedroWinQuote:
      "Tomou facada nas costas do Grande Líder, fingiu que era o adulto na sala e me largou segurando a porrada sozinho! Conciliador não - vendido! Tô usando o argumento filosófico de Xenofonte!",
  },
  {
    id: "grande_lider",
    name: "GRANDE LÍDER",
    shortName: "GRANDE LÍDER",
    handle: "@grande_lider_oficial",
    stage: "training",
    color: "#991b1b",
    hp: 158,
    speed: 3.9,
    aggr: 0.88,
    sizeClass: "large",
    archetype: "rushdown",
    specialName: "EU SOU O GRANDE LÍDERRRRRRRRRR!!!!!!!!!!",
    specialType: "sectario_wave",
    projText: "NEOLIBERAL!",
    taunts: [
      "CARL SCHMITT É GIGANTE!",
      "NEOLIBERAL!",
      "E O PATÊ HEIN?!",
      "LULA É NEOLIBERAL!",
      "ISSO É DESVIO ELEITOREIRO!",
      "RACHE IMEDIATAMENTE!",
      "FALTA LÍDER!",
      "EU SOU O LÍDER!!!",
      "EU SOU O GRANDE LÍDERRRRRRRRRR!!!!!!!!!!",
    ],
    winQuote:
      "Faltou líder, faltou supino e faltou se ajoelhar pro meu projeto de poder! Agora a esquerda inteira vai se unir em volta de MIM!",
    pedroWinQuote:
      "Caudilho oportunista! Faz entrismo, tenta implodir partido, frita a esquerda inteira num projeto de poder pessoal e ainda acusa os outros de sectarismo! Esse canal não vai parar de denunciar essa canalhice!",
  },
  {
    id: "stalin_vargas",
    name: "STALIN-VARGAS",
    shortName: "STALIN-VARGAS",
    handle: "@projeto_nacional_v47",
    stage: "kremlin",
    color: "#4d5d2b",
    hp: 175,
    speed: 2.9,
    aggr: 0.78,
    sizeClass: "large",
    archetype: "grappler",
    specialName: "FRENTE PATRIÓTICA!!",
    specialType: "siberia",
    projText: "ENTREGUISTA!",
    taunts: [
      "NEM MOSCOU, NEM WASHINGTON. FORTALEZA!!",
      "NÃO É FASCISMO, É UMA FRENTE PATRIÓTICA!!",
      "O BRASIL PRECISA DE UM HOMEM FORTE E UM BNDES FORTE!!",
      "VOCÊ É UM ENTREGUISTA COM SKIN DE REVOLUCIONÁRIO!!",
      "LEIA ALBERTO PASQUALINI, SEU LIBERAL!!",
      "PODE FICAR COM A CAMISA VERDE, EU FICO COM A PETROBRAS!!",
      "NÃO EXISTE CONTRADIÇÃO, É DIALÉTICA!!",
    ],
    winQuote:
      "A unidade nacional foi restaurada! Conseguimos unir o bolchevique, o integralista e o projeto nacional v47 - quem discordar é entreguista e será convidado a se retirar!",
    pedroWinQuote:
      "ZERADO!! Quatro anos desmontando olavismo, esquerdismo infantil, covardia de adulto na sala e esse nazbolismo trabalhista que passa pano pra integralista em nome do 'projeto nacional'! Beijo no coração de todos, falou, valeu, até mais!",
  },
];

export const ARCADE_CHAPTERS: readonly ArcadeChapter[] = [
  {
    id: "olavismo",
    number: 1,
    title: "Olavismo",
    subtitle: "Cachimbo, Mustang réplica, Faraó do Capital e revisionismo templário",
    accent: "#a16207",
    opponentIds: ["velho_fascista", "nando_duo", "pavanaton", "brasao_armas"],
  },
  {
    id: "esquerdismo",
    number: 2,
    title: "Esquerdismo",
    subtitle: "Webcomunistas, apoio aéreo F-50 e threads de 64 tweets",
    accent: "#dc2626",
    opponentIds: ["tijolo", "f50", "krupskaia", "stalin_kawaii"],
  },
  {
    id: "covardismo",
    number: 3,
    title: "Covardismo",
    subtitle: "Live de 6 horas, zero bateria e rendição instantânea",
    accent: "#52525b",
    opponentIds: ["capitao_burnout"],
  },
  {
    id: "oportunismo",
    number: 4,
    title: "Oportunismo",
    subtitle: "Acusação de sectarismo sem camisa e a fusão final",
    accent: "#991b1b",
    opponentIds: ["grande_lider", "stalin_vargas"],
  },
];

export function getOpponentIndexById(id: OpponentId): number {
  const idx = OPPONENTS.findIndex((opp) => opp.id === id);
  if (idx < 0) {
    throw new RangeError(`Opponent not found: ${id}`);
  }
  return idx;
}

export function getChapterForOpponent(id: OpponentId): ArcadeChapter {
  const chapter = ARCADE_CHAPTERS.find((c) => c.opponentIds.includes(id));
  if (!chapter) {
    throw new RangeError(`Chapter not found for opponent: ${id}`);
  }
  return chapter;
}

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
  { text: "SUA PUTA!!!", voice: "pedro_puta", orb: "SUA PUTA!!!" },
  { text: "SUA PUTA DE YOUTUBER!", voice: "pedro_puta_youtuber", orb: "PUTA DE YOUTUBER!" },
  {
    text: "EU VOU AÍ NA SUA CASA TE ESFAQUEAR!!!",
    voice: "pedro_esfaquear",
    orb: "TE ESFAQUEAR!!!",
  },
  { text: "CÍNICO DO CARALHO!!!", voice: "pedro_cinico", orb: "CÍNICO DO CARALHO!" },
  { text: "CADELA DE YOUTUBER!", voice: "pedro_cadela", orb: "CADELA DE YOUTUBER!" },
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
  "NINGUÉM VAI PAUTAR ESSE CANAL!!",
  "KKKKKKK O PEDRO NÃO AGUENTA MAIS",
  "tô usando o argumento filosófico de Xenofonte KKKKK",
  "fingindo que é o adulto na sala de novo...",
  "youtuber é sensível a view!!",
  "a Cacatua só aparece pra apaziguar depois que um lado já apanhou",
  "nunca leu Esquerdismo, Doença Infantil do Comunismo",
  "foto de anime = opinião anulada",
  "e de vez em quando a gente vai falar grego",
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

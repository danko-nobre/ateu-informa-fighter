import type {
  ArcadeChapter,
  ChatAuthor,
  FighterArchetype,
  FighterId,
  OpponentDefinition,
  OpponentId,
  PedroRant,
  PlayerDefinition,
  PlayerId,
  SizeClass,
  StageId,
} from "./types";

export interface FighterProfile {
  readonly id: FighterId;
  readonly name: string;
  readonly shortName: string;
  readonly color: string;
  readonly stage: StageId;
  readonly playableHp: number;
  readonly speed: number;
  readonly aggr: number;
  readonly sizeClass: SizeClass;
  readonly archetype: FighterArchetype;
  readonly specialName: string;
  readonly uniqueName: string;
  readonly ultimateName: string;
  readonly taunts: readonly string[];
  readonly winQuote: string;
}

export const PLAYER_ROSTER: readonly PlayerDefinition[] = [
  {
    id: "pedro",
    name: "PEDRO IVO",
    shortName: "PEDRO IVO",
    title: "Ateu Informa",
    color: "#22d3ee",
    specialName: "XINGAR",
    ultimateName: "BAN HAMMER!!",
    unlockHint: null,
  },
  {
    id: "pedro_evil",
    name: "PEDRO EVIL DOURADO",
    shortName: "PEDRO EVIL",
    title: "O Profeta da Clareza",
    color: "#facc15",
    specialName: "RAIO DA CLAREZA!!",
    ultimateName: "MAGNÂNIMO SAPO DOURADO!!",
    unlockHint: "Zere o Arcade no Hardcore para desbloquear",
  },
];

export function getPlayerDefinition(id: PlayerId): PlayerDefinition {
  const found = PLAYER_ROSTER.find((p) => p.id === id) ?? PLAYER_ROSTER[0];
  if (!found) {
    throw new RangeError(`Player not found: ${id}`);
  }
  return found;
}

export const OPPONENTS: readonly OpponentDefinition[] = [
  {
    id: "velho_fascista",
    name: "VELHO FASCISTA MORTO",
    shortName: "VELHO MORTO",
    handle: "@guru_do_cachimbo",
    stage: "olavismo",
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
    stage: "olavismo",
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
      "Dois olavistas no cavalinho tentando vender curso pra otário com um Mustang de fibra de vidro batido! Não é possível!",
  },
  {
    id: "brasao_armas",
    name: "BRASÃO DE LACRAS",
    shortName: "BRASÃO",
    handle: "@brasao_de_lacras",
    stage: "olavismo",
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
    id: "pavanaton",
    name: "PAVANATON — FARAÓ DO CAPITAL",
    shortName: "PAVANATON",
    handle: "@farao_do_capital",
    stage: "nile",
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
      "Ouro de mentira não substitui argumento, Faraó! Mais um charlatão desmontado ao vivo no canal!",
  },
  {
    id: "deputado_reels",
    name: "DEPUTADO REELS",
    shortName: "DEP. REELS",
    handle: "@deputado_reels",
    stage: "olavismo",
    color: "#2563eb",
    hp: 112,
    speed: 4.1,
    aggr: 0.66,
    sizeClass: "medium",
    archetype: "zoner",
    specialName: "JATO DE BOSTA + REELS!!",
    specialType: "reels_poop",
    projText: "PIX TAXADO!",
    taunts: [
      "FALA GALERA!! O PIX VAI SER TAXADO!!",
      "ISSO É UMA TENTATIVA DE CENSURA!!",
      "COMPARTILHA ESSE REELS COM TODO MUNDO!!",
      "OLHA ESSE LAUDO DA PF QUE EU ACHEI NO STORY!!",
      "A ESQUERDA NÃO QUER QUE VOCÊ VEJA ISSO!!",
      "HOJE EU ME SINTO A DEPUTADA NIKOLE!!",
    ],
    winQuote:
      "Compartilha esse vídeo com todo mundo! Não aprovei um projeto útil, mas bati 200 milhões de views falando bosta no Instagram!",
    pedroWinQuote:
      "Mandato inteiro feito de corte de 15 segundos, mentira do Pix, laudo falso de IA e peruca na tribuna — larga o celular e vai trabalhar!",
  },
  {
    id: "tijolo",
    name: "TIJOLO DA REVOLUÇÃO",
    shortName: "TIJOLO",
    handle: "@tijolo_da_revolucao",
    stage: "esquerdismo",
    color: "#dc2626",
    hp: 98,
    speed: 4.4,
    aggr: 0.72,
    sizeClass: "medium",
    archetype: "rushdown",
    specialName: "CAÇA F-50!",
    specialType: "jet",
    projText: "O CAPITAL!",
    taunts: [
      "BASED!",
      "MOGGADO!",
      "LULA NEOLIBERAL!",
      "NUNCA FEZ NADA PELOS TRABALHADORES!",
      "CHAMEI A CACATUA!",
    ],
    winQuote:
      "Moggado! O governo Lula é neoliberal e nunca fez nada pelo povo brasileiro - agora segura a Cacatua vindo apaziguar depois que eu já te espanquei!",
    pedroWinQuote:
      "Moleque de DCE que nunca leu Lênin, surfa no antipetismo e ainda chama a Cacatua pra fingir superioridade!",
  },
  {
    id: "chimarrao",
    name: "CHIMARRÃO DA REVOLUÇÃO",
    shortName: "CHIMARRÃO",
    handle: "@chimarrao_da_revolucao",
    stage: "esquerdismo",
    color: "#15803d",
    hp: 100,
    speed: 4.2,
    aggr: 0.68,
    sizeClass: "medium",
    archetype: "trapper",
    specialName: "ERVA-MATE FERVENTE!!",
    specialType: "mate_boil",
    projText: "BAH TCHÊ!",
    taunts: [
      "BAH TCHÊ!! BASED!!",
      "LULA NEOLIBERAL, GURI!!",
      "MATE AMARGO CONTRA A CONCILIAÇÃO!!",
      "CHAMEI O TIJOLO E O F-50!!",
      "MOGGADO NO DCE DO SUL!!",
    ],
    winQuote:
      "Bah tchê, moggado no chimarrão! O governo é neoliberal e nunca fez nada — agora toma esse mate a 80 graus junto com a turminha do Tijolo e do F-50!",
    pedroWinQuote:
      "Mais um personagem meme da turminha do Tijolo e do Caça F-50! Ficam tomando chimarrão no Twitter repetindo antipetismo e achando que estão fazendo revolução!",
  },
  {
    id: "f50",
    name: "CAÇA F-50",
    shortName: "CAÇA F-50",
    handle: "@caca_f50_proletario",
    stage: "esquerdismo",
    color: "#475569",
    hp: 106,
    speed: 4.3,
    aggr: 0.54,
    sizeClass: "medium",
    archetype: "zoner",
    specialName: "MÍSSEIS F-50!",
    specialType: "f50_missiles",
    projText: "MÍSSIL F-50",
    taunts: [
      "CRL TU É MUITO CÍNICO!!",
      "BASED!",
      "MBL TAVA CERTO!",
      "RADAR TRAVADO!",
      "MOGGADO DO AR!",
      "VRRRUUUUM!",
    ],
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
    stage: "esquerdismo",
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
    stage: "esquerdismo",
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
    stage: "covardismo",
    color: "#27272a",
    hp: 124,
    speed: 3.7,
    aggr: 0.25,
    sizeClass: "medium",
    archetype: "frouxo",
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
      "Tomou facada nas costas do Grande Líder, fingiu que era o adulto na sala e me largou segurando a porrada sozinho!",
  },
  {
    id: "crepe",
    name: "CREPE",
    shortName: "CREPE",
    handle: "@o_crepe_oficial",
    stage: "kremlin",
    color: "#d97706",
    hp: 148,
    speed: 3.7,
    aggr: 0.74,
    sizeClass: "medium",
    archetype: "bait_punish",
    specialName: "BENÇÃO DO GRANDE LÍDER!!",
    specialType: "crepe_tactic",
    projText: "LÍDER ME NOTA!",
    taunts: [
      "GRANDE LÍDER, VOCÊ É A CONSCIÊNCIA CRÍTICA DO NOSSO TEMPO!!",
      "GRANDE LÍDER, SE EU ERREI, DESDE JÁ ME RETRATO!!",
      "O CIRO AVISOU!! CIRO 2030 AGORA VAI!!",
      "PRECISAMOS DE UMA FRENTE AMPLA — SEM O PT!!",
      "OUROBOROS MAMATÓRIO EM VOLTA DO GRANDE LÍDER!!",
      "PT CONTRA A ESQUERDA?! VÍDEO NOVO DE 18 MIN!!",
      "VOCÊ ESTÁ FAZENDO UMA LEITURA ANACRÔNICA!!",
    ],
    winQuote:
      "Essa vitória pertence à classe trabalhadora, ao Ciro 2030 e principalmente ao Grande Líder — caso eu tenha cometido algum equívoco ao vencer, desde já faço autocrítica pública!",
    pedroWinQuote:
      "O Trabalhista de Schrödinger: ajoelha pedindo aprovação do Grande Líder, passa pano pra aliança do Ciro com o PL e vive num ouroboros mamatório com a própria panelinha!",
  },
  {
    id: "gaiofato",
    name: "PIKACHU DO GRANDE LÍDER",
    shortName: "PIKACHU DO LÍDER",
    handle: "@pikachu_do_lider",
    stage: "kremlin",
    color: "#eab308",
    hp: 138,
    speed: 4.5,
    aggr: 0.78,
    sizeClass: "small",
    archetype: "pixie",
    specialName: "PUREZA REVOLUCIONÁRIA!!",
    specialType: "pikachu_shock",
    projText: "ERROU O TIMING!",
    taunts: [
      "FODA-SE SE O LULA TIROU MILHÕES DA FOME, COMPANHEIRO!!",
      "VOCÊ ERROU COMPLETAMENTE O TIMING!!",
      "MAS E O CABELEIREIRO, HEIN?!",
      "ISSO É CONCILIAÇÃO DE CLASSES!! VOCÊS SE VENDERAM!!",
      "EU NÃO ABANDONEI O GOVERNO — ELE ABANDONOU A CLASSE!!",
      "ATÉ A DIREITA TÁ ENTENDENDO O PROBLEMA!!",
    ],
    winQuote:
      "Não existe esquerda sem ruptura! Já desembarquei do governo, gravei vídeo de 4 horas de purismo revolucionário e agora só sobrou eu, o Grande Líder e um microfone!",
    pedroWinQuote:
      "O Pikachu do Grande Líder! Passa o dia atacando a esquerda institucional, arrota caviar gritando que a Erika 'errou o timing' e ainda mete 'foda-se quem saiu da fome'!",
  },
  {
    id: "pescador_mmt",
    name: "PESCADOR DA MMT",
    shortName: "PESCADOR MMT",
    handle: "@policial_bom_mmt",
    stage: "kremlin",
    color: "#0ea5e9",
    hp: 144,
    speed: 3.4,
    aggr: 0.68,
    sizeClass: "medium",
    archetype: "zoner",
    specialName: "VOU ALI PESCAR!!",
    specialType: "mmt_fishing",
    projText: "HADDAD NEOLIBERAL!",
    taunts: [
      "ENTRE ESSES DOIS? EU SOU UM HOMEM ADULTO — EU VOU PESCAR!!",
      "VAMOS CONVERSAR COMO ADULTOS, PESSOAL...",
      "NÃO ESTOU PASSANDO PANO PRO GRANDE LÍDER, ESTOU CONTEXTUALIZANDO!!",
      "HADDAD É NEOLIBERAL!! NÃO TEM DIFERENÇA SUBSTANCIAL!!",
      "SOU O MELHOR ECONOMISTA DO YOUTUBE (FORMADO EM HISTÓRIA)!!",
      "VOCÊS ESTÃO MUITO EMOCIONADOS!! OUÇAM O GRANDE LÍDER!!",
    ],
    winQuote:
      "Espero que você amadureça politicamente. Não sou obrigado a escolher entre dois projetos neoliberais — vou gravar um vídeo passando pano pro Grande Líder e depois vou ali pescar!",
    pedroWinQuote:
      "O 'melhor economista do YouTube' formado em história que mama pelo carguinho: diz que entre Haddad e Tarcísio vai pescar e corre gravar vídeo na sequência passando pano pra cada atrocidade do Grande Líder!",
  },
  {
    id: "grande_lider",
    name: "GRANDE LÍDER",
    shortName: "GRANDE LÍDER",
    handle: "@grande_lider_oficial",
    stage: "kremlin",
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
    subtitle: "Cachimbo do além, conspirações e Mustang de fibra de vidro",
    accent: "#a16207",
    opponentIds: ["velho_fascista", "nando_duo"],
  },
  {
    id: "oportunismo_direita",
    number: 2,
    title: "Oportunismo de Direita",
    subtitle: "Revisionismo templário de YouTube e fonte 'confia no pai'",
    accent: "#1d4ed8",
    opponentIds: ["brasao_armas"],
  },
  {
    id: "bolsonarismo",
    number: 3,
    title: "Bolsonarismo",
    subtitle: "Faraó do Capital no Vale do Nilo e lacrada parlamentar no Instagram",
    accent: "#ca8a04",
    opponentIds: ["pavanaton", "deputado_reels"],
  },
  {
    id: "esquerdismo",
    number: 4,
    title: "Esquerdismo",
    subtitle: "Webcomunistas, apoio aéreo F-50 e threads de 64 tweets",
    accent: "#dc2626",
    opponentIds: ["tijolo", "chimarrao", "f50", "krupskaia", "stalin_kawaii"],
  },
  {
    id: "covardismo",
    number: 5,
    title: "Covardismo",
    subtitle: "Live de 6 horas, zero bateria e rendição instantânea",
    accent: "#52525b",
    opponentIds: ["capitao_burnout"],
  },
  {
    id: "oportunismo_esquerda",
    number: 6,
    title: "Oportunismo de Esquerda",
    subtitle: "Crepe cirista, Pikachu do Líder, racha de tela e fusão nazbol",
    accent: "#991b1b",
    opponentIds: ["crepe", "gaiofato", "pescador_mmt", "grande_lider", "stalin_vargas"],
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
  { text: "SAI DO DCE E VAI LER, PORRA!", voice: "pedro_dce", orb: "SAI DO DCE!" },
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

export const PEDRO_EVIL_TAUNTS: readonly PedroRant[] = [
  { text: "TEM QUE TER CLAREZA!!", voice: "pedro_dourado_clareza", orb: "CLAREZA!!" },
  { text: "KAKAKAKAKAKAKAKA!!", voice: "pedro_evil_risada", orb: "KAKAKAKA!!" },
  {
    text: "QUEM TÁ TE FINANCIANDO?! SUA MÃE, AQUELA CACHORRA!!",
    voice: "pedro_evil_financiamento",
    orb: "SUA MÃE!!",
  },
  {
    text: "TÔ FALANDO DA SUA MÃE, BRUNO!! SUA MÃE!! AH QUE NEGÓCIO CHATO DO CARALHO!!",
    voice: "pedro_evil_bruno",
    orb: "SUA MÃE, BRUNO!",
  },
  {
    text: "NÃO ADIANTA VIR MINHA MÃE, NÃO ADIANTA VIR MEU PAI!! NÃO ADIANTA!!",
    voice: "pedro_evil_pai",
    orb: "NÃO ADIANTA!!",
  },
];

export const PEDRO_EVIL_RANTS: readonly PedroRant[] = [
  { text: "TEM QUE TER CLAREZA!!", voice: "pedro_dourado_clareza", orb: "TEM QUE TER CLAREZA!" },
  { text: "CALMA É O CARALHO!!", voice: "pedro_evil_calma_caralho", orb: "CALMA É O CARALHO!" },
  {
    text: "BUCETA!! CALMA É O CACETE!!",
    voice: "pedro_evil_calma_cacete",
    orb: "CALMA É O CACETE!",
  },
  {
    text: "MALDITO CAMPONÊS DIGITAL DA DESGRAÇA!!",
    voice: "pedro_evil_campones_digital",
    orb: "CAMPONÊS DIGITAL!",
  },
  {
    text: "LARGA A PORRA DO CELULAR E VAI LER UM LIVRO!!",
    voice: "pedro_evil_celular",
    orb: "LARGA O CELULAR!",
  },
  {
    text: "TEU RACIOCÍNIO É MUITO LENTO!!",
    voice: "pedro_evil_raciocinio",
    orb: "RACIOCÍNIO LENTO!",
  },
  {
    text: "EU APOSTO MEU RABO NESSA LEITURA!!",
    voice: "pedro_evil_aposta",
    orb: "APOSTO MEU RABO!",
  },
  {
    text: "EU APOSTO MEU RABO SEM MEDO DE SER FELIZ!!",
    voice: "pedro_evil_aposta_2",
    orb: "SEM MEDO!!",
  },
  {
    text: "EU APOSTO MEU RABO PRA UMA BROCA ATÔMICA ESPINHAL!!",
    voice: "pedro_evil_aposta_3",
    orb: "BROCA ATÔMICA!!",
  },
  {
    text: "DEIXA EU FICAR 5 MINUTOS COM SUA MÃE PRA EU MOSTRAR QUE DESENVOLVO!!",
    voice: "pedro_evil_cinco_minutos",
    orb: "5 MINUTOS!!",
  },
  {
    text: "EU QUERO UMA CASA GRANDE, QUE EU QUERO TER UM ESCRITÓRIO ONDE EU POSSA TREPAR... TRABALHAR!!",
    voice: "pedro_evil_escritorio",
    orb: "CASA GRANDE!",
  },
  {
    text: "EU TENHO QUE DAR O MEU RABO SE EU QUISER, MEU PAI!! VAI SE FUDER TU TAMBÉM!!",
    voice: "pedro_evil_pai_2",
    orb: "VAI SE FUDER!!",
  },
  {
    text: "PODE ATÉ DAR UMA CHUPADINHA NA BOLA... QUE BOLINHA GOSTOSA!! TÁ TUDO CERTO!!",
    voice: "pedro_evil_bolinha",
    orb: "BOLINHA GOSTOSA!",
  },
  {
    text: "VAI TOMAR NO TEU RABO PELUDO!!",
    voice: "pedro_evil_rabo_peludo",
    orb: "RABO PELUDO!!",
  },
  {
    text: "AÍ VOCÊ VAI PRA SURUBA E FALA 'AH QUE ABSURDO O CARA TÁ COMENDO MAIS DO QUE EU'... QUE COISA INACREDITÁVEL!!",
    voice: "pedro_suruba",
    orb: "INACREDITÁVEL!!",
  },
];

export const ALLY_CHAT_NICKS: readonly ChatAuthor[] = [
  { name: "ateu_raiz", color: "#60a5fa" },
  { name: "viewer_das_3h", color: "#34d399" },
  { name: "mod_do_canal", color: "#facc15" },
  { name: "xenofonte_enjoyer", color: "#38bdf8" },
  { name: "farao_do_pix", color: "#eab308" },
  { name: "mustang_de_fibra", color: "#f59e0b" },
  { name: "cacatua_paz_e_amor", color: "#fde047" },
  { name: "cafe_frio_das_4h", color: "#a78bfa" },
  { name: "fiscal_de_live", color: "#fb923c" },
  { name: "superchat_de_5_reais", color: "#22d3ee" },
  { name: "grego_antigo_101", color: "#60a5fa" },
  { name: "garantia_shopee", color: "#fb923c" },
];

export const TROLL_CHAT_NICKS: readonly ChatAuthor[] = [
  { name: "tijolo_da_revolucao", color: "#f87171" },
  { name: "krupskaiaboladona", color: "#f472b6" },
  { name: "lenin_do_leblon", color: "#fb923c" },
  { name: "marxista_de_condominio", color: "#c084fc" },
  { name: "soberana_member", color: "#ef4444" },
  { name: "templario_de_apto", color: "#fb7185" },
  { name: "adulto_na_sala_2026", color: "#94a3b8" },
  { name: "bndes_fan_club", color: "#4ade80" },
  { name: "ciro_em_paris", color: "#2dd4bf" },
  { name: "olavista_do_alem", color: "#a8a29e" },
  { name: "stalin_de_dce", color: "#f87171" },
  { name: "projeto_nacional_v47", color: "#84cc16" },
  { name: "banido_e_voltou", color: "#e879f9" },
  { name: "reddit_desinscrito", color: "#c084fc" },
  { name: "betinha_24bet", color: "#fb7185" },
  { name: "patria_bostil_67", color: "#f97316" },
  { name: "mbl_2013_enjoyer", color: "#facc15" },
  { name: "psiquiatra_de_reddit", color: "#c084fc" },
  { name: "maoista_de_voto_nulo", color: "#f87171" },
  { name: "camarada_do_blocktube", color: "#fb7185" },
  { name: "lulatron_4_0", color: "#facc15" },
  { name: "fiscal_de_ponte", color: "#38bdf8" },
  { name: "fofocalizando_ml", color: "#f472b6" },
  { name: "vidraca_de_paris_1917", color: "#fb923c" },
  { name: "organizado_no_2x", color: "#94a3b8" },
  { name: "bolchevique_de_sofa", color: "#ef4444" },
  { name: "chimarrao_based_rs", color: "#22c55e" },
  { name: "caranguejo_da_foice", color: "#f87171" },
  { name: "leu_pannekoek_hoje", color: "#38bdf8" },
  { name: "playboy_da_padaria", color: "#fb923c" },
  { name: "conta_de_fa_do_lider", color: "#f472b6" },
  { name: "fiscal_de_quociente", color: "#c084fc" },
  { name: "kpop_pela_revolucao", color: "#f472b6" },
  { name: "fiscal_de_fundo_eleitoral", color: "#facc15" },
  { name: "vanguarda_do_twitter", color: "#ef4444" },
];

export const ALLY_CHAT_LINES: readonly string[] = [
  "NINGUÉM VAI PAUTAR ESSE CANAL!!",
  "KKKKKKK O PEDRO NÃO AGUENTA MAIS",
  "tô usando o argumento filosófico de Xenofonte KKKKK",
  "fingindo que é o adulto na sala de novo...",
  "youtuber é sensível a view!!",
  "a Cacatua só aparece pra apaziguar depois que um lado já apanhou",
  "nunca leu Esquerdismo, Doença Infantil do Comunismo",
  "foto de anime = opinião anulada",
  "3h da manhã e o chat pegando fogo",
  "VESTE A CAMISADE AÍ PESSOAL 🦜",
  "a gente se ama!! vamos se amar!! KKKKKK",
  "O MUSTANG É DE FIBRA DE VIDRO CARA KKKKKK",
  "PARA DE APERTAR MEU SACO SUPER TEEN!!",
  "fonte: confia no pai 📚",
  "ditadura não existiu? que história paralela é essa mano",
  "feto na Pepsi em 2026 ainda bicho 💀",
  "olha o Faraó jogando moeda de mentira no chat 🪙",
  "a vida começa no meu útero KKKKKKKK",
  "NEM MOSCOU, NEM WASHINGTON — FORTALEZA!!",
  "não é fascismo, é frente patriótica tática KKKKK",
  "pode ficar com a camisa verde que eu fico com a Petrobras 😂",
  "CADÊ O PROJETO NACIONAL v47??",
  "burocratizado no DIP em pleno sábado à noite",
  "CHAMA O MOD!! BANE ESSE MOLEQUE DA LIVE!!",
  "salve das 3h40 tomando café frio ☕",
  "Pedro já coringou antes do round 2 KKKKK",
  "o Grande Líder vai rachar a tela de novo, segura o J!!",
  "manda o pix do superchat pra acalmar o Pedro",
  "o cara acha que vai fazer revolução de caça F-50 no Twitter",
  "olha o Capitão Burnout fugindo pro canto sem bater 🏳️",
  "choveu faca nas costas e todo mundo perdeu KKKKKK",
  "calma é o caralho!!",
  "MBL de 2013 reencarnou no chat hoje",
  "cadela de youtuber passando pano pro caudilho",
  "beijo no coração de todos, falou valeu até mais!!",
  "o cara tirou a camisa no meio do debate KKKKK",
  "os caras do Reddit dando diagnóstico de sofá de novo KKKKK",
  "abriu thread de 100 comentários no sub pra dizer que nem liga 😂",
  "o cara dizendo que vai de nulo no 2º turno kkkkkk",
  "Pescador da MMT foi pescar no 2º turno 🎣",
  "chegou o Chimarrão a 80 graus no chat tchê 🧉",
  "os caras jurando que o chat é brigading do Discord KKKKK",
  "olha o caranguejo com foice e martelo no nick vindo dar palestra 🦀",
  "chegou o fiscal perguntando se o chat já leu Pannekoek KKKKK",
  "os playboys da padaria chamando todo mundo de cirandeiro de novo 😂",
  "o Congresso derruba o veto do Lula e os caras culpam o Lula KKKKKK",
  "KPop pela Revolução dando RT na vanguarda do Twitter 😂",
  "os caras que só existem no YouTube acusando os outros de youtuber KKKKK",
  "O Crepe já subiu thumb 'PT CONTRA A ESQUERDA?' em 18 minutos 🥞",
];

export const TROLL_CHAT_LINES: readonly string[] = [
  "bostil bostil bostil kkk",
  "24bet kkkk",
  "e o patê? kkkkk",
  "e o lule? kkkkkkkk",
  "tinha que ser cuié kkkkkk",
  "based kkk",
  "based based kkkkk",
  "moggado!",
  "sobrou nada pro betinha!",
  "67 67 67",
  "faz o L aí kkkkkk",
  "Lula neoliberal kkkkk vai defender?",
  "sobrou nada pro betinha da live kkkk",
  "intankável o bostil kkkkk",
  "24bet tá pagando bem hoje hein kkkk",
  "e o patê hein?? responde covarde!!",
  "moggado ao vivo no próprio canal!!",
  "já printei pro Discord, ratio + L",
  "vou desinscrever e abrir fio no X!!",
  "calma cara, pra que essa raiva toda? kkkk",
  "falta líder nessa live!!",
  "67 67 67 kkkkkk",
  "based demais, tankei não kkkk",
  "conciliador!! cadê a autocrítica??",
  "ditadura nunca existiu, estuda aí kkkk",
  "bostil intankável demais kkkkkk",
  "e o lule hein?? sumiu kkkkk",
  "organizei desinscrição em massa no Reddit UwU",
  "é o Nando Moura da esquerda radical, mesma skin kkkk",
  "petistainforma passou pano pro Lule de novo kkkk",
  "pinscher do comunismo brasileiro!!",
  "Léo Dias comunista!! só vive de fofoca e live de 3h",
  "em 1917 ele seria contra os bolcheviques!!",
  "a milícia digital dele só perde pro MBL!!",
  "foi afetado pelo vírus do petismo 😔",
  "mais um social-democrata random, eu vou de nulo 👍",
  "virou defensor de vidraça em Paris!! reacionário!!",
  "usa Lênin pra defender ajuste fiscal kkkkkk",
  "síndrome de youtuber + síndrome de perseguido",
  "tá fazendo trabalho de formiguinha pra desradicalizar a galera!!",
  "é o Ethan Klein brasileiro, tankei não kkkk",
  "pastor que prega o ateísmo, que piada",
  "não sou psiquiatra pra diagnosticar, MAS ele parece descompensado",
  "vou nem zoar, vai que é doença kkkkk",
  "só vi 2 vídeos mas já sei que ele despirocou",
  "esse chat positivo não tá orgânico, certeza que é brigading do Discord!!",
  "te faltou interpretação de texto, camarada ☝️🤓",
  "apagou meu comentário super respeitoso no YouTube!!",
  "vídeo de 3h que podia ser um reels, só tanko no 2x!!",
  "eu trabalho e já sou organizado, só escuto webcomuna lavando louça",
  "bloqueei o canal pelo Blocktube, não aguento mais",
  "o Grande Líder já desmentiu isso num vídeo de 1 hora!!",
  "tá faltando leitura sobre movimentos anticoloniais, camarada",
  "queimou todas as pontes!! virou doidinho de bairro",
  "o cara tem nome de ponte hshshs",
  "já abri thread no Reddit denunciando essa seita!!",
  "eu vou de nulo no 2º turno, tudo a mesma coisa 👍",
  "nunca estudou Prestes, nunca ouviu Brizola, mas quem tá certo é o Bradesco 🦀",
  "você já leu Pannekoek?? minha via é Bakunin e Malatesta ☝️🤓",
  "esquerda cirandeira só conversa com a elite!!",
  "aí você canetou camarada!! falta uma via mais à esquerda",
  "alguém manda o vídeo na íntegra do professor por favor 🙏",
  "tem gente que não tem vergonha, tem preço!! sugou o partido!!",
  "se elegeu pelo quociente e vazou, cadê a coerência??",
  "clamar feminismo do nada não cola aqui não kkkk",
  "os comunistas dogmáticos estão mais perto do fascismo!!",
  "parece criança comparando presente que ganhou no Natal kkk",
  "PT CONTRA A ESQUERDA?! vídeo novo de 18 min já no ar!!",
  "o Congresso derrubou o veto do Lula e a culpa é do Lula!!",
  "o Grande Líder teve o dobro de votos num colégio eleitoral MUITO MENOR!!",
  "youtuber é só quem você não gosta, sai do YouTube então!!",
  "repostado pela vanguarda do KPop pela Revolução 🇰🇷☭",
  "com repasse bem menor do fundo eleitoral hein, chora!!",
  "crl tu é muito cínico",
];

export function getOpponentByIndex(index: number): OpponentDefinition {
  const clamped = Math.max(0, Math.min(OPPONENTS.length - 1, index));
  const opp = OPPONENTS[clamped];
  if (!opp) {
    throw new RangeError(`Opponent index out of range: ${index}`);
  }
  return opp;
}

export function getOpponentById(id: OpponentId): OpponentDefinition {
  const found = OPPONENTS.find((opp) => opp.id === id) ?? OPPONENTS[0];
  if (!found) {
    throw new RangeError(`Opponent not found: ${id}`);
  }
  return found;
}

export const ALL_FIGHTER_IDS: readonly FighterId[] = [
  "pedro",
  "pedro_evil",
  ...OPPONENTS.map((opp) => opp.id),
];

const UNIQUE_NAMES_BY_FIGHTER: Readonly<Record<FighterId, string>> = {
  pedro: "CORTE DE LIVE",
  pedro_evil: "COMANDO DO SAPO",
  velho_fascista: "DETONAR CONSPIRAÇÃO",
  nando_duo: "ARREMESSO DO SUPER TEEN",
  brasao_armas: "POSTURA NÃO EXISTIU!",
  pavanaton: "PIRÂMIDE BLINDADA",
  deputado_reels: "GRAVAR REELS",
  tijolo: "MODO MURO",
  chimarrao: "SOPRO NA BOMBA",
  f50: "RASANTE SUPERSÔNICO",
  krupskaia: "PASSO EXPOSED!",
  stalin_kawaii: "DIVEKICK / PASSO RGB",
  capitao_burnout: "TROPEÇO DO PÂNICO",
  crepe: "AUTOCRÍTICA PREVENTIVA",
  gaiofato: "MINI BURNOUT",
  pescador_mmt: "BOIA-ARMADILHA",
  grande_lider: "RACHE IMEDIATAMENTE!",
  stalin_vargas: "EXPURGO IDEOLÓGICO",
};

const ULTIMATE_NAMES_BY_FIGHTER: Readonly<Record<FighterId, string>> = {
  pedro: "MARTELO DO BAN!!",
  pedro_evil: "SHUN GOKU SAPO!!",
  velho_fascista: "A GRANDE CONSPIRAÇÃO!!",
  nando_duo: "TURNÊ DO MUSTANG!!",
  brasao_armas: "A HISTÓRIA NÃO CONTADA!!",
  pavanaton: "TEORIA DO ÚTERO!!",
  deputado_reels: "PALANQUINHO DA PERUCA!!",
  tijolo: "TCHHHHIIIIIO!!",
  chimarrao: "CHIMARREADA A 80°C!!",
  f50: "CORREDOR BASED!!",
  krupskaia: "THREAD DE 99 TWEETS!!",
  stalin_kawaii: "RATIO + L!!",
  capitao_burnout: "W.O. REVERSO!!",
  crepe: "OUROBOROS MAMATÓRIO!!",
  gaiofato: "PURISMO BIVOLT!!",
  pescador_mmt: "MARÉ DA PESCARIA!!",
  grande_lider: "RACHAR TUDO!!",
  stalin_vargas: "A GRANDE CONCILIAÇÃO!!",
};

const PLAYABLE_HP_BY_FIGHTER: Readonly<Record<FighterId, number>> = {
  pedro: 115,
  pedro_evil: 110,
  velho_fascista: 104,
  nando_duo: 108,
  brasao_armas: 114,
  pavanaton: 130,
  deputado_reels: 108,
  tijolo: 104,
  chimarrao: 104,
  f50: 106,
  krupskaia: 100,
  stalin_kawaii: 94,
  capitao_burnout: 120,
  crepe: 118,
  gaiofato: 106,
  pescador_mmt: 118,
  grande_lider: 128,
  stalin_vargas: 138,
};

export function getFighterProfile(id: FighterId): FighterProfile {
  if (id === "pedro") {
    return {
      id: "pedro",
      name: "PEDRO IVO",
      shortName: "PEDRO IVO",
      color: "#22d3ee",
      stage: "kremlin",
      playableHp: PLAYABLE_HP_BY_FIGHTER.pedro,
      speed: 4.9,
      aggr: 0.65,
      sizeClass: "medium",
      archetype: "shoto",
      specialName: "XINGAR",
      uniqueName: UNIQUE_NAMES_BY_FIGHTER.pedro,
      ultimateName: ULTIMATE_NAMES_BY_FIGHTER.pedro,
      taunts: ["LÁ VEM ESSE MOLEQUE DE NOVO!!", "QUE COISA CHATA, BICHO!!"],
      winQuote: "Mais uma live encerrada com o chat refutado e banido!",
    };
  }
  if (id === "pedro_evil") {
    return {
      id: "pedro_evil",
      name: "PEDRO EVIL DOURADO",
      shortName: "PEDRO EVIL",
      color: "#facc15",
      stage: "nile",
      playableHp: PLAYABLE_HP_BY_FIGHTER.pedro_evil,
      speed: 5.0,
      aggr: 0.72,
      sizeClass: "medium",
      archetype: "shoto",
      specialName: "RAIO DA CLAREZA!!",
      uniqueName: UNIQUE_NAMES_BY_FIGHTER.pedro_evil,
      ultimateName: ULTIMATE_NAMES_BY_FIGHTER.pedro_evil,
      taunts: ["TEM QUE TER CLAREZA!!", "CONTEMPLE O MAGNÂNIMO SAPO DOURADO!!"],
      winQuote: "Faltou clareza, faltou argumento e sobrou Sapo Dourado!",
    };
  }
  const opp = getOpponentById(id);
  return {
    id: opp.id,
    name: opp.name,
    shortName: opp.shortName,
    color: opp.color,
    stage: opp.stage,
    playableHp: PLAYABLE_HP_BY_FIGHTER[opp.id],
    speed: opp.speed,
    aggr: opp.aggr,
    sizeClass: opp.sizeClass,
    archetype: opp.archetype,
    specialName: opp.specialName,
    uniqueName: UNIQUE_NAMES_BY_FIGHTER[opp.id],
    ultimateName: ULTIMATE_NAMES_BY_FIGHTER[opp.id],
    taunts: opp.taunts,
    winQuote: opp.winQuote,
  };
}

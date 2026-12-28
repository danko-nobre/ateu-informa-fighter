import type { OpponentId } from "../game/types";

interface DossierMove {
  readonly name: string;
  readonly desc: string;
}

interface FighterDossier {
  readonly tagline: string;
  readonly satire: string;
  readonly passive?: DossierMove;
  readonly specials: readonly DossierMove[];
  readonly ultimate: DossierMove;
}

export const FIGHTER_DOSSIERS: Readonly<Record<OpponentId, FighterDossier>> = {
  velho_fascista: {
    tagline: "O Guru do Cachimbo do Além",
    satire:
      "Direto do porão na Virgínia com cachimbo em brasa: negou pandemia, negou vacina, inventou feto na Pepsi e vê o Foro de São Paulo até debaixo da cama.",
    specials: [
      {
        name: "Baforada Filosófica",
        desc: "Solta nuvens tóxicas lentas de teorias da conspiração que drenam barra de ULT.",
      },
      {
        name: "Analfabeto Funcional",
        desc: "Onda psicológica que drena energia do Pedro enquanto o Velho recupera vida.",
      },
    ],
    ultimate: {
      name: "A Grande Conspiração",
      desc: "Conecta a arena com fios vermelhos e ergue tentáculos do marxismo cultural do chão.",
    },
  },
  nando_duo: {
    tagline: "Dupla do Cavalinho & Mustang Réplica",
    satire:
      "Dois olavistas empilhados no cavalinho tentando vender curso de rock e review de guitarra de R$ 49,90 enquanto dirigem um Mustang de fibra de vidro batido.",
    specials: [
      {
        name: "Mustang da Shopee",
        desc: "Atropela rasteiro em alta velocidade e se desmonta em pedaços de fibra de vidro no impacto.",
      },
      {
        name: "Solo da Indignação",
        desc: "Rajada de notas desafinadas de guitarra enquanto reclama do Super Teen apertando o saco.",
      },
    ],
    ultimate: {
      name: "Apocalipse do Mustang",
      desc: "Chuva telegrafada de caixas da Shopee seguida de um Mustang em velocidade absurda.",
    },
  },
  pavanaton: {
    tagline: "O Faraó do Capital do Vale do Nilo",
    satire:
      "Charlatão coberto de ouro de mentira com pirâmide de argumentos e teorias absurdas sobre o início da vida no próprio útero.",
    specials: [
      {
        name: "Moeda do Faraó",
        desc: "Arremessa moedas douradas quicantes que ricocheteiam pelo chão da arena.",
      },
      {
        name: "Pirâmide de Ouro",
        desc: "Dispara formação triangular de 3 moedas douradas em leque.",
      },
    ],
    ultimate: {
      name: "Teoria do Útero",
      desc: "Onda de choque dourada seguida de chuva telegrafada de moedas quicantes do Nilo.",
    },
  },
  deputado_reels: {
    tagline: "Influenciador Parlamentar de 15 Segundos",
    satire:
      "Mandato inteiro dedicado a lacrada de Instagram, mentira sobre taxação do Pix, laudo falso de IA e performance de peruca na tribuna — toda fala dele sai literalmente coberta de bosta.",
    passive: {
      name: "Falando Bosta",
      desc: "Todo balão de fala durante a luta é automaticamente soterrado por respingos de cocô.",
    },
    specials: [
      {
        name: "Jato de Bosta",
        desc: "Arremessa projéteis de cocô fumegante etiquetados com fake news ('PIX TAXADO!', 'LAUDO DE IA!').",
      },
      {
        name: "Enquete no Reels",
        desc: "Grava story para recuperar +4 HP com engajamento enquanto lança dois arcos de bosta.",
      },
      {
        name: "Corte de 15 Segundos",
        desc: "Avança fora de contexto com onda de choque marrom que drena a barra de ultimate.",
      },
    ],
    ultimate: {
      name: "Palanquinho da Peruca",
      desc: "Sobe no palanquinho da Câmara usando peruca loira e ring light em 9:16, detonando chuva telegrafada de bosta pela arena.",
    },
  },
  brasao_armas: {
    tagline: "Revisionista de Elmo Templário",
    satire:
      "Revisionismo histórico de YouTube vestido de cruzado medieval: diz que a ditadura não existiu, culpa africanos pela escravidão e usa 'fonte: confia no pai'.",
    passive: {
      name: "Não Existiu!",
      desc: "Escudo recarregável (7s): anula 1 golpe forte em guarda alegando que o evento nunca aconteceu (+10 ULT).",
    },
    specials: [
      {
        name: "Samurai é Inferior",
        desc: "Invoca um cavaleiro templário telegrafado atropelando o chão + livro de revisão.",
      },
      {
        name: "Fonte: Confia no Pai",
        desc: "Despeja 3 tomos templários em arco parabólico para pressionar a meia distância.",
      },
    ],
    ultimate: {
      name: "A História Não Contada",
      desc: "Reescreve a arena como livro de história, invoca clones templários e chuva de tomos.",
    },
  },
  tijolo: {
    tagline: "Antipetismo de DCE + Escolta da Cacatua",
    satire:
      "Moleque de DCE que nunca leu Lênin, surfa no antipetismo de internet e chama a Cacatua pra 'apaziguar os ânimos' depois que só um lado apanhou.",
    specials: [
      {
        name: "Avanço Moggado",
        desc: "Investida rápida de rushdown com onda curta baixa para encurtar espaço.",
      },
      {
        name: "Apoio Aéreo F-50",
        desc: "Chama um caça F-50 telegrafado que cruza o céu soltando míssil + arremessa livro de Marx.",
      },
    ],
    ultimate: {
      name: "Tchhhhiiiiio!! (Cacatua Gigante)",
      desc: "Invoca a Cacatua Gigante telegrafada gritando 'Veste a camisade!' e 'Vamos apaziguar!'",
    },
  },
  chimarrao: {
    tagline: "Mate a 80°C • Turminha do Tijolo & F-50",
    satire:
      "Cuia revolucionária do DCE do Sul: fecha com o Tijolo e o Caça F-50 no Twitter, chama tudo de conciliação e joga água de chimarrão fervendo na arena.",
    specials: [
      {
        name: "Erva-Mate Fervente",
        desc: "Jato de mate a 80°C que desacelera no ar controlando espaço e drenando ULT (-8).",
      },
      {
        name: "Roda de Chimarrão do DCE",
        desc: "Onda de vapor verde-amarelo que empurra e drena barra de Ultimate (-10).",
      },
      {
        name: "Turma do Tijolo",
        desc: "Invoca o Tijolo da Revolução telegrafado em investida baixa pela arena.",
      },
    ],
    ultimate: {
      name: "Chimarreada Revolucionária",
      desc: "Onda fervente + chuva telegrafada de 5 jatos de mate + Tijolo + Caça F-50 no céu.",
    },
  },
  f50: {
    tagline: "Superioridade Aérea no Twitter",
    satire:
      "Passa 24 horas no X repetindo discurso do MBL de 2013 e jurando que vai fazer revolução pilotando um caça F-50 imaginário.",
    specials: [
      {
        name: "Mísseis F-50",
        desc: "Dispara dois mísseis horizontais rápidos em alturas diferentes para travar o espaço.",
      },
      {
        name: "Bomba de Radar",
        desc: "Trava o radar e solta uma bomba aérea telegrafada na posição do jogador.",
      },
    ],
    ultimate: {
      name: "Bombardeio Based",
      desc: "Inunda o chat de 'BASED' enquanto dispara uma barragem telegrafada de 5 mísseis do céu.",
    },
  },
  krupskaia: {
    tagline: "Thread de 64 Tweets & Nota de Repúdio",
    satire:
      "Turma barulhenta de DCE/MES pronta pra fritar a reputação de qualquer figura da esquerda que não bajule o Grande Líder.",
    specials: [
      {
        name: "Nota de Repúdio no Megafone",
        desc: "Dispara duas ondas sonoras pesadas pelo megafone em sequência rápida.",
      },
      {
        name: "Panfletagem do DCE",
        desc: "Arremessa 3 livros/panfletos em arco cobrindo pulos e avanços.",
      },
    ],
    ultimate: {
      name: "Cancelamento em Massa",
      desc: "Sobe thread de 99 tweets no X em chuva diagonal telegrafada pela arena inteira.",
    },
  },
  stalin_kawaii: {
    tagline: "Doença Infantil do Comunismo em RGB",
    satire:
      "Moleque de foto de anime que jura pegar em armas no teclado mecânico RGB, printa tudo pro Discord e acha que desinscrição em massa pauta o canal.",
    specials: [
      {
        name: "Teclado RGB Voador",
        desc: "Arremessa teclado gamer em trajetória senoidal difícil de prever.",
      },
      {
        name: "Spam L + Ratio + UwU",
        desc: "Rajada rápida de 3 tags de spam horizontal para pressionar de longe.",
      },
    ],
    ultimate: {
      name: "Botnet UwU + Ratio",
      desc: "Aciona a botnet do Discord com onda dupla de teclados RGB e spam em zigue-zague.",
    },
  },
  capitao_burnout: {
    tagline: "O Adulto na Sala sem Bateria",
    satire:
      "Tomou facada nas costas do Grande Líder, fingiu que era o 'adulto na sala' pra não entrar em treta e largou o Pedro segurando a porrada sozinho.",
    passive: {
      name: "Frouxo / Fuga Tática",
      desc: "Nunca ataca: apenas recua, pula e defende enquanto a Cacatua tenta apaziguar no canto.",
    },
    specials: [
      {
        name: "Nenhum golpe ofensivo",
        desc: "Não possui ataques nem especiais: apenas anda para trás e defende.",
      },
    ],
    ultimate: {
      name: "Sem Ultimate (Evento Externo: W.O.)",
      desc: "Não possui ultimate própria. Após resistir na defensiva, o Grande Líder invade a call, chama ele de sectário e o narrador anuncia a derrota por W.O.",
    },
  },
  crepe: {
    tagline: "O Trabalhista de Schrödinger",
    satire:
      "Ajoelha pedindo aprovação do Grande Líder, defende que a aliança do Ciro com o PL era válida, só critica o PT e gira num ouroboros mamatório com o resto da panelinha.",
    passive: {
      name: "Autocrítica Preventiva",
      desc: "Escudo recarregável (7s): bloqueia 1 golpe forte em guarda pedindo perdão ao Grande Líder (+10 ULT).",
    },
    specials: [
      {
        name: "Benção do Grande Líder",
        desc: "Crepe dobrável senoidal com aval do Grande Líder no balão superior.",
      },
      {
        name: "Passada de Pano Verde-Amarela",
        desc: "Onda de contextualização que drena ULT do Pedro (-12) ao acertar sem defesa.",
      },
      {
        name: "Ouroboros Mamatório",
        desc: "Invoca Pikachu do Líder ou Pescador da MMT telegrafados pra girar bajulando o Grande Líder.",
      },
    ],
    ultimate: {
      name: "A Grande Convergência",
      desc: "Invoca Pikachu + Pescador + Grande Líder no ouroboros completo + chuva de crepes do Substack.",
    },
  },
  gaiofato: {
    tagline: "O Historiador do Desembarque",
    satire:
      "Fiscal da pureza revolucionária e Pikachu do Grande Líder: ataca a esquerda institucional, repete piada de cabeleireiro, grita 'errou o timing' e mete 'foda-se quem saiu da fome'.",
    passive: {
      name: "Pureza Revolucionária",
      desc: "Escudo recarregável (7s): bloqueia 1 golpe forte em guarda acusando conciliação (+10 ULT).",
    },
    specials: [
      {
        name: "Indignação Seletiva",
        desc: "Raio elétrico rápido em zigue-zague gritando 'Errou o timing!' e 'E o cabeleireiro?!'.",
      },
      {
        name: "História Cabeluda",
        desc: "Rajada de 3 livros de teoria sob aplauso do Grande Líder no balão superior.",
      },
      {
        name: "Desembarque & Mini Burnout",
        desc: "Salta pra trás drenando ULT ou invoca mini Burnout (interrompível!) pra subir ego e fúria.",
      },
    ],
    ultimate: {
      name: "Revolução Contra a Revolução",
      desc: "Expurga todos os conciliadores com chuva telegrafada de 5 raios elétricos do céu.",
    },
  },
  pescador_mmt: {
    tagline: "O Policial Bom da MMT • 'Melhor Economista do YouTube'",
    satire:
      "Formado em história que largou tudo pelo carguinho: paga de adulto na sala, diz que entre Haddad e Tarcísio prefere ir pescar e corre gravar vídeo na sequência passando pano pra cada atrocidade do Grande Líder.",
    passive: {
      name: "Autoridade Moral Inabalável",
      desc: "Escudo recarregável (7s): cruza os braços bloqueando 1 golpe forte em guarda (+10 ULT).",
    },
    specials: [
      {
        name: "Isca da MMT",
        desc: "Lança anzol e boia ondulante gritando 'Haddad é neoliberal!' e 'Eu vou pescar!'.",
      },
      {
        name: "Vídeo na Sequência",
        desc: "Passa pano pro Grande Líder com megafone MMT (+6 HP e drena -10 ULT do Pedro).",
      },
      {
        name: "Turma do Apaziguamento",
        desc: "Chama a Cacatua de apoio telegrafada pra fazer meio de campo na arena.",
      },
    ],
    ultimate: {
      name: "Abstenção Consciente",
      desc: "Onda gigante de pescaria + chuva telegrafada de 5 iscas da MMT + Cacatua sob aplauso do Grande Líder.",
    },
  },
  grande_lider: {
    tagline: "Caudilho Oportunista & Rei do Racha",
    satire:
      "Formou seita na internet surfando no antipetismo, faz entrismo pra implodir partidos num projeto pessoal de poder e acusa todo mundo de sectarismo sem camisa.",
    specials: [
      {
        name: "Avanço Rache Já!",
        desc: "Investida rushdown agressiva com onda vermelha curta para pressionar de perto.",
      },
      {
        name: "Onda Sectária",
        desc: "Dispara projéteis pesados de 'NEOLIBERAL!', 'CARL SCHMITT!' e 'RACHE IMEDIATAMENTE!'.",
      },
      {
        name: "Shape & Teoria (Taunt)",
        desc: "Tira a camisa para carregar +28% de Ultimate — interrompível se você bater durante a pose!",
      },
    ],
    ultimate: {
      name: "Rachar Tudo!! / Jogar o Gado!!",
      desc: "Racha a tela em duas metades invertendo controles e silenciando Xingar/ULT — ou solta a manada.",
    },
  },
  stalin_vargas: {
    tagline: "Fusão Final do Nazbolismo Trabalhista",
    satire:
      "Amálgama impossível de stalinismo estético, trabalhismo getulista, cirismo messiânico e passada de pano pra integralista sob o pretexto de 'frente patriótica'.",
    passive: {
      name: "Fúria Nacional-Popular (Taunt)",
      desc: "Ao completar o taunt sem ser interrompido, ganha +24% ULT e +35% de dano por 4 segundos.",
    },
    specials: [
      {
        name: "Expurgo Ideológico (Agarrão)",
        desc: "Agarrão de comando a curta distância que quebra qualquer defesa (indefensável!).",
      },
      {
        name: "Frente Ampla Antiliberal",
        desc: "Vórtice + Crepe e Pescador da MMT juntos no ouroboros do oportunismo em nome do BNDES.",
      },
      {
        name: "Burocratização no DIP",
        desc: "Projétil que congela o Pedro por 0,8s em papelada estatal se acertar sem defesa.",
      },
    ],
    ultimate: {
      name: "A Grande Conciliação",
      desc: "Tanques do BNDES, manada nazbol completa e chuva diagonal telegrafada de mísseis.",
    },
  },
};

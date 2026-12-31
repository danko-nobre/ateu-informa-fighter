import type { FighterId, OpponentId, PlayerId } from "../game/types";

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

const PLAYER_DOSSIERS: Readonly<Record<PlayerId, FighterDossier>> = {
  pedro: {
    tagline: "O Host da Live das 3h • Ateu Informa",
    satire:
      "Historiador, professor e apresentador do Ateu Informa: desmonta charlatanismo olavista, webcomunismo de DCE e oportunismo eleitoral ao vivo na madrugada.",
    specials: [
      {
        name: "Xingar / Refutação (L)",
        desc: "Dispara orbe de refutação falada em linha reta para controlar espaço e encerrar combos.",
      },
      {
        name: "Calma Aí, Moleque! — Parry (I)",
        desc: "Postura defensiva de parry: absorve ataques inimigos na janela ativa e libera contra-ataque.",
      },
      {
        name: "Refutação Antiaérea (↓+L)",
        desc: "Disparo ascendente para cortar voadoras e punir quem tenta pular por cima das refutações.",
      },
    ],
    ultimate: {
      name: "Martelo do Ban!!",
      desc: "Coringa ao vivo, invoca o Martelo do Ban e bane o adversário da live com impacto massivo.",
    },
  },
  pedro_evil: {
    tagline: "O Profeta da Clareza • Desbloqueável (Hardcore)",
    satire:
      "Versão lendária dourada acompanhada do Magnânimo Sapo Dourado: exige clareza absoluta, desmonta cinismo em dobro e carrega o temido Shun Goku Sapo.",
    passive: {
      name: "Magnânimo Sapo Dourado",
      desc: "Acompanha Pedro Evil na arena e se transforma no golpe supremo com barra cheia.",
    },
    specials: [
      {
        name: "Clareza Dourada (L)",
        desc: "Dispara rajada dourada de argumentos afiados com falas exclusivas da versão Evil.",
      },
      {
        name: "Postura da Clareza — Parry (I)",
        desc: "Parry dourado que pune qualquer tentativa de enrolação ou cinismo no neutro.",
      },
      {
        name: "Corte da Clareza (↓+L)",
        desc: "Antiaéreo dourado para barrar avanços aéreos.",
      },
    ],
    ultimate: {
      name: "Shun Goku Sapo!!",
      desc: "Invoca o Magnânimo Sapo Dourado em sequência cinematográfica de clareza absoluta.",
    },
  },
};

export function getFighterDossier(id: FighterId): FighterDossier {
  if (id === "pedro" || id === "pedro_evil") {
    return PLAYER_DOSSIERS[id];
  }
  return FIGHTER_DOSSIERS[id];
}

export const FIGHTER_DOSSIERS: Readonly<Record<OpponentId, FighterDossier>> = {
  velho_fascista: {
    tagline: "O Guru do Cachimbo do Além",
    satire:
      "Direto do porão na Virgínia com cachimbo em brasa: negou pandemia, negou vacina, inventou feto na Pepsi e vê o Foro de São Paulo até debaixo da cama.",
    specials: [
      {
        name: "Baforada Filosófica (S)",
        desc: "Solta nuvem lenta de fumaça de cachimbo que paira como armadilha e drena barra de ULT.",
      },
      {
        name: "Fio Vermelho — Detonar (U)",
        desc: "Detona remotamente a nuvem ativa na arena lançando o alvo para cima para combos (ou planta nova nuvem).",
      },
      {
        name: "Feto na Pepsi (↓+S)",
        desc: "Golpe antiaéreo vertical para punir quem pula por cima da fumaça.",
      },
    ],
    ultimate: {
      name: "A Grande Conspiração",
      desc: "Conecta a arena com fios vermelhos e ergue 3 tentáculos telegrafados do marxismo cultural.",
    },
  },
  nando_duo: {
    tagline: "Dupla do Cavalinho & Réplica do Mustang",
    satire:
      "Dois olavistas empilhados no cavalinho tentando vender curso de capitalismo 101 e fazendo review de guitarra de R$ 49,90 enquanto dirigem um Mustang de fibra de vidro batido.",
    specials: [
      {
        name: "Mustang da Shopee (S)",
        desc: "Atropela rasteiro em alta velocidade e se desmonta em fibra de vidro no impacto.",
      },
      {
        name: "Cavalinho Overhead / Finta (U / ↓+U)",
        desc: "Salta por cima com golpe overhead ou desliza rasteiro para mixup alto/baixo.",
      },
      {
        name: "Guitarrada Desafinada (↓+S)",
        desc: "Antiaéreo de guitarra para cortar saltos na meia distância.",
      },
    ],
    ultimate: {
      name: "Turnê do Mustang",
      desc: "Duas passadas telegrafadas do Mustang de fibra: ida rasteira e volta aérea na rampa.",
    },
  },
  pavanaton: {
    tagline: "O Faraó do Capital do Vale do Nilo",
    satire:
      "Charlatão coberto de ouro de mentira com pirâmide de argumentos e teorias absurdas sobre o início da vida no próprio útero.",
    specials: [
      {
        name: "Moeda do Faraó (S)",
        desc: "Arremessa moeda dourada que quica uma vez no chão, forçando leitura de trajetória.",
      },
      {
        name: "Pirâmide Blindada (U)",
        desc: "Investida com Super Armor (absorve 1 hit) para esmagar quem tenta manter distância.",
      },
      {
        name: "Soco do Capital (↓+S)",
        desc: "Antiaéreo pesado com 1 hit de armadura contra voadoras.",
      },
    ],
    ultimate: {
      name: "Teoria do Útero",
      desc: "Onda de choque dourada seguida de moedas gigantes lançadas em arco pela arena.",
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
        name: "Jato de Bosta (S)",
        desc: "Dispara projétil rápido de cocô etiquetado com fake news ('PIX TAXADO!', 'LAUDO DE IA!').",
      },
      {
        name: "Gravando Reels — Parry (U)",
        desc: "Postura ativa de parry: se o rival bater na câmera, contra-ataca viralizando na hora.",
      },
      {
        name: "Corte de 15 Segundos (↓+S)",
        desc: "Recua com flash de estúdio deixando onda curta para escapar de pressão.",
      },
    ],
    ultimate: {
      name: "Palanquinho da Peruca",
      desc: "Sobe no palanquinho da Câmara usando peruca loira e dispara 3 ondas alternadas baixo/alto/baixo.",
    },
  },
  brasao_armas: {
    tagline: "Revisionista de Elmo Templário",
    satire:
      "Revisionismo histórico de YouTube vestido de cruzado medieval: diz que a ditadura não existiu, culpa africanos pela escravidão e usa a fonte: 'confia no pai'.",
    specials: [
      {
        name: "Fonte: Confia no Pai (S)",
        desc: "Lança tomo templário em arco parabólico para controlar saltos e média distância.",
      },
      {
        name: "Não Existiu! — Parry (U)",
        desc: "Postura ativa de parry que anula o golpe rival alegando que o evento nunca aconteceu e revida.",
      },
      {
        name: "Livrada Revisionista (↓+S)",
        desc: "Antiaéreo ascendente com o tomo para barrar voadoras.",
      },
    ],
    ultimate: {
      name: "A História Não Contada",
      desc: "Rebobina o VHS da luta recuperando +10 HP e dispara golpe pesado com wall bounce.",
    },
  },
  tijolo: {
    tagline: "Antipetismo de DCE + Escolta da Cacatua",
    satire:
      "Moleque de DCE que nunca leu Lênin, surfa no antipetismo de internet e chama a Cacatua pra 'apaziguar os ânimos' depois que só um lado apanhou.",
    specials: [
      {
        name: "Tijolada Voadora (S)",
        desc: "Investida direta de rushdown sem projétil para fechar distância em frações de segundo.",
      },
      {
        name: "Modo Muro — Armor (U)",
        desc: "Avanço blindado com 1 hit de Super Armor para atravessar projéteis e abrir guarda.",
      },
      {
        name: "Empilhamento (↓+S)",
        desc: "Gancho antiaéreo rápido para estender combos no ar.",
      },
    ],
    ultimate: {
      name: "Tchhhhiiiiio!! (Cacatua Gigante)",
      desc: "Invoca a Cacatua Gigante telegrafada gritando 'Veste a camisade!' atravessando a arena.",
    },
  },
  chimarrao: {
    tagline: "Mate a 80°C • Turminha do Tijolo & F-50",
    satire:
      "Cuia revolucionária do DCE do Sul: fecha com o Tijolo e o Caça F-50 no Twitter, chama tudo de conciliação e joga água de chimarrão fervendo na arena.",
    specials: [
      {
        name: "Erva-Mate 80°C (S)",
        desc: "Arremessa cuia em arco que vira poça fervente armada no chão da arena.",
      },
      {
        name: "Sopro na Bomba / Gêiser (U)",
        desc: "Detona a poça ativa num gêiser que lança o rival para combo, ou recua plantando nova poça.",
      },
      {
        name: "Vapor a 80 Graus (↓+S)",
        desc: "Antiaéreo de vapor fervente para punir entradas aéreas.",
      },
    ],
    ultimate: {
      name: "Chimarreada a 80°C",
      desc: "Explosão fervente seguida de onda rasteira de mate varrendo o chão da arena.",
    },
  },
  f50: {
    tagline: "Superioridade Aérea no Twitter",
    satire:
      "Passa 24 horas no X repetindo discurso do MBL de 2013 e jurando que vai fazer revolução pilotando um caça F-50 imaginário.",
    specials: [
      {
        name: "Míssil Based (S)",
        desc: "Dispara míssil horizontal veloz em linha reta para dominar o neutro.",
      },
      {
        name: "Rasante Supersônico (U)",
        desc: "Investida rasante de alta velocidade no chão ou mergulho diagonal no ar.",
      },
      {
        name: "Decolagem Pós-Combustor (↓+S)",
        desc: "Subida antiaérea veloz para cortar saltos.",
      },
    ],
    ultimate: {
      name: "Corredor Based",
      desc: "Voo rasante do caça seguido de 3 bombas telegrafadas em sequência pela arena.",
    },
  },
  krupskaia: {
    tagline: "Thread de 64 Tweets & Nota de Repúdio",
    satire:
      "Turma barulhenta de DCE/MES pronta pra fritar a reputação de qualquer figura da esquerda que não bajule o Grande Líder.",
    specials: [
      {
        name: "Nota de Repúdio (S)",
        desc: "Onda sonora larga de curto alcance no megafone ideal para footsies e pressão segura.",
      },
      {
        name: "Exposed no Fio (U)",
        desc: "Avanço evasivo com invulnerabilidade inicial para furar projéteis e punir.",
      },
      {
        name: "Megafone Antiaéreo (↓+S)",
        desc: "Disparo ascendente para manter o oponente no chão.",
      },
    ],
    ultimate: {
      name: "Thread de 99 Tweets",
      desc: "Feixe sônico multi-hit de 3 ondas pesadas de megafone em sequência.",
    },
  },
  stalin_kawaii: {
    tagline: "Doença Infantil do Comunismo em RGB",
    satire:
      "Moleque de foto de anime que jura pegar em armas no teclado mecânico RGB, printa tudo pro Discord e acha que desinscrição em massa pauta o canal.",
    specials: [
      {
        name: "Teclado RGB Bumerangue (S)",
        desc: "Arremessa teclado gamer que vai e volta como bumerangue cobrindo avanço.",
      },
      {
        name: "Passo RGB / Divekick UwU (U)",
        desc: "Dash evasivo no chão ou divekick diagonal no ar (1x por pulo) para rushdown imprevisível.",
      },
      {
        name: "Printado pro Discord (↓+S)",
        desc: "Salto acrobático para trás com invulnerabilidade para escapar de cantos.",
      },
    ],
    ultimate: {
      name: "Ratio + L",
      desc: "Dash agressivo seguido de rajada curta alternada de tecladadas RGB.",
    },
  },
  capitao_burnout: {
    tagline: "O Adulto na Sala sem Bateria",
    satire:
      "Tomou facada nas costas do Grande Líder, fingiu que era o 'adulto na sala' pra não entrar em treta e largou o Pedro segurando a porrada sozinho.",
    passive: {
      name: "Frouxo no Arcade / Jogável no X1",
      desc: "No Arcade, foge e defende até o evento de W.O. do Grande Líder; no X1 Franco e Testes, luta com kit cômico completo.",
    },
    specials: [
      {
        name: "Vamos Contextualizar (S)",
        desc: "Nuvem lenta de cansaço que drena barra de ULT do oponente.",
      },
      {
        name: "Tropeção Acidental (U)",
        desc: "Deslize rasteiro atrapalhado que derruba sem querer.",
      },
      {
        name: "Posição Fetal 1% (↓+S)",
        desc: "Guarda abaixada com 1 hit de armadura para segurar pressão.",
      },
    ],
    ultimate: {
      name: "W.O. Reverso (X1) / Evento W.O. (Arcade)",
      desc: "No X1/Testes, salta para trás invocando a Cacatua apaziguadora; no Arcade, dispara o evento W.O. do Grande Líder.",
    },
  },
  crepe: {
    tagline: "O Trabalhista de Schrödinger",
    satire:
      "Ajoelha pedindo aprovação do Grande Líder, defende que a aliança do Ciro com o PL era válida, só critica o PT e gira num ouroboros mamatório com o resto da panelinha.",
    specials: [
      {
        name: "Panfleto do Líder (S)",
        desc: "Projétil em arco baixo que obriga o rival a se mover para o alcance do parry.",
      },
      {
        name: "Autocrítica Preventiva — Parry (U)",
        desc: "Postura ativa de parry que se retrata preventivamente e devolve o golpe com juros.",
      },
      {
        name: "Recuo Diplomático (↓+S)",
        desc: "Salto tático para trás para reiniciar a distância de footsies.",
      },
    ],
    ultimate: {
      name: "Ouroboros Mamatório",
      desc: "Redemoinho de autocrítica que suga o oponente para o centro seguido de explosão dourada.",
    },
  },
  gaiofato: {
    tagline: "O Historiador do Desembarque",
    satire:
      "Fiscal da pureza revolucionária e Pikachu do Grande Líder: ataca a esquerda institucional, repete piada de cabeleireiro, grita 'errou o timing' e mete 'foda-se quem saiu da fome'.",
    specials: [
      {
        name: "Indignação Seletiva (S)",
        desc: "Raio elétrico rápido; fica gigante e reforçado se o Mini Burnout carregar o choque.",
      },
      {
        name: "Mini Burnout — Carga (U)",
        desc: "Invoca mini Burnout (interrompível!): se completar, dá +18 ULT, fúria e carrega o próximo raio.",
      },
      {
        name: "Desembarque Tático (↓+S)",
        desc: "Salta para trás deixando descarga elétrica no chão para escapar de combos.",
      },
    ],
    ultimate: {
      name: "Purismo Bivolt",
      desc: "Investida elétrica seguida de 3 descargas telegrafadas alternando altura.",
    },
  },
  pescador_mmt: {
    tagline: "O Policial Bom da MMT • 'Melhor Economista do YouTube'",
    satire:
      "Formado em história que mama pelo carguinho: paga de adulto na sala, diz que entre Haddad e Tarcísio prefere ir pescar e corre gravar vídeo na sequência passando pano pra cada atrocidade do Grande Líder.",
    specials: [
      {
        name: "Anzol Fisgador (S)",
        desc: "Lança anzol com linha de pesca que puxa o rival atordoado para perto ao acertar.",
      },
      {
        name: "Boia-Armadilha MMT (U)",
        desc: "Planta no máximo 1 boia armada no chão que lança o oponente para cima ao pisar.",
      },
      {
        name: "Vara Antiaérea (↓+S)",
        desc: "Golpe ascendente com a vara para impedir pulos sobre o anzol.",
      },
    ],
    ultimate: {
      name: "Maré da Pescaria",
      desc: "Inunda o piso com onda + 2 fisgadas telegrafadas em alturas diferentes e peixões saltando.",
    },
  },
  grande_lider: {
    tagline: "Caudilho Oportunista & Rei do Racha",
    satire:
      "Formou seita na internet surfando no antipetismo, faz entrismo pra implodir partidos num projeto pessoal de poder e acusa todo mundo de sectarismo sem camisa.",
    passive: {
      name: "Shape & Teoria (Taunt)",
      desc: "Tira a camisa para carregar +28% de Ultimate — interrompível se levar golpe durante a pose.",
    },
    specials: [
      {
        name: "Onda Sectária (S)",
        desc: "Projétil pesado de acusações ideológicas com forte empurrão.",
      },
      {
        name: "Rache Imediatamente! (U)",
        desc: "Investida agressiva com Super Armor (1 hit) para esmagar projeções e fechar espaço.",
      },
      {
        name: "Falta Supino (↓+S)",
        desc: "Antiaéreo blindado (1 hit de armor) contra voadoras.",
      },
    ],
    ultimate: {
      name: "Rachar Tudo!!",
      desc: "Parte a tela em duas metades, inverte controles e abre QTE de 4 toques sob pressão.",
    },
  },
  stalin_vargas: {
    tagline: "Fusão Final do Nazbolismo Trabalhista",
    satire:
      "Amálgama impossível de stalinismo estético, trabalhismo getulista, cirismo messiânico e passada de pano pra integralista sob o pretexto de 'frente patriótica'.",
    passive: {
      name: "Fúria Nacional-Popular (Taunt)",
      desc: "Completar a provocação concede +24% ULT e +35% de dano por 4 segundos (interrompível).",
    },
    specials: [
      {
        name: "Vento da Sibéria (S)",
        desc: "Raio gélido que destrói projéteis normais e congela o rival por 0,8s sem defesa.",
      },
      {
        name: "Expurgo Ideológico / Ombrada (U)",
        desc: "De perto, agarrão de comando indefensável (17 dano); de longe, ombrada com Super Armor.",
      },
      {
        name: "Pisão do BNDES (↓+S)",
        desc: "Pisão blindado (2 hits de armor) com onda de choque baixa no chão.",
      },
    ],
    ultimate: {
      name: "A Grande Conciliação",
      desc: "Onda de choque nacional-popular seguida de 2 tanques telegrafados do BNDES.",
    },
  },
};

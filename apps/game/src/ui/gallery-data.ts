import { BRAWLER_STAGES } from "../game/brawler/stages";
import { INTRO_SUBTITLES } from "../game/match";
import {
  ALLY_CHAT_LINES,
  ALLY_CHAT_NICKS,
  OPPONENTS,
  PEDRO_EVIL_RANTS,
  PEDRO_EVIL_TAUNTS,
  PEDRO_RANTS,
  TROLL_CHAT_LINES,
  TROLL_CHAT_NICKS,
} from "../game/roster";
import type { StageId, VoiceId } from "../game/types";
import { assetUrl, optimizedSpriteUrl } from "../platform/asset-url";
import { STAGE_URLS } from "../platform/assets";
import type { MusicTrack } from "../platform/audio/music";

export type VoiceCategory = "pedro" | "pedro_evil" | "announcer" | "opponents" | "chat" | "brawler";

export interface GalleryChatGroup {
  readonly id: "allies" | "trolls" | "events";
  readonly label: string;
  readonly accent: string;
  readonly lines: readonly string[];
}

export const GALLERY_CHAT_GROUPS: readonly GalleryChatGroup[] = [
  {
    id: "allies",
    label: "Aliados",
    accent: "#34d399",
    lines: ALLY_CHAT_LINES,
  },
  {
    id: "trolls",
    label: "Trolls",
    accent: "#f87171",
    lines: TROLL_CHAT_LINES,
  },
  {
    id: "events",
    label: "Eventos da Live",
    accent: "#facc15",
    lines: [
      "Live iniciada! Segure PRA TRÁS para defender, ABAIXE + J/K para golpe baixo/rasteira!",
      '🔨 PEDRO ATIVOU: "MARTELO DO BAN!! CALMA É O CARALHO!!"',
      "💥⚡ HYPER CLASH!! AS DUAS ULTIMATES SE ANULARAM NO AR!!",
      "⚡💥 O GRANDE LÍDER RACHOU A TELA AO MEIO!!",
      "🔥 REAGIU A TEMPO E ANULOU O RACHA DO PARTIDO!!",
      "💪 O GRANDE LÍDER TIROU A CAMISA PRA CARREGAR A BARRA! INTERROMPA!",
      "🔥 STALIN-VARGAS ESTÁ CARREGANDO FÚRIA NACIONAL-POPULAR! BATA NELE!",
      "🔪⚡ PIKACHU CHAMOU MINI BURNOUT! BATA NELE PARA INTERROMPER!",
      '"CALA A BOCA MOLEQUE" KKKKKKK O PEDRO CORINGOU',
    ],
  },
];

export const GALLERY_OPPONENT_QUOTES = OPPONENTS;
export const GALLERY_BRAWLER_STAGES = BRAWLER_STAGES;
export const GALLERY_CHAT_NICKS = {
  allies: ALLY_CHAT_NICKS,
  trolls: TROLL_CHAT_NICKS,
} as const;

export interface GalleryVoiceEntry {
  readonly id: VoiceId;
  readonly category: VoiceCategory;
  readonly label: string;
  readonly quote: string;
}

export interface GalleryMusicEntry {
  readonly track: MusicTrack;
  readonly title: string;
  readonly subtitle: string;
  readonly where: string;
  readonly coverUrl: string;
  readonly accent: string;
  readonly originalUrl?: string;
}

export interface GalleryArtEntry {
  readonly id: string;
  readonly kind: "stage" | "props";
  readonly stageId?: StageId;
  readonly title: string;
  readonly subtitle: string;
  readonly imageUrl: string;
  readonly lockedByEvil?: boolean;
}

const UNIQUE_PEDRO_EVIL_VOICES: GalleryVoiceEntry[] = (() => {
  const seen = new Set<VoiceId>();
  const out: GalleryVoiceEntry[] = [
    {
      id: "pedro_dourado_ahhhh",
      category: "pedro_evil",
      label: "ULTIMATE — BERRO",
      quote: "AHHHHHHHH!! (Invocação do Magnânimo Sapo Dourado)",
    },
  ];
  seen.add("pedro_dourado_ahhhh");

  for (const t of PEDRO_EVIL_TAUNTS) {
    if (seen.has(t.voice)) continue;
    seen.add(t.voice);
    out.push({
      id: t.voice,
      category: "pedro_evil",
      label: `TAUNT • ${t.orb}`,
      quote: t.text,
    });
  }
  for (const r of PEDRO_EVIL_RANTS) {
    if (seen.has(r.voice)) continue;
    seen.add(r.voice);
    out.push({
      id: r.voice,
      category: "pedro_evil",
      label: `ESPECIAL • ${r.orb}`,
      quote: r.text,
    });
  }
  return out;
})();

export const GALLERY_VOICES: readonly GalleryVoiceEntry[] = [
  ...PEDRO_RANTS.map((r): GalleryVoiceEntry => ({
    id: r.voice,
    category: "pedro",
    label: `ESPECIAL • ${r.orb}`,
    quote: r.text,
  })),
  {
    id: "pedro_taunt",
    category: "pedro",
    label: "PROVOCAÇÃO (TAUNT)",
    quote: "SUA MÃE AQUELA VAGABUNDA DO CARALHO!",
  },
  {
    id: "pedro_banido",
    category: "pedro",
    label: "ULTIMATE — BANIDO",
    quote: "Calma é o caralho! Que coisa chata! Bane esse imbecil da live!",
  },
  {
    id: "pedro_beijo_alegre",
    category: "pedro",
    label: "VITÓRIA (ALEGRE)",
    quote: "Beijo no coração de todos, falou, valeu e até mais!",
  },
  {
    id: "pedro_beijo_entediado",
    category: "pedro",
    label: "VITÓRIA W.O. (ENTEDIADO)",
    quote: "Beijo no coração de todos, falou, valeu e até mais...",
  },
  ...UNIQUE_PEDRO_EVIL_VOICES,
  {
    id: "round_um",
    category: "announcer",
    label: "NARRADOR • ROUND 1",
    quote: "Bora pro debate, rapaziada! Round 1 — Lutem!",
  },
  {
    id: "lutem",
    category: "announcer",
    label: "NARRADOR • DEBATAM!",
    quote: "Debatam!!",
  },
  {
    id: "super_pedro",
    category: "announcer",
    label: "NARRADOR • PEDRO CORINGOU",
    quote: "Segura que o Pedro coringou! Agora vai sobrar pra mãe de todo mundo!",
  },
  {
    id: "ko_pedro",
    category: "announcer",
    label: "NARRADOR • NOCAUTE PEDRO",
    quote: "Nocaute! Fim de papo no chat! Pedro Ivo venceu!",
  },
  {
    id: "ko_derrota",
    category: "announcer",
    label: "NARRADOR • DERROTA",
    quote: "Complicou pro Pedro, hein galera... hoje o chat venceu!",
  },
  {
    id: "intro_velho_fascista_1",
    category: "announcer",
    label: "INTRO • VELHO FASCISTA #1",
    quote: INTRO_SUBTITLES.intro_velho_fascista_1 ?? "",
  },
  {
    id: "intro_velho_fascista_2",
    category: "announcer",
    label: "INTRO • VELHO FASCISTA #2",
    quote: INTRO_SUBTITLES.intro_velho_fascista_2 ?? "",
  },
  {
    id: "intro_nando_duo_1",
    category: "announcer",
    label: "INTRO • NANDO & TEEN #1",
    quote: INTRO_SUBTITLES.intro_nando_duo_1 ?? "",
  },
  {
    id: "intro_nando_duo_2",
    category: "announcer",
    label: "INTRO • NANDO & TEEN #2",
    quote: INTRO_SUBTITLES.intro_nando_duo_2 ?? "",
  },
  {
    id: "intro_pavanaton_1",
    category: "announcer",
    label: "INTRO • PAVANATON",
    quote: INTRO_SUBTITLES.intro_pavanaton_1 ?? "",
  },
  {
    id: "intro_tijolo_1",
    category: "announcer",
    label: "INTRO • TIJOLO",
    quote: INTRO_SUBTITLES.intro_tijolo_1 ?? "",
  },
  {
    id: "intro_chimarrao_1",
    category: "announcer",
    label: "INTRO • CHIMARRÃO #1",
    quote: INTRO_SUBTITLES.intro_chimarrao_1 ?? "",
  },
  {
    id: "intro_chimarrao_2",
    category: "announcer",
    label: "INTRO • CHIMARRÃO #2",
    quote: INTRO_SUBTITLES.intro_chimarrao_2 ?? "",
  },
  {
    id: "intro_f50_1",
    category: "announcer",
    label: "INTRO • CAÇA F-50",
    quote: INTRO_SUBTITLES.intro_f50_1 ?? "",
  },
  {
    id: "intro_krupskaia_1",
    category: "announcer",
    label: "INTRO • KRUPSKAIA #1",
    quote: INTRO_SUBTITLES.intro_krupskaia_1 ?? "",
  },
  {
    id: "intro_krupskaia_2",
    category: "announcer",
    label: "INTRO • KRUPSKAIA #2",
    quote: INTRO_SUBTITLES.intro_krupskaia_2 ?? "",
  },
  {
    id: "intro_stalin_kawaii_1",
    category: "announcer",
    label: "INTRO • STALIN KAWAII #1",
    quote: INTRO_SUBTITLES.intro_stalin_kawaii_1 ?? "",
  },
  {
    id: "intro_stalin_kawaii_2",
    category: "announcer",
    label: "INTRO • STALIN KAWAII #2",
    quote: INTRO_SUBTITLES.intro_stalin_kawaii_2 ?? "",
  },
  {
    id: "intro_capitao_burnout_1",
    category: "announcer",
    label: "INTRO • CAP. BURNOUT",
    quote: INTRO_SUBTITLES.intro_capitao_burnout_1 ?? "",
  },
  {
    id: "intro_crepe_1",
    category: "announcer",
    label: "INTRO • CREPE",
    quote: INTRO_SUBTITLES.intro_crepe_1 ?? "",
  },
  {
    id: "intro_gaiofato_1",
    category: "announcer",
    label: "INTRO • PIKACHU DO LÍDER #1",
    quote: INTRO_SUBTITLES.intro_gaiofato_1 ?? "",
  },
  {
    id: "intro_gaiofato_2",
    category: "announcer",
    label: "INTRO • PIKACHU DO LÍDER #2",
    quote: INTRO_SUBTITLES.intro_gaiofato_2 ?? "",
  },
  {
    id: "intro_pescador_mmt_1",
    category: "announcer",
    label: "INTRO • PESCADOR MMT #1",
    quote: INTRO_SUBTITLES.intro_pescador_mmt_1 ?? "",
  },
  {
    id: "intro_pescador_mmt_2",
    category: "announcer",
    label: "INTRO • PESCADOR MMT #2",
    quote: INTRO_SUBTITLES.intro_pescador_mmt_2 ?? "",
  },
  {
    id: "intro_pescador_mmt_3",
    category: "announcer",
    label: "INTRO • PESCADOR MMT #3",
    quote: INTRO_SUBTITLES.intro_pescador_mmt_3 ?? "",
  },
  {
    id: "intro_pescador_mmt_4",
    category: "announcer",
    label: "INTRO • PESCADOR MMT #4",
    quote: INTRO_SUBTITLES.intro_pescador_mmt_4 ?? "",
  },
  {
    id: "intro_pescador_mmt_5",
    category: "announcer",
    label: "INTRO • PESCADOR MMT #5",
    quote: INTRO_SUBTITLES.intro_pescador_mmt_5 ?? "",
  },
  {
    id: "intro_grande_lider_1",
    category: "announcer",
    label: "INTRO • GRANDE LÍDER",
    quote: INTRO_SUBTITLES.intro_grande_lider_1 ?? "",
  },
  {
    id: "intro_stalin_vargas_1",
    category: "announcer",
    label: "INTRO • STALIN-VARGAS #1",
    quote: INTRO_SUBTITLES.intro_stalin_vargas_1 ?? "",
  },
  {
    id: "intro_stalin_vargas_2",
    category: "announcer",
    label: "INTRO • STALIN-VARGAS #2",
    quote: INTRO_SUBTITLES.intro_stalin_vargas_2 ?? "",
  },
  {
    id: "intro_stalin_vargas_3",
    category: "announcer",
    label: "INTRO • STALIN-VARGAS #3",
    quote: INTRO_SUBTITLES.intro_stalin_vargas_3 ?? "",
  },
  {
    id: "taunt_camisa",
    category: "announcer",
    label: "NARRADOR • TIROU A CAMISA",
    quote: "Opa, opa, opa! Ele tirou a camisa no meio do debate, chat! Olha o shape do homem!",
  },
  {
    id: "wo_sectario",
    category: "announcer",
    label: "NARRADOR • W.O. SECTÁRIO",
    quote: "Eita! Olha quem tá aqui! Chamou de sectário! E acabou a luta! Derrota por W.O.!",
  },
  {
    id: "select_velho_fascista",
    category: "announcer",
    label: "SELEÇÃO • VELHO FASCISTA MORTO",
    quote: "Velho Fascista Morto!",
  },
  {
    id: "select_nando",
    category: "announcer",
    label: "SELEÇÃO • NANDO & TEEN",
    quote: "Nando e Teen!",
  },
  {
    id: "select_brasao",
    category: "announcer",
    label: "SELEÇÃO • BRASÃO DE LACRAS",
    quote: "Brasão de Lacras!",
  },
  {
    id: "select_pavanaton",
    category: "announcer",
    label: "SELEÇÃO • PAVANATON",
    quote: "Pavanaton!",
  },
  {
    id: "select_dep_reels",
    category: "announcer",
    label: "SELEÇÃO • DEPUTADO REELS",
    quote: "Deputado Reels!",
  },
  {
    id: "select_tijolo",
    category: "announcer",
    label: "SELEÇÃO • TIJOLO",
    quote: "Tijolo da Revolução!",
  },
  {
    id: "select_chimarrao",
    category: "announcer",
    label: "SELEÇÃO • CHIMARRÃO",
    quote: "Chimarrão Revolucionário!",
  },
  {
    id: "select_f50",
    category: "announcer",
    label: "SELEÇÃO • CAÇA F-50",
    quote: "Caça F-50!",
  },
  {
    id: "select_krupskaia",
    category: "announcer",
    label: "SELEÇÃO • KRUPSKAIA",
    quote: "Krupskaiaboladona!",
  },
  {
    id: "select_stalin_kawaii",
    category: "announcer",
    label: "SELEÇÃO • STALIN KAWAII",
    quote: "Stalin_Kawaii_2007!",
  },
  {
    id: "select_cap_burnout",
    category: "announcer",
    label: "SELEÇÃO • CAP. BURNOUT",
    quote: "Capitão Burnout!",
  },
  {
    id: "select_crepe",
    category: "announcer",
    label: "SELEÇÃO • CREPE",
    quote: "Crepe!",
  },
  {
    id: "select_pikachu",
    category: "announcer",
    label: "SELEÇÃO • PIKACHU DO LÍDER",
    quote: "Pikachu do Grande Líder!",
  },
  {
    id: "select_pescador_mmt",
    category: "announcer",
    label: "SELEÇÃO • PESCADOR DA MMT",
    quote: "Pescador da MMT!",
  },
  {
    id: "select_grande_lider",
    category: "announcer",
    label: "SELEÇÃO • GRANDE LÍDER #1",
    quote: "Grande Líder! (#1)",
  },
  {
    id: "select_grande_lider_2",
    category: "announcer",
    label: "SELEÇÃO • GRANDE LÍDER #2",
    quote: "Grande Líder! (#2)",
  },
  {
    id: "select_grande_lider_3",
    category: "announcer",
    label: "SELEÇÃO • GRANDE LÍDER #3",
    quote: "Grande Líder! (#3)",
  },
  {
    id: "select_grande_lider_4",
    category: "announcer",
    label: "SELEÇÃO • GRANDE LÍDER #4",
    quote: "Grande Líder! (#4)",
  },
  {
    id: "select_grande_lider_5",
    category: "announcer",
    label: "SELEÇÃO • GRANDE LÍDER #5",
    quote: "Grande Líder! (#5)",
  },
  {
    id: "select_grande_lider_6",
    category: "announcer",
    label: "SELEÇÃO • GRANDE LÍDER #6",
    quote: "Grande Líder! (#6)",
  },
  {
    id: "select_stalin_vargas",
    category: "announcer",
    label: "SELEÇÃO • STALIN-VARGAS #1",
    quote: "Stalin-Vargas! (#1)",
  },
  {
    id: "select_stalin_vargas_2",
    category: "announcer",
    label: "SELEÇÃO • STALIN-VARGAS #2",
    quote: "Stalin-Vargas! (#2)",
  },
];

export const GALLERY_TRACKS: readonly GalleryMusicEntry[] = [
  {
    track: "classic",
    title: "AtEU Robô",
    subtitle: "Tema Principal • Arcade Edition",
    where: "Menus, Mapa da Campanha e lutas padrão",
    coverUrl: STAGE_URLS.kremlin,
    accent: "#facc15",
    originalUrl: "https://www.youtube.com/watch?v=QA33yr0YveY",
  },
  {
    track: "velho_fascista_morto",
    title: "Escutem o Professor Aivo! (Olavo é um Fascista Morto)",
    subtitle: "Tema do Capítulo 1a • Olavismo",
    where: "Batalha contra Velho Fascista Morto",
    coverUrl: STAGE_URLS.olavismo,
    accent: "#a8a29e",
    originalUrl: "https://www.youtube.com/watch?v=CkGJNgeNHGI",
  },
  {
    track: "calma_rock",
    title: "Calma é o Caralho",
    subtitle: "Tema do Capítulo 1b • Guitarra da Shopee",
    where: "Batalha contra Nando & Teen",
    coverUrl: STAGE_URLS.olavismo,
    accent: "#f59e0b",
    originalUrl: "https://www.youtube.com/watch?v=bhlAcsdB2IY",
  },
  {
    track: "nile",
    title: "Pavanatom, o Faraó do Capital",
    subtitle: "Tema do Vale do Nilo • Beat 'em Up",
    where: "Batalha contra Pavanaton e modo Briga de Rua — Vale do Nilo",
    coverUrl: STAGE_URLS.nile,
    accent: "#eab308",
    originalUrl: "https://www.youtube.com/watch?v=cO1LDEPLrYU",
  },
  {
    track: "nkvd_teen",
    title: "Somos a N-K-V-D-Teen!!",
    subtitle: "Tema do Capítulo 4 • Esquerdismo",
    where: "Tijolo, Chimarrão, Caça F-50, Krupskaia e Stalin Kawaii",
    coverUrl: STAGE_URLS.esquerdismo,
    accent: "#ef4444",
    originalUrl: "https://www.youtube.com/watch?v=RcJLwQMPPD8",
  },
  {
    track: "farol_brazino",
    title: "Farol Brazino (Golpe da Galera)",
    subtitle: "Tema do Grande Líder • Praça Vermelha",
    where: "Batalha contra o Grande Líder",
    coverUrl: STAGE_URLS.kremlin,
    accent: "#dc2626",
    originalUrl: "https://www.youtube.com/watch?v=--9TeLEEL-s",
  },
  {
    track: "eu_avisei",
    title: "Eu Avisei",
    subtitle: "Tema do Covardismo & Oportunismo de Esquerda",
    where: "Capitão Burnout, Crepe, Pikachu do Grande Líder, Pescador MMT e Stalin-Vargas",
    coverUrl: STAGE_URLS.covardismo,
    accent: "#38bdf8",
  },
];

export const GALLERY_STAGES_ART: readonly GalleryArtEntry[] = [
  {
    id: "stage_olavismo",
    kind: "stage",
    stageId: "olavismo",
    title: "Porão Olavista",
    subtitle: "Capítulo 1 & 2 — Olavismo e Oportunismo de Direita",
    imageUrl: STAGE_URLS.olavismo,
  },
  {
    id: "stage_nile",
    kind: "stage",
    stageId: "nile",
    title: "Vale do Nilo",
    subtitle: "Capítulo 3 & Briga de Rua — Domínio do Faraó do Capital",
    imageUrl: STAGE_URLS.nile,
  },
  {
    id: "stage_esquerdismo",
    kind: "stage",
    stageId: "esquerdismo",
    title: "Pátio do DCE",
    subtitle: "Capítulo 4 — Esquerdismo & NKVD Teen",
    imageUrl: STAGE_URLS.esquerdismo,
  },
  {
    id: "stage_covardismo",
    kind: "stage",
    stageId: "covardismo",
    title: "Estúdio 4h AM",
    subtitle: "Capítulo 5 — Covardismo & Live de 6 Horas",
    imageUrl: STAGE_URLS.covardismo,
  },
  {
    id: "stage_kremlin",
    kind: "stage",
    stageId: "kremlin",
    title: "Praça Vermelha",
    subtitle: "Capítulo 6 — Oportunismo de Esquerda & Chefe Final",
    imageUrl: STAGE_URLS.kremlin,
  },
];

export const GALLERY_PROPS_ART: readonly GalleryArtEntry[] = [
  {
    id: "art_logo",
    kind: "props",
    title: "Logo Oficial — Ateu Informa Fighter II",
    subtitle: "Identidade Arcade Edition",
    imageUrl: assetUrl("/logo.png?v=7"),
  },
  {
    id: "art_golden_frog",
    kind: "props",
    title: "Magnânimo Sapo Dourado & Raio da Clareza",
    subtitle: "Spritesheet 4×2 exclusivo do Pedro Evil Dourado",
    imageUrl: optimizedSpriteUrl("/sprites/fx/golden_frog.png?v=2"),
    lockedByEvil: true,
  },
  {
    id: "art_cacatua",
    kind: "props",
    title: "Cacatua do Tijolo (Voo 8 Frames)",
    subtitle: "Ciclo completo 4×2 de voo e ataque",
    imageUrl: optimizedSpriteUrl("/sprites/fx/cacatua.png?v=1"),
  },
  {
    id: "art_deputado_reels_fx",
    kind: "props",
    title: "Props do Deputado Reels",
    subtitle: "Projétil de bosta, splat de balão, palanquinho da Câmara e ring light",
    imageUrl: optimizedSpriteUrl("/sprites/fx/deputado_reels_fx.png?v=1"),
  },
  {
    id: "art_powers",
    kind: "props",
    title: "Atlas de Poderes & Projéteis",
    subtitle: "F-50, Míssil, Ban Hammer, Sibéria, Erva-Mate, Anzol e Vórtice",
    imageUrl: optimizedSpriteUrl("/sprites/fx/fx_powers.png?v=1"),
  },
  {
    id: "art_props",
    kind: "props",
    title: "Atlas de Props Satíricos",
    subtitle: "Mustang, Caixa Shopee, Tomos, Moedas, Crepe, Teclado RGB e Megafone",
    imageUrl: optimizedSpriteUrl("/sprites/fx/fx_props.png?v=1"),
  },
  {
    id: "art_fx_uniques",
    kind: "props",
    title: "Atlas de Especiais Únicos",
    subtitle: "Gêiser de Chimarrão, Pirâmide Dourada, Carimbo Projeto Nacional e Moldura Reels",
    imageUrl: optimizedSpriteUrl("/sprites/fx/fx_uniques.png?v=1"),
  },
  {
    id: "art_vfx_melee",
    kind: "props",
    title: "VFX de Golpes Comuns (Slashes)",
    subtitle: "Soco, Chute, Rasteira e Uppercut em 4 frames tintáveis",
    imageUrl: optimizedSpriteUrl("/sprites/fx/vfx_melee.png?v=1"),
  },
  {
    id: "art_vfx_impacts",
    kind: "props",
    title: "VFX de Impactos & Defesa",
    subtitle: "Hit leve, hit pesado, escudo de bloqueio e faísca de choque",
    imageUrl: optimizedSpriteUrl("/sprites/fx/vfx_impacts.png?v=1"),
  },
  {
    id: "art_vfx_aoe",
    kind: "props",
    title: "VFX de Área, Buff & Debuff",
    subtitle: "Anel de telegrafia, explosão em área, aura de buff e pulso de debuff",
    imageUrl: optimizedSpriteUrl("/sprites/fx/vfx_aoe.png?v=1"),
  },
  {
    id: "art_vfx_motion",
    kind: "props",
    title: "VFX de Movimento & Super",
    subtitle: "Dash, poeira de aterrissagem, flash de super e invocação",
    imageUrl: optimizedSpriteUrl("/sprites/fx/vfx_motion.png?v=1"),
  },
  {
    id: "art_fisherman",
    kind: "props",
    title: "Cameo do Pescador no Nilo",
    subtitle: "Abstenção Consciente na margem do rio",
    imageUrl: optimizedSpriteUrl("/stages/vale_do_nilo/pescador_cameo.png?v=1"),
  },
];

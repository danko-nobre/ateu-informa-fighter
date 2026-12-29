import { PEDRO_EVIL_RANTS, PEDRO_EVIL_TAUNTS, PEDRO_RANTS } from "../game/roster";
import type { StageId, VoiceId } from "../game/types";
import { assetUrl, optimizedSpriteUrl } from "../platform/asset-url";
import { STAGE_URLS } from "../platform/assets";
import type { MusicTrack } from "../platform/audio/music";

export type VoiceCategory = "pedro" | "pedro_evil" | "announcer";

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
    quote: "BANIDO DA LIVE!!!!",
  },
  {
    id: "super_pedro",
    category: "pedro",
    label: "SUPER CLÁSSICO",
    quote: "CALMA É O CARALHO!!",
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
    quote: "Round 1 — Lute!",
  },
  {
    id: "lutem",
    category: "announcer",
    label: "NARRADOR • DEBATAM!",
    quote: "Debatam!!",
  },
  {
    id: "ko_pedro",
    category: "announcer",
    label: "NARRADOR • K.O. PEDRO",
    quote: "K.O.! Vitória do Pedro Ivo!",
  },
  {
    id: "ko_derrota",
    category: "announcer",
    label: "NARRADOR • DERROTA",
    quote: "Derrota!",
  },
  {
    id: "intro_velho_fascista_1",
    category: "announcer",
    label: "INTRO • VELHO FASCISTA #1",
    quote: "Direto do além: o Velho Fascista Morto!",
  },
  {
    id: "intro_velho_fascista_2",
    category: "announcer",
    label: "INTRO • VELHO FASCISTA #2",
    quote: "Vem aí o Defunto Fascista que ainda passa vergonha no YouTube!",
  },
  {
    id: "intro_nando_duo_1",
    category: "announcer",
    label: "INTRO • NANDO & TEEN #1",
    quote: "Com seu Mustang da Shopee e um violão desafinado: Nando e Teen!",
  },
  {
    id: "intro_nando_duo_2",
    category: "announcer",
    label: "INTRO • NANDO & TEEN #2",
    quote: "Vem aí o Pinscher Moura e o eterno adolescente que não larga as bola dele!",
  },
  {
    id: "intro_pavanaton_1",
    category: "announcer",
    label: "INTRO • PAVANATON",
    quote: "Apresentação do Pavanaton, o Faraó do Vale do Nilo!",
  },
  {
    id: "intro_tijolo_1",
    category: "announcer",
    label: "INTRO • TIJOLO",
    quote: "Apresentação do Tijolo da Revolução",
  },
  {
    id: "intro_chimarrao_1",
    category: "announcer",
    label: "INTRO • CHIMARRÃO #1",
    quote: "Apresentação do Chimarrão da Revolução #1",
  },
  {
    id: "intro_chimarrao_2",
    category: "announcer",
    label: "INTRO • CHIMARRÃO #2",
    quote: "Apresentação do Chimarrão da Revolução #2",
  },
  {
    id: "intro_f50_1",
    category: "announcer",
    label: "INTRO • CAÇA F-50",
    quote: "Apresentação do Caça F-50",
  },
  {
    id: "intro_krupskaia_1",
    category: "announcer",
    label: "INTRO • KRUPSKAIA #1",
    quote: "Apresentação da Krupskaia #1",
  },
  {
    id: "intro_krupskaia_2",
    category: "announcer",
    label: "INTRO • KRUPSKAIA #2",
    quote: "Apresentação da Krupskaia #2",
  },
  {
    id: "intro_stalin_kawaii_1",
    category: "announcer",
    label: "INTRO • STALIN KAWAII #1",
    quote: "Apresentação do Stalin Kawaii #1",
  },
  {
    id: "intro_stalin_kawaii_2",
    category: "announcer",
    label: "INTRO • STALIN KAWAII #2",
    quote: "Apresentação do Stalin Kawaii #2",
  },
  {
    id: "intro_capitao_burnout_1",
    category: "announcer",
    label: "INTRO • CAP. BURNOUT",
    quote: "Apresentação do Capitão Burnout",
  },
  {
    id: "intro_crepe_1",
    category: "announcer",
    label: "INTRO • CREPE",
    quote: "O intérprete oficial do Grande Líder: Crepe!",
  },
  {
    id: "intro_gaiofato_1",
    category: "announcer",
    label: "INTRO • PIKACHU DO LÍDER #1",
    quote: "O fiscal da pureza revolucionária da DCE: Pikachu do Grande Líder!",
  },
  {
    id: "intro_gaiofato_2",
    category: "announcer",
    label: "INTRO • PIKACHU DO LÍDER #2",
    quote: "Chamando todo mundo de pelego ao vivo: Galhofraco!",
  },
  {
    id: "intro_pescador_mmt_1",
    category: "announcer",
    label: "INTRO • PESCADOR MMT #1",
    quote: "O adulto na sala que prefere ir pescar do que votar: Pescador da MMT!",
  },
  {
    id: "intro_pescador_mmt_2",
    category: "announcer",
    label: "INTRO • PESCADOR MMT #2",
    quote:
      "O autoproclamado melhor economista do YouTube, pronto pra passar pano: Pescador da MMT!",
  },
  {
    id: "intro_pescador_mmt_3",
    category: "announcer",
    label: "INTRO • PESCADOR MMT #3",
    quote: "O melhor economista do YouTube e policial bom do Grande Líder: Pescador da MMT!",
  },
  {
    id: "intro_pescador_mmt_4",
    category: "announcer",
    label: "INTRO • PESCADOR MMT #4",
    quote: "Haddad é igualzinho Tarcísio, disse o grande pescador!",
  },
  {
    id: "intro_pescador_mmt_5",
    category: "announcer",
    label: "INTRO • PESCADOR MMT #5",
    quote: "O pescador da MMT voltou da pescaria e pegou um pelegão!",
  },
  {
    id: "intro_grande_lider_1",
    category: "announcer",
    label: "INTRO • GRANDE LÍDER",
    quote: "Apresentação do Grande Líder",
  },
  {
    id: "intro_stalin_vargas_1",
    category: "announcer",
    label: "INTRO • STALIN-VARGAS #1",
    quote: "A fusão mais maluca do oportunismo! O grande Stalin-Vargas!",
  },
  {
    id: "intro_stalin_vargas_2",
    category: "announcer",
    label: "INTRO • STALIN-VARGAS #2",
    quote: "A conciliação suprema! Stalin-Vargas!",
  },
  {
    id: "intro_stalin_vargas_3",
    category: "announcer",
    label: "INTRO • STALIN-VARGAS #3",
    quote:
      "Pra turma que segue esse megazord do inferno, Ciro que é massa! Se preparem pro Ciro 2!!!!",
  },
  {
    id: "taunt_camisa",
    category: "announcer",
    label: "GRANDE LÍDER • SHAPE",
    quote: "Tirou a camisa no meio do debate!",
  },
  {
    id: "wo_sectario",
    category: "announcer",
    label: "GRANDE LÍDER • W.O.",
    quote: "Entrada triunfal na call do Capitão Burnout!",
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

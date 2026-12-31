import type { VoiceId } from "../../game/types";
import { assetUrl } from "../asset-url";
import type { AudioSettings } from "../settings";

type WebkitAudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
  webkitOfflineAudioContext?: typeof OfflineAudioContext;
};

type VoiceChannel = "announcer" | "pedro" | "enemy";

export const VOICE_SRCS: Record<VoiceId, string> = {
  intro_capitao_burnout_1: assetUrl("/audio/announcer/intro_capitao_burnout_1.mp3?v=1"),
  intro_chimarrao_1: assetUrl("/audio/announcer/intro_chimarrao_1.mp3?v=1"),
  intro_chimarrao_2: assetUrl("/audio/announcer/intro_chimarrao_2.mp3?v=1"),
  intro_crepe_1: assetUrl("/audio/announcer/intro_crepe_1.mp3?v=1"),
  intro_f50_1: assetUrl("/audio/announcer/intro_f50_1.mp3?v=1"),
  intro_gaiofato_1: assetUrl("/audio/announcer/intro_gaiofato_1.mp3?v=1"),
  intro_gaiofato_2: assetUrl("/audio/announcer/intro_gaiofato_2.mp3?v=1"),
  intro_grande_lider_1: assetUrl("/audio/announcer/intro_grande_lider_1.mp3?v=1"),
  intro_krupskaia_1: assetUrl("/audio/announcer/intro_krupskaia_1.mp3?v=1"),
  intro_krupskaia_2: assetUrl("/audio/announcer/intro_krupskaia_2.mp3?v=1"),
  intro_nando_duo_1: assetUrl("/audio/announcer/intro_nando_duo_1.mp3?v=1"),
  intro_nando_duo_2: assetUrl("/audio/announcer/intro_nando_duo_2.mp3?v=1"),
  intro_pavanaton_1: assetUrl("/audio/announcer/intro_pavanaton_1.mp3?v=1"),
  intro_pescador_mmt_1: assetUrl("/audio/announcer/intro_pescador_mmt_1.mp3?v=1"),
  intro_pescador_mmt_2: assetUrl("/audio/announcer/intro_pescador_mmt_2.mp3?v=1"),
  intro_pescador_mmt_3: assetUrl("/audio/announcer/intro_pescador_mmt_3.mp3?v=1"),
  intro_pescador_mmt_4: assetUrl("/audio/announcer/intro_pescador_mmt_4.mp3?v=1"),
  intro_pescador_mmt_5: assetUrl("/audio/announcer/intro_pescador_mmt_5.mp3?v=1"),
  intro_stalin_kawaii_1: assetUrl("/audio/announcer/intro_stalin_kawaii_1.mp3?v=1"),
  intro_stalin_kawaii_2: assetUrl("/audio/announcer/intro_stalin_kawaii_2.mp3?v=1"),
  intro_stalin_vargas_1: assetUrl("/audio/announcer/intro_stalin_vargas_1.mp3?v=1"),
  intro_stalin_vargas_2: assetUrl("/audio/announcer/intro_stalin_vargas_2.mp3?v=1"),
  intro_stalin_vargas_3: assetUrl("/audio/announcer/intro_stalin_vargas_3.mp3?v=1"),
  intro_tijolo_1: assetUrl("/audio/announcer/intro_tijolo_1.mp3?v=1"),
  intro_velho_fascista_1: assetUrl("/audio/announcer/intro_velho_fascista_1.mp3?v=1"),
  intro_velho_fascista_2: assetUrl("/audio/announcer/intro_velho_fascista_2.mp3?v=1"),
  select_brasao: assetUrl("/audio/announcer/select_brasao.mp3?v=1"),
  select_cap_burnout: assetUrl("/audio/announcer/select_cap_burnout.mp3?v=1"),
  select_chimarrao: assetUrl("/audio/announcer/select_chimarrao.mp3?v=1"),
  select_crepe: assetUrl("/audio/announcer/select_crepe.mp3?v=1"),
  select_dep_reels: assetUrl("/audio/announcer/select_dep_reels.mp3?v=1"),
  select_f50: assetUrl("/audio/announcer/select_f50.mp3?v=1"),
  select_grande_lider: assetUrl("/audio/announcer/select_grande_lider.mp3?v=1"),
  select_grande_lider_2: assetUrl("/audio/announcer/select_grande_lider_2.mp3?v=1"),
  select_grande_lider_3: assetUrl("/audio/announcer/select_grande_lider_3.mp3?v=1"),
  select_grande_lider_4: assetUrl("/audio/announcer/select_grande_lider_4.mp3?v=1"),
  select_grande_lider_5: assetUrl("/audio/announcer/select_grande_lider_5.mp3?v=1"),
  select_grande_lider_6: assetUrl("/audio/announcer/select_grande_lider_6.mp3?v=1"),
  select_krupskaia: assetUrl("/audio/announcer/select_krupskaia.mp3?v=1"),
  select_nando: assetUrl("/audio/announcer/select_nando.mp3?v=1"),
  select_pavanaton: assetUrl("/audio/announcer/select_pavanaton.mp3?v=1"),
  select_pescador_mmt: assetUrl("/audio/announcer/select_pescador_mmt.mp3?v=1"),
  select_pikachu: assetUrl("/audio/announcer/select_pikachu.mp3?v=1"),
  select_stalin_kawaii: assetUrl("/audio/announcer/select_stalin_kawaii.mp3?v=1"),
  select_stalin_vargas: assetUrl("/audio/announcer/select_stalin_vargas.mp3?v=1"),
  select_stalin_vargas_2: assetUrl("/audio/announcer/select_stalin_vargas_2.mp3?v=1"),
  select_tijolo: assetUrl("/audio/announcer/select_tijolo.mp3?v=1"),
  select_velho_fascista: assetUrl("/audio/announcer/select_velho_fascista.mp3?v=1"),
  round_um: assetUrl("/audio/announcer/round_um.mp3?v=19"),
  lutem: assetUrl("/audio/announcer/lutem.mp3?v=1"),
  wo_sectario: assetUrl("/audio/announcer/wo_sectario.mp3?v=20"),
  taunt_camisa: assetUrl("/audio/announcer/taunt_camisa.mp3?v=20"),
  super_pedro: assetUrl("/audio/pedro/super.mp3?v=19"),
  ko_pedro: assetUrl("/audio/announcer/ko_pedro.mp3?v=19"),
  ko_derrota: assetUrl("/audio/announcer/ko_derrota.mp3?v=19"),
  pedro_calma: assetUrl("/audio/pedro/rants/calma.mp3?v=19"),
  pedro_vtnc: assetUrl("/audio/pedro/rants/vtnc.mp3?v=20"),
  pedro_seu_cretino: assetUrl("/audio/pedro/rants/seu_cretino.mp3?v=20"),
  pedro_anime: assetUrl("/audio/pedro/rants/anime.mp3?v=19"),
  pedro_dce: assetUrl("/audio/pedro/rants/dce.mp3?v=19"),
  pedro_livro: assetUrl("/audio/pedro/rants/livro.mp3?v=19"),
  pedro_merda: assetUrl("/audio/pedro/rants/merda.mp3?v=19"),
  pedro_puta: assetUrl("/audio/pedro/rants/puta.mp3?v=1"),
  pedro_puta_youtuber: assetUrl("/audio/pedro/rants/puta_youtuber.mp3?v=1"),
  pedro_esfaquear: assetUrl("/audio/pedro/rants/esfaquear.mp3?v=1"),
  pedro_cinico: assetUrl("/audio/pedro/rants/cinico.mp3?v=1"),
  pedro_cadela: assetUrl("/audio/pedro/rants/cadela.mp3?v=1"),
  pedro_beijo_alegre: assetUrl("/audio/pedro/beijo_valeu_alegre.mp3?v=1"),
  pedro_beijo_entediado: assetUrl("/audio/pedro/beijo_valeu_entediado.mp3?v=1"),
  pedro_taunt: assetUrl("/audio/pedro/taunt.mp3?v=19"),
  pedro_banido: assetUrl("/audio/pedro/banido.mp3?v=19"),
  pedro_dourado_ahhhh: assetUrl("/audio/pedro_evil/ahhhh.mp3?v=2"),
  pedro_dourado_clareza: assetUrl("/audio/pedro_evil/clareza.mp3?v=2"),
  pedro_suruba: assetUrl("/audio/pedro_evil/suruba.mp3?v=2"),
  pedro_evil_aposta: assetUrl("/audio/pedro_evil/aposta.mp3?v=2"),
  pedro_evil_aposta_2: assetUrl("/audio/pedro_evil/aposta_2.mp3?v=2"),
  pedro_evil_aposta_3: assetUrl("/audio/pedro_evil/aposta_3.mp3?v=2"),
  pedro_evil_bolinha: assetUrl("/audio/pedro_evil/bolinha.mp3?v=3"),
  pedro_evil_bruno: assetUrl("/audio/pedro_evil/bruno.mp3?v=2"),
  pedro_evil_calma_cacete: assetUrl("/audio/pedro_evil/calma_cacete.mp3?v=2"),
  pedro_evil_calma_caralho: assetUrl("/audio/pedro_evil/calma_caralho.mp3?v=2"),
  pedro_evil_campones_digital: assetUrl("/audio/pedro_evil/campones_digital.mp3?v=2"),
  pedro_evil_celular: assetUrl("/audio/pedro_evil/celular.mp3?v=2"),
  pedro_evil_cinco_minutos: assetUrl("/audio/pedro_evil/cinco_minutos.mp3?v=2"),
  pedro_evil_escritorio: assetUrl("/audio/pedro_evil/escritorio.mp3?v=2"),
  pedro_evil_financiamento: assetUrl("/audio/pedro_evil/financiamento.mp3?v=2"),
  pedro_evil_pai: assetUrl("/audio/pedro_evil/pai.mp3?v=2"),
  pedro_evil_pai_2: assetUrl("/audio/pedro_evil/pai_2.mp3?v=2"),
  pedro_evil_rabo_peludo: assetUrl("/audio/pedro_evil/rabo_peludo.mp3?v=2"),
  pedro_evil_raciocinio: assetUrl("/audio/pedro_evil/raciocinio.mp3?v=2"),
  pedro_evil_risada: assetUrl("/audio/pedro_evil/kakakakakaka.mp3?v=2"),
};

const VOICE_CHANNEL: Record<VoiceId, VoiceChannel> = {
  intro_capitao_burnout_1: "announcer",
  intro_chimarrao_1: "announcer",
  intro_chimarrao_2: "announcer",
  intro_crepe_1: "announcer",
  intro_f50_1: "announcer",
  intro_gaiofato_1: "announcer",
  intro_gaiofato_2: "announcer",
  intro_grande_lider_1: "announcer",
  intro_krupskaia_1: "announcer",
  intro_krupskaia_2: "announcer",
  intro_nando_duo_1: "announcer",
  intro_nando_duo_2: "announcer",
  intro_pavanaton_1: "announcer",
  intro_pescador_mmt_1: "announcer",
  intro_pescador_mmt_2: "announcer",
  intro_pescador_mmt_3: "announcer",
  intro_pescador_mmt_4: "announcer",
  intro_pescador_mmt_5: "announcer",
  intro_stalin_kawaii_1: "announcer",
  intro_stalin_kawaii_2: "announcer",
  intro_stalin_vargas_1: "announcer",
  intro_stalin_vargas_2: "announcer",
  intro_stalin_vargas_3: "announcer",
  intro_tijolo_1: "announcer",
  intro_velho_fascista_1: "announcer",
  intro_velho_fascista_2: "announcer",
  select_brasao: "announcer",
  select_cap_burnout: "announcer",
  select_chimarrao: "announcer",
  select_crepe: "announcer",
  select_dep_reels: "announcer",
  select_f50: "announcer",
  select_grande_lider: "announcer",
  select_grande_lider_2: "announcer",
  select_grande_lider_3: "announcer",
  select_grande_lider_4: "announcer",
  select_grande_lider_5: "announcer",
  select_grande_lider_6: "announcer",
  select_krupskaia: "announcer",
  select_nando: "announcer",
  select_pavanaton: "announcer",
  select_pescador_mmt: "announcer",
  select_pikachu: "announcer",
  select_stalin_kawaii: "announcer",
  select_stalin_vargas: "announcer",
  select_stalin_vargas_2: "announcer",
  select_tijolo: "announcer",
  select_velho_fascista: "announcer",
  round_um: "announcer",
  lutem: "announcer",
  ko_pedro: "announcer",
  ko_derrota: "announcer",
  wo_sectario: "announcer",
  taunt_camisa: "announcer",
  super_pedro: "pedro",
  pedro_calma: "pedro",
  pedro_vtnc: "pedro",
  pedro_seu_cretino: "pedro",
  pedro_anime: "pedro",
  pedro_dce: "pedro",
  pedro_livro: "pedro",
  pedro_merda: "pedro",
  pedro_puta: "pedro",
  pedro_puta_youtuber: "pedro",
  pedro_esfaquear: "pedro",
  pedro_cinico: "pedro",
  pedro_cadela: "pedro",
  pedro_beijo_alegre: "pedro",
  pedro_beijo_entediado: "pedro",
  pedro_taunt: "pedro",
  pedro_banido: "pedro",
  pedro_dourado_ahhhh: "pedro",
  pedro_dourado_clareza: "pedro",
  pedro_suruba: "pedro",
  pedro_evil_aposta: "pedro",
  pedro_evil_aposta_2: "pedro",
  pedro_evil_aposta_3: "pedro",
  pedro_evil_bolinha: "pedro",
  pedro_evil_bruno: "pedro",
  pedro_evil_calma_cacete: "pedro",
  pedro_evil_calma_caralho: "pedro",
  pedro_evil_campones_digital: "pedro",
  pedro_evil_celular: "pedro",
  pedro_evil_cinco_minutos: "pedro",
  pedro_evil_escritorio: "pedro",
  pedro_evil_financiamento: "pedro",
  pedro_evil_pai: "pedro",
  pedro_evil_pai_2: "pedro",
  pedro_evil_rabo_peludo: "pedro",
  pedro_evil_raciocinio: "pedro",
  pedro_evil_risada: "pedro",
};

export interface VoicePlayer {
  play(key: VoiceId): void;
  stop(): void;
}

export function createVoicePlayer(
  isMuted: () => boolean,
  getSettings: () => Readonly<AudioSettings>,
): VoicePlayer {
  const buffers: Partial<Record<VoiceId, AudioBuffer>> = {};
  let currentSrc: AudioBufferSourceNode | null = null;
  let currentEl: HTMLAudioElement | null = null;
  let vctx: AudioContext | null = null;
  let dryGain: GainNode | null = null;
  let delayNode: DelayNode | null = null;

  function ensureEchoBus(): AudioContext | null {
    if (vctx) {
      if (vctx.state === "suspended") {
        vctx.resume().catch(() => undefined);
      }
      return vctx;
    }
    const AC = window.AudioContext ?? (window as WebkitAudioWindow).webkitAudioContext;
    if (!AC) return null;
    try {
      vctx = new AC();
      dryGain = vctx.createGain();
      dryGain.gain.value = 1.0;
      dryGain.connect(vctx.destination);

      delayNode = vctx.createDelay(1.0);
      delayNode.delayTime.value = 0.17;

      const fbGain = vctx.createGain();
      fbGain.gain.value = 0.28;

      const lowpass = vctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 2400;

      const wetGain = vctx.createGain();
      wetGain.gain.value = 0.3;

      delayNode.connect(lowpass);
      lowpass.connect(fbGain);
      fbGain.connect(delayNode);
      lowpass.connect(wetGain);
      wetGain.connect(vctx.destination);
      return vctx;
    } catch {
      vctx = null;
      return null;
    }
  }

  const OAC = window.OfflineAudioContext ?? (window as WebkitAudioWindow).webkitOfflineAudioContext;
  const decoder = OAC ? new OAC(1, 1, 44100) : null;
  if (decoder) {
    (Object.entries(VOICE_SRCS) as [VoiceId, string][]).forEach(([key, src]) => {
      fetch(src)
        .then((res) => {
          if (!res.ok) throw new Error(String(res.status));
          return res.arrayBuffer();
        })
        .then((data) => decoder.decodeAudioData(data))
        .then((buf) => {
          buffers[key] = buf;
        })
        .catch(() => undefined);
    });
  }

  function resolveChannelVolume(channel: VoiceChannel, settings: Readonly<AudioSettings>): number {
    const channelVol =
      channel === "announcer"
        ? settings.announcerVolume
        : channel === "pedro"
          ? settings.pedroVolume
          : settings.enemiesVolume;
    return Math.max(0, Math.min(1, settings.masterVolume * channelVol));
  }

  function shouldApplyEcho(channel: VoiceChannel, settings: Readonly<AudioSettings>): boolean {
    if (channel === "announcer") return true;
    if (channel === "pedro") return settings.pedroEffects;
    return settings.enemiesEffects;
  }

  function playFallback(key: VoiceId, gain: number): void {
    if (typeof Audio === "undefined" || gain <= 0) return;
    const audio = new Audio(VOICE_SRCS[key]);
    audio.volume = Math.min(1, 0.95 * gain);
    audio.onended = () => {
      if (currentEl === audio) currentEl = null;
    };
    currentEl = audio;
    audio.play().catch(() => undefined);
  }

  function stop(): void {
    if (currentSrc) {
      try {
        currentSrc.stop();
      } catch {
        currentSrc = null;
      }
      currentSrc = null;
    }
    if (currentEl) {
      try {
        currentEl.pause();
      } catch {
        currentEl = null;
      }
      currentEl = null;
    }
  }

  return {
    play(key: VoiceId) {
      if (isMuted()) return;
      const settings = getSettings();
      const channel = VOICE_CHANNEL[key];
      const gain = resolveChannelVolume(channel, settings);
      if (gain <= 0) return;

      stop();
      const ctx = ensureEchoBus();
      const buf = buffers[key];
      if (!ctx || !buf || !dryGain || !delayNode) {
        playFallback(key, gain);
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const vol = ctx.createGain();
      vol.gain.value = 0.95 * gain;
      src.connect(vol);
      vol.connect(dryGain);
      if (shouldApplyEcho(channel, settings)) {
        const echoSend = ctx.createGain();
        const now = ctx.currentTime;
        const tailStart = Math.max(0, buf.duration - 0.55);
        const tailPeak = Math.max(tailStart + 0.05, buf.duration - 0.12);
        echoSend.gain.setValueAtTime(0.06, now);
        echoSend.gain.setValueAtTime(0.06, now + tailStart);
        echoSend.gain.linearRampToValueAtTime(0.55, now + tailPeak);
        vol.connect(echoSend);
        echoSend.connect(delayNode);
      }
      src.onended = () => {
        if (currentSrc === src) currentSrc = null;
      };
      src.start();
      currentSrc = src;
    },
    stop,
  };
}

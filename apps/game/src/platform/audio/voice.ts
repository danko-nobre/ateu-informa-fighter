import type { VoiceId } from "../../game/types";
import { assetUrl } from "../asset-url";
import type { AudioSettings } from "../settings";

type WebkitAudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
  webkitOfflineAudioContext?: typeof OfflineAudioContext;
};

type VoiceChannel = "announcer" | "pedro" | "enemy";

export const VOICE_SRCS: Record<VoiceId, string> = {
  intro_grande_lider: assetUrl("/audio/announcer/intro_grande_lider.mp3?v=19"),
  intro_tijolo: assetUrl("/audio/announcer/intro_tijolo.mp3?v=19"),
  round_um: assetUrl("/audio/announcer/round_um.mp3?v=19"),
  intro_f50: assetUrl("/audio/announcer/intro_f50.mp3?v=19"),
  intro_capitao_burnout: assetUrl("/audio/announcer/intro_capitao_burnout.mp3?v=19"),
  wo_sectario: assetUrl("/audio/grande_lider/wo_sectario.mp3?v=19"),
  taunt_camisa: assetUrl("/audio/grande_lider/taunt_camisa.mp3?v=19"),
  super_pedro: assetUrl("/audio/pedro/super.mp3?v=19"),
  ko_pedro: assetUrl("/audio/announcer/ko_pedro.mp3?v=19"),
  ko_derrota: assetUrl("/audio/announcer/ko_derrota.mp3?v=19"),
  pedro_calma: assetUrl("/audio/pedro/rants/calma.mp3?v=19"),
  pedro_vtnc: assetUrl("/audio/pedro/rants/vtnc.mp3?v=19"),
  pedro_seu_cretino: assetUrl("/audio/pedro/rants/seu_cretino.mp3?v=19"),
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
  pedro_dourado_ahhhh: assetUrl("/audio/pedro_evil/ahhhh.mp3?v=1"),
  pedro_dourado_casa_grande: assetUrl("/audio/pedro_evil/casa_grande.mp3?v=1"),
  pedro_dourado_clareza: assetUrl("/audio/pedro_evil/clareza.mp3?v=1"),
  pedro_dourado_racional: assetUrl("/audio/pedro_evil/racional.mp3?v=1"),
  pedro_suruba: assetUrl("/audio/pedro_evil/suruba.mp3?v=1"),
  pedro_evil_bolinha_gostosa: assetUrl("/audio/pedro_evil/bolinha_gostosa.mp3?v=1"),
  pedro_evil_broca_atomica: assetUrl("/audio/pedro_evil/broca_atomica.mp3?v=1"),
  pedro_evil_calma_cacete: assetUrl("/audio/pedro_evil/calma_cacete.mp3?v=1"),
  pedro_evil_campones_digital: assetUrl("/audio/pedro_evil/campones_digital.mp3?v=1"),
  pedro_evil_casa_grande_escritorio: assetUrl("/audio/pedro_evil/casa_grande_escritorio.mp3?v=1"),
  pedro_evil_cinco_minutos: assetUrl("/audio/pedro_evil/cinco_minutos.mp3?v=1"),
  pedro_evil_como_todo_mundo: assetUrl("/audio/pedro_evil/como_todo_mundo.mp3?v=1"),
  pedro_evil_faz_vai_mete: assetUrl("/audio/pedro_evil/faz_vai_mete.mp3?v=1"),
  pedro_evil_filosofia_bobagem: assetUrl("/audio/pedro_evil/filosofia_bobagem.mp3?v=1"),
  pedro_evil_financiando_mae: assetUrl("/audio/pedro_evil/financiando_mae.mp3?v=1"),
  pedro_evil_gauchos_planeta: assetUrl("/audio/pedro_evil/gauchos_planeta.mp3?v=1"),
  pedro_evil_impulsos_geneticos: assetUrl("/audio/pedro_evil/impulsos_geneticos.mp3?v=1"),
  pedro_evil_larga_celular: assetUrl("/audio/pedro_evil/larga_celular.mp3?v=1"),
  pedro_evil_macho_cobra: assetUrl("/audio/pedro_evil/macho_cobra.mp3?v=1"),
  pedro_evil_mae_bruno: assetUrl("/audio/pedro_evil/mae_bruno.mp3?v=1"),
  pedro_evil_meu_pai: assetUrl("/audio/pedro_evil/meu_pai.mp3?v=1"),
  pedro_evil_movimento_peru: assetUrl("/audio/pedro_evil/movimento_peru.mp3?v=1"),
  pedro_evil_rabo_peludo: assetUrl("/audio/pedro_evil/rabo_peludo.mp3?v=1"),
  pedro_evil_risada: assetUrl("/audio/pedro_evil/risada_coringa.mp3?v=1"),
  pedro_evil_voce_e_gay: assetUrl("/audio/pedro_evil/voce_e_gay.mp3?v=1"),
};

const VOICE_CHANNEL: Record<VoiceId, VoiceChannel> = {
  intro_grande_lider: "announcer",
  intro_tijolo: "announcer",
  round_um: "announcer",
  intro_f50: "announcer",
  intro_capitao_burnout: "announcer",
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
  pedro_dourado_casa_grande: "pedro",
  pedro_dourado_clareza: "pedro",
  pedro_dourado_racional: "pedro",
  pedro_suruba: "pedro",
  pedro_evil_bolinha_gostosa: "pedro",
  pedro_evil_broca_atomica: "pedro",
  pedro_evil_calma_cacete: "pedro",
  pedro_evil_campones_digital: "pedro",
  pedro_evil_casa_grande_escritorio: "pedro",
  pedro_evil_cinco_minutos: "pedro",
  pedro_evil_como_todo_mundo: "pedro",
  pedro_evil_faz_vai_mete: "pedro",
  pedro_evil_filosofia_bobagem: "pedro",
  pedro_evil_financiando_mae: "pedro",
  pedro_evil_gauchos_planeta: "pedro",
  pedro_evil_impulsos_geneticos: "pedro",
  pedro_evil_larga_celular: "pedro",
  pedro_evil_macho_cobra: "pedro",
  pedro_evil_mae_bruno: "pedro",
  pedro_evil_meu_pai: "pedro",
  pedro_evil_movimento_peru: "pedro",
  pedro_evil_rabo_peludo: "pedro",
  pedro_evil_risada: "pedro",
  pedro_evil_voce_e_gay: "pedro",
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

import type { VoiceId } from "../../game/types";

type WebkitAudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
  webkitOfflineAudioContext?: typeof OfflineAudioContext;
};

export const VOICE_SRCS: Record<VoiceId, string> = {
  intro_grande_lider: "/audio/announcer/intro_grande_lider.mp3?v=19",
  intro_tijolo: "/audio/announcer/intro_tijolo.mp3?v=19",
  round_um: "/audio/announcer/round_um.mp3?v=19",
  intro_f50: "/audio/announcer/intro_f50.mp3?v=19",
  intro_capitao_burnout: "/audio/announcer/intro_capitao_burnout.mp3?v=19",
  wo_sectario: "/audio/grande_lider/wo_sectario.mp3?v=19",
  taunt_camisa: "/audio/grande_lider/taunt_camisa.mp3?v=19",
  super_pedro: "/audio/pedro/super.mp3?v=19",
  ko_pedro: "/audio/announcer/ko_pedro.mp3?v=19",
  ko_derrota: "/audio/announcer/ko_derrota.mp3?v=19",
  pedro_calma: "/audio/pedro/rants/calma.mp3?v=19",
  pedro_vtnc: "/audio/pedro/rants/vtnc.mp3?v=19",
  pedro_seu_cretino: "/audio/pedro/rants/seu_cretino.mp3?v=19",
  pedro_anime: "/audio/pedro/rants/anime.mp3?v=19",
  pedro_dce: "/audio/pedro/rants/dce.mp3?v=19",
  pedro_livro: "/audio/pedro/rants/livro.mp3?v=19",
  pedro_merda: "/audio/pedro/rants/merda.mp3?v=19",
  pedro_taunt: "/audio/pedro/taunt.mp3?v=19",
  pedro_banido: "/audio/pedro/banido.mp3?v=19",
};

const ANNOUNCER_VOICES = new Set<VoiceId>([
  "round_um",
  "ko_pedro",
  "ko_derrota",
  "intro_tijolo",
  "intro_f50",
  "intro_capitao_burnout",
  "intro_grande_lider",
]);

export interface VoicePlayer {
  play(key: VoiceId): void;
  stop(): void;
}

export function createVoicePlayer(isMuted: () => boolean): VoicePlayer {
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
      delayNode.delayTime.value = 0.19;

      const fbGain = vctx.createGain();
      fbGain.gain.value = 0.44;

      const lowpass = vctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 2600;

      const wetGain = vctx.createGain();
      wetGain.gain.value = 0.48;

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

  function playFallback(key: VoiceId): void {
    if (typeof Audio === "undefined") return;
    const audio = new Audio(VOICE_SRCS[key]);
    audio.volume = 0.95;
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
      stop();
      const ctx = ensureEchoBus();
      const buf = buffers[key];
      if (!ctx || !buf || !dryGain || !delayNode) {
        playFallback(key);
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const vol = ctx.createGain();
      vol.gain.value = 0.95;
      src.connect(vol);
      vol.connect(dryGain);
      if (ANNOUNCER_VOICES.has(key)) {
        vol.connect(delayNode);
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

import type { OpponentId } from "../../game/types";
import { assetUrl } from "../asset-url";

export type MusicTrack =
  | "classic"
  | "nile"
  | "nkvd_teen"
  | "velho_fascista_morto"
  | "calma_rock"
  | "farol_brazino"
  | "eu_avisei";

const MUSIC_TRACKS: Record<MusicTrack, string> = {
  classic: assetUrl("/audio/music/trilha_ateu_robo.mp3?v=1"),
  nile: assetUrl("/audio/music/trilha_nilo.mp3?v=1"),
  nkvd_teen: assetUrl("/audio/music/trilha_nkvd_teen.mp3?v=1"),
  velho_fascista_morto: assetUrl("/audio/music/trilha_velho_fascista_morto.mp3?v=1"),
  calma_rock: assetUrl("/audio/music/trilha_calma_rock.mp3?v=1"),
  farol_brazino: assetUrl("/audio/music/trilha_farol_brazino.mp3?v=1"),
  eu_avisei: assetUrl("/audio/music/trilha_eu_avisei.mp3?v=1"),
};

const OPPONENT_MUSIC_TRACKS: Partial<Record<OpponentId, MusicTrack>> = {
  velho_fascista: "velho_fascista_morto",
  nando_duo: "calma_rock",
  pavanaton: "nile",
  tijolo: "nkvd_teen",
  chimarrao: "nkvd_teen",
  f50: "nkvd_teen",
  krupskaia: "nkvd_teen",
  stalin_kawaii: "nkvd_teen",
  capitao_burnout: "eu_avisei",
  crepe: "eu_avisei",
  gaiofato: "eu_avisei",
  pescador_mmt: "eu_avisei",
  grande_lider: "farol_brazino",
  stalin_vargas: "eu_avisei",
};

export function musicTrackForOpponent(opponentId: OpponentId | undefined): MusicTrack {
  return (opponentId && OPPONENT_MUSIC_TRACKS[opponentId]) ?? "classic";
}
const MAX_MUSIC_GAIN = 0.5;
const UNLOCK_EVENTS = ["pointerdown", "keydown", "touchstart"] as const;

export interface MusicPlayer {
  readonly enabled: boolean;
  readonly playing: boolean;
  readonly unlocked: boolean;
  readonly looping: boolean;
  readonly volume: number;
  setTrack(track: MusicTrack): void;
  setVolume(volume: number): void;
  toggle(): boolean;
  sync(): void;
}

export function createMusicPlayer(
  isMuted: () => boolean,
  getMasterVolume: () => number,
  initialVolume: number,
  onVolumeChange: (volume: number) => void,
  onStateChange?: () => void,
): MusicPlayer {
  const el = typeof Audio !== "undefined" ? new Audio(MUSIC_TRACKS.classic) : null;
  let currentTrack: MusicTrack = "classic";
  let unlocked = false;
  let volume = Math.max(0, Math.min(1, initialVolume));
  let lastNonZeroVolume = volume > 0 ? volume : 0.5;

  if (el) {
    el.loop = true;
    el.preload = "auto";
    el.volume = Math.min(1, volume * getMasterVolume() * MAX_MUSIC_GAIN);
  }

  function effectiveVolume(): number {
    if (isMuted()) return 0;
    return Math.max(0, Math.min(1, volume * getMasterVolume() * MAX_MUSIC_GAIN));
  }

  function shouldPlay(): boolean {
    return Boolean(el && unlocked && effectiveVolume() > 0 && !document.hidden);
  }

  function sync(): void {
    if (!el) return;
    const gain = effectiveVolume();
    el.volume = gain;
    if (shouldPlay()) {
      if (el.paused) {
        el.play()
          .then(() => onStateChange?.())
          .catch(() => undefined);
      }
    } else if (!el.paused) {
      el.pause();
    }
    onStateChange?.();
  }

  function unlock(): void {
    if (unlocked) return;
    unlocked = true;
    for (const eventName of UNLOCK_EVENTS) {
      window.removeEventListener(eventName, unlock, true);
    }
    sync();
  }

  for (const eventName of UNLOCK_EVENTS) {
    window.addEventListener(eventName, unlock, true);
  }
  document.addEventListener("visibilitychange", sync);

  function setTrack(track: MusicTrack): void {
    if (!el || currentTrack === track) return;
    currentTrack = track;
    el.pause();
    el.src = MUSIC_TRACKS[track];
    el.currentTime = 0;
    sync();
  }

  function setVolume(next: number): void {
    volume = Math.max(0, Math.min(1, next));
    if (volume > 0) lastNonZeroVolume = volume;
    onVolumeChange(volume);
    sync();
  }

  return {
    sync,
    setTrack,
    setVolume,
    toggle() {
      if (!unlocked) {
        unlock();
        if (volume <= 0) {
          setVolume(lastNonZeroVolume);
        }
        return true;
      }
      if (volume > 0) {
        setVolume(0);
        return false;
      }
      setVolume(lastNonZeroVolume);
      return true;
    },
    get enabled() {
      return volume > 0;
    },
    get volume() {
      return volume;
    },
    get unlocked() {
      return unlocked;
    },
    get playing() {
      return Boolean(el && !el.paused);
    },
    get looping() {
      return Boolean(el && el.loop);
    },
  };
}

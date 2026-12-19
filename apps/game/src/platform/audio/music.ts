import { assetUrl } from "../asset-url";
import { readStorage, writeStorage } from "../storage";

const MUSIC_SRC = assetUrl("/audio/music/pixelated_pursuit.mp3?v=1");
const MUSIC_STORAGE_KEY = "aif.music";
const MUSIC_VOLUME = 0.35;
const UNLOCK_EVENTS = ["pointerdown", "keydown", "touchstart"] as const;

export interface MusicPlayer {
  readonly enabled: boolean;
  readonly playing: boolean;
  readonly looping: boolean;
  sync(): void;
  toggle(): boolean;
}

export function createMusicPlayer(isMuted: () => boolean): MusicPlayer {
  const el = typeof Audio !== "undefined" ? new Audio(MUSIC_SRC) : null;
  let unlocked = false;
  let enabled = readStorage(MUSIC_STORAGE_KEY) !== "off";

  if (el) {
    el.loop = true;
    el.preload = "auto";
    el.volume = MUSIC_VOLUME;
  }

  function shouldPlay(): boolean {
    return Boolean(el && unlocked && enabled && !isMuted() && !document.hidden);
  }

  function sync(): void {
    if (!el) return;
    if (shouldPlay()) {
      if (el.paused) {
        el.play().catch(() => undefined);
      }
    } else if (!el.paused) {
      el.pause();
    }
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

  return {
    sync,
    toggle() {
      enabled = !enabled;
      writeStorage(MUSIC_STORAGE_KEY, enabled ? "on" : "off");
      sync();
      return enabled;
    },
    get enabled() {
      return enabled;
    },
    get playing() {
      return Boolean(el && !el.paused);
    },
    get looping() {
      return Boolean(el && el.loop);
    },
  };
}

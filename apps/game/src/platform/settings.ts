import type { InputDeviceMode } from "../game/types";
import { readStorage, writeStorage } from "./storage";

export type ControlPreference = "auto" | InputDeviceMode;

export interface AudioSettings {
  masterVolume: number;
  sfxVolume: number;
  announcerVolume: number;
  pedroVolume: number;
  pedroEffects: boolean;
  enemiesVolume: number;
  enemiesEffects: boolean;
  musicVolume: number;
}

export interface PersistedSettings {
  audio: AudioSettings;
  controlPreference: ControlPreference;
  keycastEnabled: boolean;
}

const SETTINGS_KEY = "aif.settings";
const LEGACY_MUSIC_KEY = "aif.music";

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  masterVolume: 1,
  sfxVolume: 1,
  announcerVolume: 0.8,
  pedroVolume: 0.7,
  pedroEffects: false,
  enemiesVolume: 1,
  enemiesEffects: false,
  musicVolume: 0.5,
};

function clampUnit(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

function readBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function readControlPref(value: unknown): ControlPreference {
  if (value === "auto" || value === "desktop" || value === "mobile" || value === "gamepad") {
    return value;
  }
  return "auto";
}

export function loadPersistedSettings(): PersistedSettings {
  const legacyMusicOff = readStorage(LEGACY_MUSIC_KEY) === "off";
  const raw = readStorage(SETTINGS_KEY);
  if (!raw) {
    return {
      audio: {
        ...DEFAULT_AUDIO_SETTINGS,
        musicVolume: legacyMusicOff ? 0 : DEFAULT_AUDIO_SETTINGS.musicVolume,
      },
      controlPreference: "auto",
      keycastEnabled: false,
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<{
      audio: Partial<AudioSettings>;
      controlPreference: unknown;
      keycastEnabled: unknown;
    }>;
    const a = parsed.audio ?? {};
    return {
      audio: {
        masterVolume: clampUnit(a.masterVolume, DEFAULT_AUDIO_SETTINGS.masterVolume),
        sfxVolume: clampUnit(a.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
        announcerVolume: clampUnit(a.announcerVolume, DEFAULT_AUDIO_SETTINGS.announcerVolume),
        pedroVolume: clampUnit(a.pedroVolume, DEFAULT_AUDIO_SETTINGS.pedroVolume),
        pedroEffects: readBool(a.pedroEffects, DEFAULT_AUDIO_SETTINGS.pedroEffects),
        enemiesVolume: clampUnit(a.enemiesVolume, DEFAULT_AUDIO_SETTINGS.enemiesVolume),
        enemiesEffects: readBool(a.enemiesEffects, DEFAULT_AUDIO_SETTINGS.enemiesEffects),
        musicVolume: clampUnit(
          a.musicVolume,
          legacyMusicOff ? 0 : DEFAULT_AUDIO_SETTINGS.musicVolume,
        ),
      },
      controlPreference: readControlPref(parsed.controlPreference),
      keycastEnabled: readBool(parsed.keycastEnabled, false),
    };
  } catch {
    return {
      audio: { ...DEFAULT_AUDIO_SETTINGS },
      controlPreference: "auto",
      keycastEnabled: false,
    };
  }
}

export function savePersistedSettings(settings: Readonly<PersistedSettings>): void {
  writeStorage(SETTINGS_KEY, JSON.stringify(settings));
  writeStorage(LEGACY_MUSIC_KEY, settings.audio.musicVolume > 0 ? "on" : "off");
}

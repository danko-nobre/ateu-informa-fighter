import type { SfxId, VoiceId } from "../../game/types";
import type { AudioSettings } from "../settings";
import { createMusicPlayer, type MusicPlayer } from "./music";
import { createSfxPlayer, type SfxPlayer } from "./sfx";
import { createVoicePlayer, type VoicePlayer, VOICE_SRCS } from "./voice";

export interface AudioSystem {
  readonly sfx: SfxPlayer;
  readonly voice: VoicePlayer;
  readonly music: MusicPlayer;
  readonly voiceSources: Record<VoiceId, string>;
  getSettings(): Readonly<AudioSettings>;
  updateSettings(patch: Partial<AudioSettings>): AudioSettings;
  toggleMute(): boolean;
  toggleMusic(): boolean;
  playSfx(id: SfxId): void;
  playVoice(id: VoiceId): void;
  stopVoice(): void;
}

export function createAudioSystem(
  initialSettings: Readonly<AudioSettings>,
  onPersist: (settings: Readonly<AudioSettings>) => void,
  onMusicStateChange?: () => void,
): AudioSystem {
  const settings: AudioSettings = { ...initialSettings };

  const sfx = createSfxPlayer(() => settings.masterVolume * settings.sfxVolume);
  const voice = createVoicePlayer(
    () => sfx.muted,
    () => settings,
  );
  const music = createMusicPlayer(
    () => sfx.muted,
    () => settings.masterVolume,
    settings.musicVolume,
    (nextVolume) => {
      settings.musicVolume = nextVolume;
      onPersist(settings);
    },
    onMusicStateChange,
  );

  function updateSettings(patch: Partial<AudioSettings>): AudioSettings {
    Object.assign(settings, patch);
    if (patch.musicVolume !== undefined) {
      music.setVolume(patch.musicVolume);
    } else {
      music.sync();
      onPersist(settings);
    }
    return { ...settings };
  }

  return {
    sfx,
    voice,
    music,
    voiceSources: VOICE_SRCS,
    getSettings: () => ({ ...settings }),
    updateSettings,
    toggleMute() {
      const mutedNow = sfx.toggleMute();
      if (mutedNow) voice.stop();
      music.sync();
      return mutedNow;
    },
    toggleMusic() {
      return music.toggle();
    },
    playSfx(id: SfxId) {
      sfx.play(id);
    },
    playVoice(id: VoiceId) {
      voice.play(id);
    },
    stopVoice() {
      voice.stop();
    },
  };
}

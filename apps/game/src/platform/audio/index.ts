import type { SfxId, VoiceId } from "../../game/types";
import { createMusicPlayer, type MusicPlayer } from "./music";
import { createSfxPlayer, type SfxPlayer } from "./sfx";
import { createVoicePlayer, type VoicePlayer, VOICE_SRCS } from "./voice";

export interface AudioSystem {
  readonly sfx: SfxPlayer;
  readonly voice: VoicePlayer;
  readonly music: MusicPlayer;
  readonly voiceSources: Record<VoiceId, string>;
  toggleMute(): boolean;
  toggleMusic(): boolean;
  playSfx(id: SfxId): void;
  playVoice(id: VoiceId): void;
  stopVoice(): void;
}

export function createAudioSystem(): AudioSystem {
  const sfx = createSfxPlayer();
  const voice = createVoicePlayer(() => sfx.muted);
  const music = createMusicPlayer(() => sfx.muted);

  return {
    sfx,
    voice,
    music,
    voiceSources: VOICE_SRCS,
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

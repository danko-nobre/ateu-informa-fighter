export type ScaleMode = "auto" | "minor" | "major" | "phrygian" | "chromatic";

export type BassWaveMode = "fm" | "triangle4bit" | "saw" | "square";

export type SynthStyle = "fm16" | "pulse8";

export type DutyCycle = 0.125 | 0.25 | 0.5;

export type ChiptunePresetId = "arcade16" | "nes" | "gameboy" | "boss";

export interface DetectedKey {
  readonly root: number;
  readonly rootName: string;
  readonly mode: Exclude<ScaleMode, "auto">;
  readonly label: string;
}

export interface ChiptuneStep {
  readonly index: number;
  readonly timeSec: number;
  readonly leadMidi: number | null;
  readonly leadVel: number;
  readonly arpNotes: readonly number[];
  readonly arpVel: number;
  readonly bassMidi: number | null;
  readonly bassVel: number;
  readonly kick: number;
  readonly snare: number;
  readonly hat: number;
}

export interface PolyFrameData {
  readonly hopSec: number;
  readonly midiLo: number;
  readonly midiCount: number;
  readonly frameCount: number;
  readonly ampsL: Uint8Array;
  readonly ampsR: Uint8Array;
  readonly kick: Uint8Array;
  readonly snare: Uint8Array;
  readonly hat: Uint8Array;
}

export interface ChiptuneTrack {
  readonly title: string;
  readonly durationSec: number;
  readonly bpm: number;
  readonly stepDurationSec: number;
  readonly key: DetectedKey;
  readonly steps: readonly ChiptuneStep[];
  readonly poly: PolyFrameData;
  readonly spectralBands: readonly number[];
}

export interface ChannelVolumes {
  readonly lead: number;
  readonly arp: number;
  readonly bass: number;
  readonly drums: number;
}

export interface ChannelMutes {
  readonly lead: boolean;
  readonly arp: boolean;
  readonly bass: boolean;
  readonly drums: boolean;
}

export interface ChiptuneParams {
  readonly presetId: ChiptunePresetId;
  readonly synthStyle: SynthStyle;
  readonly dutyCycle: DutyCycle;
  readonly bassWave: BassWaveMode;
  readonly scaleMode: ScaleMode;
  readonly maxVoices: number;
  readonly tempoScale: number;
  readonly bitDepth: number;
  readonly originalBlend: number;
  readonly presenceBoostDb: number;
  readonly loopStartSec: number;
  readonly loopEndSec: number;
  readonly volumes: ChannelVolumes;
  readonly mutes: ChannelMutes;
}

export interface ChiptunePreset {
  readonly id: ChiptunePresetId;
  readonly name: string;
  readonly chipLabel: string;
  readonly description: string;
  readonly defaults: Omit<ChiptuneParams, "presetId" | "loopStartSec" | "loopEndSec">;
}

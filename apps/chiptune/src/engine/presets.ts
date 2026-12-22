import type { ChiptuneParams, ChiptunePreset, ChiptunePresetId } from "./types";

export const CHIPTUNE_PRESETS: readonly ChiptunePreset[] = [
  {
    id: "arcade16",
    name: "Arcade 16-Bit",
    chipLabel: "YM2612 • POLIFÔNICO",
    description:
      "Conversão fiel estilo Mega Drive / Streets of Rage: 6 vozes polifônicas FM + pulso que seguem os riffs, melodia vocal, acordes e batida exatos da música original.",
    defaults: {
      synthStyle: "fm16",
      dutyCycle: 0.25,
      bassWave: "fm",
      scaleMode: "auto",
      maxVoices: 6,
      tempoScale: 1,
      bitDepth: 8,
      originalBlend: 0,
      presenceBoostDb: 3,
      volumes: { lead: 0.92, arp: 0.78, bass: 0.88, drums: 0.85 },
      mutes: { lead: false, arp: false, bass: false, drums: false },
    },
  },
  {
    id: "nes",
    name: "NES 8-Bit",
    chipLabel: "RICOH 2A03",
    description:
      "Chiptune clássico 8-bit: 4 vozes enxutas em onda de pulso 25%, baixo triângulo 4-bit escalonado e bateria de ruído LFSR nos transientes reais.",
    defaults: {
      synthStyle: "pulse8",
      dutyCycle: 0.25,
      bassWave: "triangle4bit",
      scaleMode: "auto",
      maxVoices: 4,
      tempoScale: 1,
      bitDepth: 6,
      originalBlend: 0,
      presenceBoostDb: 3,
      volumes: { lead: 0.9, arp: 0.72, bass: 0.9, drums: 0.8 },
      mutes: { lead: false, arp: false, bass: false, drums: false },
    },
  },
  {
    id: "gameboy",
    name: "Game Boy",
    chipLabel: "DMG-01",
    description:
      "Portátil 8-bit com 3 vozes em onda quadrada 50%, baixo quadrado seco e percussão crocante.",
    defaults: {
      synthStyle: "pulse8",
      dutyCycle: 0.5,
      bassWave: "square",
      scaleMode: "auto",
      maxVoices: 3,
      tempoScale: 1,
      bitDepth: 5,
      originalBlend: 0,
      presenceBoostDb: 2,
      volumes: { lead: 0.88, arp: 0.68, bass: 0.84, drums: 0.78 },
      mutes: { lead: false, arp: false, bass: false, drums: false },
    },
  },
  {
    id: "boss",
    name: "Boss Rush",
    chipLabel: "TURBO ARCADE 16-BIT",
    description:
      "Acelera +8% o andamento com pulso cortante 12.5%, 6 vozes FM cheias e presença agressiva para fases de chefão.",
    defaults: {
      synthStyle: "fm16",
      dutyCycle: 0.125,
      bassWave: "fm",
      scaleMode: "auto",
      maxVoices: 6,
      tempoScale: 1.08,
      bitDepth: 7,
      originalBlend: 0,
      presenceBoostDb: 5,
      volumes: { lead: 0.96, arp: 0.82, bass: 0.92, drums: 0.9 },
      mutes: { lead: false, arp: false, bass: false, drums: false },
    },
  },
];

function getPresetById(id: ChiptunePresetId): ChiptunePreset {
  const found = CHIPTUNE_PRESETS.find((p) => p.id === id) ?? CHIPTUNE_PRESETS[0];
  if (!found) {
    throw new RangeError(`Preset not found: ${id}`);
  }
  return found;
}

export function createParamsFromPreset(
  presetId: ChiptunePresetId,
  durationSec: number,
): ChiptuneParams {
  const preset = getPresetById(presetId);
  return {
    presetId: preset.id,
    ...preset.defaults,
    volumes: { ...preset.defaults.volumes },
    mutes: { ...preset.defaults.mutes },
    loopStartSec: 0,
    loopEndSec: Math.round(Math.max(1, durationSec) * 10) / 10,
  };
}

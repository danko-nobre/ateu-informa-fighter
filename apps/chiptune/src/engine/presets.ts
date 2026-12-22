import type { ChiptuneParams, ChiptunePreset, ChiptunePresetId } from "./types";

export const CHIPTUNE_PRESETS: readonly ChiptunePreset[] = [
  {
    id: "arcade16",
    name: "Arcade 16-Bit",
    chipLabel: "YM2612 • VALE DO NILO",
    description:
      "Arranjo estilo Mega Drive / Streets of Rage: lead FM + pulso ligado com vibrato, acordes synth rítmicos, baixo FM slap e bateria arcade com delay estéreo.",
    defaults: {
      synthStyle: "fm16",
      dutyCycle: 0.25,
      bassWave: "fm",
      scaleMode: "auto",
      arpRateHz: 24,
      tempoScale: 1,
      bitDepth: 8,
      originalBlend: 0,
      presenceBoostDb: 4,
      volumes: { lead: 0.9, arp: 0.72, bass: 0.84, drums: 0.82 },
      mutes: { lead: false, arp: false, bass: false, drums: false },
    },
  },
  {
    id: "nes",
    name: "NES 8-Bit",
    chipLabel: "RICOH 2A03",
    description:
      "Chiptune clássico fiel: melodia ligada em pulso 25%, arpejo limpo travado nos acordes, baixo triângulo 4-bit escalonado e percussão de ruído LFSR.",
    defaults: {
      synthStyle: "pulse8",
      dutyCycle: 0.25,
      bassWave: "triangle4bit",
      scaleMode: "auto",
      arpRateHz: 28,
      tempoScale: 1,
      bitDepth: 6,
      originalBlend: 0,
      presenceBoostDb: 3,
      volumes: { lead: 0.88, arp: 0.56, bass: 0.86, drums: 0.76 },
      mutes: { lead: false, arp: false, bass: false, drums: false },
    },
  },
  {
    id: "gameboy",
    name: "Game Boy",
    chipLabel: "DMG-01",
    description:
      "Onda quadrada 50% encorpada, arpejos curtos nos acordes, baixo quadrado seco e bateria crocante de portátil.",
    defaults: {
      synthStyle: "pulse8",
      dutyCycle: 0.5,
      bassWave: "square",
      scaleMode: "auto",
      arpRateHz: 20,
      tempoScale: 1,
      bitDepth: 5,
      originalBlend: 0,
      presenceBoostDb: 2,
      volumes: { lead: 0.84, arp: 0.52, bass: 0.78, drums: 0.76 },
      mutes: { lead: false, arp: false, bass: false, drums: false },
    },
  },
  {
    id: "boss",
    name: "Boss Rush",
    chipLabel: "TURBO ARCADE 16-BIT",
    description:
      "Acelera +8% o andamento com lead FM cortante (pulso 12.5%), acordes pulsantes e baixo FM agressivo — ideal para temas de chefão.",
    defaults: {
      synthStyle: "fm16",
      dutyCycle: 0.125,
      bassWave: "fm",
      scaleMode: "phrygian",
      arpRateHz: 32,
      tempoScale: 1.08,
      bitDepth: 7,
      originalBlend: 0,
      presenceBoostDb: 5,
      volumes: { lead: 0.94, arp: 0.78, bass: 0.88, drums: 0.88 },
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

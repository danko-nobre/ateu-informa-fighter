import type { ChiptuneParams, ChiptunePreset, ChiptunePresetId } from "./types";

export const CHIPTUNE_PRESETS: readonly ChiptunePreset[] = [
  {
    id: "arcade16",
    name: "Arcade 16-Bit",
    chipLabel: "YM2612 • VALE DO NILO",
    description:
      "Calibrado na assinatura espectral da trilha-nilo.mp3: pulso 25% brilhante, presença 1.2–3.5 kHz reforçada, baixo serra firme e bateria punchy.",
    defaults: {
      dutyCycle: 0.25,
      bassWave: "saw",
      scaleMode: "auto",
      arpRateHz: 24,
      tempoScale: 1,
      bitDepth: 8,
      originalBlend: 0.14,
      presenceBoostDb: 5,
      volumes: { lead: 0.85, arp: 0.45, bass: 0.78, drums: 0.72 },
      mutes: { lead: false, arp: false, bass: false, drums: false },
    },
  },
  {
    id: "nes",
    name: "NES 8-Bit",
    chipLabel: "RICOH 2A03",
    description:
      "Chiptune clássico puro: melodia em pulso 25%, arpejo rápido 30 Hz em pulso fino, baixo triângulo 4-bit escalonado e percussão de ruído LFSR.",
    defaults: {
      dutyCycle: 0.25,
      bassWave: "triangle4bit",
      scaleMode: "auto",
      arpRateHz: 30,
      tempoScale: 1,
      bitDepth: 6,
      originalBlend: 0,
      presenceBoostDb: 3,
      volumes: { lead: 0.88, arp: 0.52, bass: 0.85, drums: 0.68 },
      mutes: { lead: false, arp: false, bass: false, drums: false },
    },
  },
  {
    id: "gameboy",
    name: "Game Boy",
    chipLabel: "DMG-01",
    description:
      "Onda quadrada 50% encorpada, baixo quadrado seco, arpejos curtos e textura lo-fi crocante de portátil.",
    defaults: {
      dutyCycle: 0.5,
      bassWave: "square",
      scaleMode: "auto",
      arpRateHz: 20,
      tempoScale: 1,
      bitDepth: 5,
      originalBlend: 0.08,
      presenceBoostDb: 2,
      volumes: { lead: 0.82, arp: 0.48, bass: 0.74, drums: 0.74 },
      mutes: { lead: false, arp: false, bass: false, drums: false },
    },
  },
  {
    id: "boss",
    name: "Boss Rush",
    chipLabel: "TURBO ARCADE",
    description:
      "Acelera +8% o andamento, arpejo frenético 36 Hz e presença agressiva — ideal para temas de chefões do canal.",
    defaults: {
      dutyCycle: 0.125,
      bassWave: "saw",
      scaleMode: "phrygian",
      arpRateHz: 36,
      tempoScale: 1.08,
      bitDepth: 7,
      originalBlend: 0.1,
      presenceBoostDb: 6,
      volumes: { lead: 0.9, arp: 0.58, bass: 0.82, drums: 0.84 },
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

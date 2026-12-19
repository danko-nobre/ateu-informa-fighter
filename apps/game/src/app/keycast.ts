export type KeycastDevice = "key" | "pad";

export interface KeycastChip {
  readonly device: KeycastDevice;
  readonly id: string;
  readonly label: string;
  readonly serial: number;
  readonly count: number;
  readonly held: boolean;
  readonly fade: number;
}

export interface KeycastLog {
  press(device: KeycastDevice, id: string, label: string, nowSec: number): void;
  release(device: KeycastDevice, id: string, nowSec: number): void;
  releaseAll(nowSec: number): void;
  snapshot(nowSec: number): readonly KeycastChip[];
}

interface KeycastEntry {
  readonly device: KeycastDevice;
  readonly id: string;
  readonly label: string;
  readonly serial: number;
  count: number;
  held: boolean;
  releasedAt: number;
}

const LINGER_SEC = 1.1;
const FADE_SEC = 0.35;
const COMBO_WINDOW_SEC = 0.45;
const MAX_CHIPS = 8;

const KEY_LABELS: Readonly<Record<string, string>> = {
  " ": "Espaço",
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
  escape: "Esc",
  enter: "Enter",
  shift: "Shift",
  control: "Ctrl",
  alt: "Alt",
};

export function formatKeyLabel(key: string): string {
  const lower = key.toLowerCase();
  const mapped = KEY_LABELS[lower];
  if (mapped) return mapped;
  return key.length === 1 ? key.toUpperCase() : key;
}

export function createKeycastLog(): KeycastLog {
  let entries: KeycastEntry[] = [];
  let serial = 0;

  function findLatest(device: KeycastDevice, id: string): KeycastEntry | undefined {
    for (let i = entries.length - 1; i >= 0; i--) {
      const entry = entries[i];
      if (entry && entry.device === device && entry.id === id) return entry;
    }
    return undefined;
  }

  return {
    press(device, id, label, nowSec) {
      const existing = findLatest(device, id);
      if (existing?.held) return;
      const tail = entries[entries.length - 1];
      if (existing && existing === tail && nowSec - existing.releasedAt < COMBO_WINDOW_SEC) {
        existing.count += 1;
        existing.held = true;
        return;
      }
      serial += 1;
      entries.push({ device, id, label, serial, count: 1, held: true, releasedAt: nowSec });
      if (entries.length > MAX_CHIPS) {
        entries = entries.slice(-MAX_CHIPS);
      }
    },
    release(device, id, nowSec) {
      const existing = findLatest(device, id);
      if (existing?.held) {
        existing.held = false;
        existing.releasedAt = nowSec;
      }
    },
    releaseAll(nowSec) {
      for (const entry of entries) {
        if (entry.held) {
          entry.held = false;
          entry.releasedAt = nowSec;
        }
      }
    },
    snapshot(nowSec) {
      entries = entries.filter((e) => e.held || nowSec - e.releasedAt < LINGER_SEC + FADE_SEC);
      return entries.map((e) => ({
        device: e.device,
        id: e.id,
        label: e.label,
        serial: e.serial,
        count: e.count,
        held: e.held,
        fade: e.held
          ? 1
          : Math.min(1, Math.max(0, 1 - (nowSec - e.releasedAt - LINGER_SEC) / FADE_SEC)),
      }));
    },
  };
}

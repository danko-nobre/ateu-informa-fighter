import type { SheetKey } from "../game/types";

export interface CampaignMapTerritory {
  readonly id: string;
  readonly label: string;
  readonly labelX: number;
  readonly labelY: number;
  readonly path: string;
  readonly fill: string;
  readonly stroke: string;
  readonly imageUrl?: string;
  readonly active: boolean;
}

export interface CampaignMapNode {
  readonly id: string;
  readonly code: string;
  readonly shortName: string;
  readonly fullName: string;
  readonly spriteKey?: SheetKey;
  readonly locked?: boolean;
  readonly x: number;
  readonly y: number;
  readonly isBoss?: boolean;
  readonly metaLine: string;
  readonly briefing: string;
}

export interface CampaignMapAction {
  readonly id?: string;
  readonly label: string;
  readonly compactLabel?: string;
  readonly variant: "primary" | "secondary" | "ghost";
  readonly onTrigger: () => void;
}

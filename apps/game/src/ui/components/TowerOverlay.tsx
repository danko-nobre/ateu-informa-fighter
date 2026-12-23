import { createMemo } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { ARCHETYPE_LABELS, SIZE_CLASS_SPECS } from "../../game/frame-data";
import {
  ARCADE_CHAPTERS,
  getChapterForOpponent,
  getOpponentByIndex,
  getOpponentIndexById,
  OPPONENTS,
} from "../../game/roster";
import { MAP_NODES, MAP_TERRITORIES } from "../arcade-map-data";
import type {
  CampaignMapAction,
  CampaignMapNode,
  CampaignMapTerritory,
} from "../campaign-map-types";
import { CampaignMapOverlay } from "./CampaignMapOverlay";

interface TowerOverlayProps {
  controller: GameController;
}

export function TowerOverlay(props: TowerOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());

  const activeOpp = createMemo(() => getOpponentByIndex(ui().currentOppIndex));
  const activeChapter = createMemo(() => getChapterForOpponent(activeOpp().id));

  const territories = createMemo<CampaignMapTerritory[]>(() =>
    MAP_TERRITORIES.map((t) => {
      const ch = ARCADE_CHAPTERS.find((c) => c.id === t.id);
      return {
        id: t.id,
        label: `CAP. ${ch?.number ?? ""} • ${(ch?.title ?? "").toUpperCase()}`,
        labelX: t.labelX,
        labelY: t.labelY,
        path: t.path,
        fill: t.fill,
        stroke: t.stroke,
        active: activeChapter().id === t.id,
      };
    }),
  );

  const nodes = createMemo<CampaignMapNode[]>(() =>
    MAP_NODES.map((node) => {
      const idx = getOpponentIndexById(node.oppId);
      const opp = getOpponentByIndex(idx);
      const ch = getChapterForOpponent(opp.id);
      return {
        id: node.oppId,
        code: `CAP.${ch.number} ${node.code}`,
        shortName: opp.shortName,
        fullName: opp.name,
        spriteKey: opp.id,
        x: node.x,
        y: node.y,
        isBoss: node.isBoss,
        metaLine: `${SIZE_CLASS_SPECS[opp.sizeClass].label} • ${ARCHETYPE_LABELS[opp.archetype]} • ${opp.hp} HP`,
        briefing: node.briefing,
      };
    }),
  );

  const actions = createMemo<CampaignMapAction[]>(() => [
    {
      id: "towerFightBtn",
      label: "LUTAR AGORA!",
      variant: "primary",
      onTrigger: () => props.controller.startCurrentTowerFight(),
    },
    {
      id: "towerMenuBtn",
      label: "Menu",
      variant: "ghost",
      onTrigger: () => props.controller.goMenu(),
    },
  ]);

  const navLegend = () =>
    effectiveMode() === "gamepad"
      ? "←→ Inspecionar • ↑↓ Botões • A Confirmar • B Menu"
      : "←→ Inspecionar • ↑↓ Botões • Enter Confirmar • Esc Menu";

  return (
    <CampaignMapOverlay
      id="towerOverlay"
      visible={ui().phase === "tower"}
      badgeText={`CAPÍTULO ${activeChapter().number} / ${ARCADE_CHAPTERS.length}`}
      badgeColor={activeChapter().accent}
      progressText={`BATALHA ${ui().currentOppIndex + 1} DE ${OPPONENTS.length}`}
      title={activeChapter().title.toUpperCase()}
      subtitle={activeChapter().subtitle}
      territories={territories()}
      nodes={nodes()}
      activeIndex={ui().currentOppIndex}
      fromIndex={ui().previousOppIndex}
      inspectedIndex={ui().mapInspectedIndex}
      focusedActionIndex={ui().overlayFocusIndex}
      statusLabel={`Vitórias: ${ui().currentOppIndex}/${OPPONENTS.length}`}
      navLegend={navLegend()}
      actions={actions()}
      onInspectNode={(idx) => props.controller.setMapInspectedIndex(idx)}
      onFocusAction={(idx) => props.controller.setOverlayFocusIndex(idx)}
    />
  );
}

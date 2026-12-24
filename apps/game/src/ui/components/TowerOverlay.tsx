import { createMemo, For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { DIFFICULTY_OPTIONS } from "../../game/constants";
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

  const prevKey = () =>
    effectiveMode() === "gamepad" ? "L1" : effectiveMode() === "mobile" ? "‹" : "Q";
  const nextKey = () =>
    effectiveMode() === "gamepad" ? "R1" : effectiveMode() === "mobile" ? "›" : "E";

  const navLegend = () =>
    effectiveMode() === "gamepad"
      ? "←→ Inspecionar • ↑↓ Botões • L1/R1 Dificuldade • A Confirmar • B Menu"
      : "←→ Inspecionar • ↑↓ Botões • Q/E Dificuldade • Enter Confirmar • Esc Menu";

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
      topRightSlot={
        <div class="arcade-panel px-2.5 py-1.5 flex flex-col items-end gap-1">
          <div class="flex items-center gap-1.5">
            <span class="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-400">
              DIFICULDADE
            </span>
            <button
              type="button"
              aria-label="Dificuldade anterior"
              onClick={() => props.controller.cycleSettingsTab(-1)}
              class="px-1 py-0.5 text-[9px] font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
            >
              {prevKey()}
            </button>
            <div class="inline-flex items-center gap-1">
              <For each={DIFFICULTY_OPTIONS}>
                {(opt) => {
                  const shortLabel = opt.label.replace("Dificuldade: ", "");
                  return (
                    <button
                      type="button"
                      onClick={() => props.controller.setDifficulty(opt.value)}
                      class="arcade-tab px-2 py-0.5 text-[10px]"
                      classList={{ "is-active": ui().difficulty === opt.value }}
                    >
                      {shortLabel}
                    </button>
                  );
                }}
              </For>
            </div>
            <button
              type="button"
              aria-label="Próxima dificuldade"
              onClick={() => props.controller.cycleSettingsTab(1)}
              class="px-1 py-0.5 text-[9px] font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
            >
              {nextKey()}
            </button>
          </div>
          <Show when={ui().difficulty === "hard"}>
            <div class="text-[9px] font-mono font-bold text-red-400 uppercase tracking-wide">
              ⚠ HARDCORE: interferências do Grande Líder ativas
            </div>
          </Show>
        </div>
      }
      actions={actions()}
      onInspectNode={(idx) => props.controller.setMapInspectedIndex(idx)}
      onFocusAction={(idx) => props.controller.setOverlayFocusIndex(idx)}
    />
  );
}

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
import { getPortraitBgStyle } from "../../platform/assets";
import { MAP_NODES, MAP_TERRITORIES } from "../arcade-map-data";
import type {
  CampaignMapAction,
  CampaignMapNode,
  CampaignMapTerritory,
} from "../campaign-map-types";
import { CampaignMapOverlay } from "./CampaignMapOverlay";
import { FighterDossierCard } from "./FighterDossierCard";

interface TowerOverlayProps {
  controller: GameController;
}

export function TowerOverlay(props: TowerOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());

  const activeOpp = createMemo(() => getOpponentByIndex(ui().currentOppIndex));
  const inspectedOpp = createMemo(() => getOpponentByIndex(ui().mapInspectedIndex));
  const activeChapter = createMemo(() => getChapterForOpponent(activeOpp().id));
  const inspectedNodeMeta = createMemo(
    () => MAP_NODES[ui().mapInspectedIndex] ?? MAP_NODES[ui().currentOppIndex] ?? MAP_NODES[0],
  );
  const inspectedChapter = createMemo(() => getChapterForOpponent(inspectedOpp().id));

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
      ? "←→ Mapa • L1/R1 Dificuldade • A Lutar • B Menu"
      : "←→ Mapa • 1/2/3 Abas • Q/E Dificuldade • Enter Lutar";

  return (
    <CampaignMapOverlay
      id="towerOverlay"
      visible={ui().phase === "tower"}
      defaultChapterZoom={true}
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
        <div class="arcade-panel px-2 py-1 flex flex-col items-end gap-0.5">
          <div class="flex items-center gap-1">
            <span class="hidden sm:inline text-[9px] font-mono font-bold uppercase tracking-widest text-slate-400">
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
            <div class="inline-flex items-center gap-0.5">
              <For each={DIFFICULTY_OPTIONS}>
                {(opt) => {
                  const shortLabel = opt.label.replace("Dificuldade: ", "");
                  return (
                    <button
                      type="button"
                      onClick={() => props.controller.setDifficulty(opt.value)}
                      class="arcade-tab px-1.5 py-0.5 text-[9px]"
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
            <div class="text-[8.5px] font-mono font-bold text-red-400 uppercase tracking-wide">
              ⚠ HARDCORE: interferências do Grande Líder
            </div>
          </Show>
        </div>
      }
      sidePanel={
        <FighterDossierCard
          opponent={inspectedOpp()}
          codeLabel={`CAP.${inspectedChapter().number} ${inspectedNodeMeta()?.code ?? ""}`}
          active={ui().phase === "tower"}
          showKeyHints={effectiveMode() === "desktop"}
          footerSlot={
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2 bg-[#090b10] border border-slate-700/80 px-2 py-1">
                <div class="flex items-center gap-2 min-w-0">
                  <div
                    role="img"
                    aria-label="Pedro Ivo"
                    class="w-7 h-7 border border-amber-400 shrink-0"
                    style={getPortraitBgStyle("pedro")}
                  />
                  <div class="min-w-0">
                    <div class="font-display text-[10px] font-black uppercase text-white leading-tight">
                      PEDRO IVO
                    </div>
                    <div class="text-[9px] font-mono text-amber-300">
                      Vitórias: {ui().currentOppIndex}/{OPPONENTS.length}
                    </div>
                  </div>
                </div>
                <span class="text-[9px] font-mono text-slate-400 uppercase">
                  ALVO: {activeOpp().shortName}
                </span>
              </div>

              <div class="flex items-center gap-1.5">
                <For each={actions()}>
                  {(act, idx) => (
                    <button
                      id={act.id}
                      type="button"
                      onMouseEnter={() => props.controller.setOverlayFocusIndex(idx())}
                      onClick={() => act.onTrigger()}
                      class="arcade-btn-frame text-xs"
                      classList={{
                        "arcade-btn-primary flex-1 py-2": act.variant === "primary",
                        "px-3 py-2 text-[11px]": act.variant === "ghost",
                        "is-focused": ui().overlayFocusIndex === idx(),
                      }}
                    >
                      {ui().overlayFocusIndex === idx() ? "▶ " : ""}
                      {act.label}
                    </button>
                  )}
                </For>
              </div>
              <div class="hidden sm:block text-[9px] font-mono text-slate-400 text-center">
                {navLegend()}
              </div>
            </div>
          }
        />
      }
      actions={actions()}
      onInspectNode={(idx) => props.controller.setMapInspectedIndex(idx)}
      onFocusAction={(idx) => props.controller.setOverlayFocusIndex(idx)}
    />
  );
}

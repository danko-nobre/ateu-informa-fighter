import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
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
import {
  ARCADE_WORLD_H,
  ARCADE_WORLD_W,
  getMapNodeIndexForOppId,
  MAP_NODES,
  MAP_TERRITORIES,
} from "../arcade-map-data";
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

  const [inspectedMapIdx, setInspectedMapIdx] = createSignal(0);

  const activeOpp = createMemo(() => getOpponentByIndex(ui().currentOppIndex));
  const previousOpp = createMemo(() => getOpponentByIndex(ui().previousOppIndex));
  const activeMapIndex = createMemo(() => getMapNodeIndexForOppId(activeOpp().id));
  const fromMapIndex = createMemo(() => getMapNodeIndexForOppId(previousOpp().id));

  createEffect(() => {
    const opp = getOpponentByIndex(ui().mapInspectedIndex);
    setInspectedMapIdx(getMapNodeIndexForOppId(opp.id));
  });

  const inspectedLayout = createMemo(
    () => MAP_NODES[inspectedMapIdx()] ?? MAP_NODES[activeMapIndex()] ?? MAP_NODES[0],
  );
  const inspectedChapter = createMemo(() => {
    const chId = inspectedLayout()?.chapterId ?? getChapterForOpponent(activeOpp().id).id;
    return ARCADE_CHAPTERS.find((c) => c.id === chId) ?? ARCADE_CHAPTERS[0];
  });
  const inspectedOpp = createMemo(() => {
    const oppId = inspectedLayout()?.oppId;
    if (!oppId) return null;
    return getOpponentByIndex(getOpponentIndexById(oppId));
  });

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
        imageUrl: t.imageUrl,
        active: inspectedChapter()?.id === t.id,
      };
    }),
  );

  const nodes = createMemo<CampaignMapNode[]>(() =>
    MAP_NODES.map((node) => {
      const ch = ARCADE_CHAPTERS.find((c) => c.id === node.chapterId);
      if (node.locked || !node.oppId) {
        return {
          id: node.id,
          code: node.code.toUpperCase(),
          shortName: node.placeholderName ?? "EM BREVE",
          fullName: `DESAFIANTE MISTERIOSO (${ch?.title.toUpperCase() ?? ""})`,
          locked: true,
          x: node.x,
          y: node.y,
          metaLine: "EM DESENVOLVIMENTO • PULADO NA CAMPANHA",
          briefing: node.briefing,
        };
      }
      const idx = getOpponentIndexById(node.oppId);
      const opp = getOpponentByIndex(idx);
      return {
        id: node.id,
        code: node.code.toUpperCase(),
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
      label: "MENU",
      variant: "ghost",
      onTrigger: () => props.controller.goMenu(),
    },
  ]);

  const prevKey = () =>
    effectiveMode() === "gamepad" ? "L1" : effectiveMode() === "mobile" ? "‹" : "Q";
  const nextKey = () =>
    effectiveMode() === "gamepad" ? "R1" : effectiveMode() === "mobile" ? "›" : "E";
  const confirmKey = () => (effectiveMode() === "gamepad" ? "A" : "ENTER");
  const backKey = () => (effectiveMode() === "gamepad" ? "B" : "ESC");

  function handleInspectMapNode(mapIdx: number): void {
    setInspectedMapIdx(mapIdx);
    const node = MAP_NODES[mapIdx];
    if (node?.oppId) {
      props.controller.setMapInspectedIndex(getOpponentIndexById(node.oppId));
    }
  }

  return (
    <CampaignMapOverlay
      id="towerOverlay"
      visible={ui().phase === "tower"}
      worldWidth={ARCADE_WORLD_W}
      worldHeight={ARCADE_WORLD_H}
      defaultChapterZoom={true}
      badgeText={`CAPÍTULO ${inspectedChapter()?.number ?? 1} / ${ARCADE_CHAPTERS.length}`}
      badgeColor={inspectedChapter()?.accent ?? "#a16207"}
      title={(inspectedChapter()?.title ?? "OLAVISMO").toUpperCase()}
      subtitle={inspectedChapter()?.subtitle ?? ""}
      territories={territories()}
      nodes={nodes()}
      activeIndex={activeMapIndex()}
      fromIndex={fromMapIndex()}
      inspectedIndex={inspectedMapIdx()}
      focusedActionIndex={ui().overlayFocusIndex}
      statusLabel={`Vitórias: ${ui().currentOppIndex}/${OPPONENTS.length}`}
      navLegend=""
      sidePanel={
        <div class="h-full flex flex-col gap-2 min-h-0">
          <div class="arcade-panel arcade-panel-accent p-2.5 space-y-2 shrink-0">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <div
                  role="img"
                  aria-label="Pedro Ivo"
                  class="w-9 h-9 border-2 border-amber-400 shrink-0"
                  style={getPortraitBgStyle("pedro")}
                />
                <div class="min-w-0">
                  <div class="font-display text-xs font-black uppercase text-white leading-tight">
                    PEDRO IVO
                  </div>
                  <div class="text-[10px] font-mono text-amber-300">
                    Vitórias: {ui().currentOppIndex}/{OPPONENTS.length}
                  </div>
                </div>
              </div>
              <div class="text-right min-w-0">
                <div class="text-[8.5px] font-mono uppercase tracking-wider text-slate-400">
                  ALVO ATUAL
                </div>
                <div class="font-display text-[11px] font-black uppercase text-amber-300 truncate">
                  {activeOpp().shortName}
                </div>
              </div>
            </div>

            <div class="flex items-center justify-between gap-1 bg-[#090b10] border border-slate-700/80 px-1.5 py-1">
              <button
                type="button"
                aria-label="Dificuldade anterior"
                onClick={() => props.controller.cycleSettingsTab(-1)}
                class="px-1.5 py-0.5 text-[9px] font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
              >
                {prevKey()}
              </button>
              <div class="inline-flex items-center gap-0.5 flex-1 justify-center">
                <For each={DIFFICULTY_OPTIONS}>
                  {(opt) => {
                    const shortLabel = opt.label.replace("Dificuldade: ", "");
                    return (
                      <button
                        type="button"
                        onClick={() => props.controller.setDifficulty(opt.value)}
                        class="arcade-tab px-2 py-0.5 text-[9.5px]"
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
                class="px-1.5 py-0.5 text-[9px] font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
              >
                {nextKey()}
              </button>
            </div>

            <Show when={ui().difficulty === "hard"}>
              <div class="text-[9px] font-mono font-bold text-red-400 uppercase tracking-wide text-center">
                ⚠ HARDCORE: interferências do Grande Líder ativas
              </div>
            </Show>

            <div class="flex items-center gap-1.5">
              <button
                id="towerFightBtn"
                type="button"
                onClick={() => props.controller.startCurrentTowerFight()}
                class="arcade-btn-frame arcade-btn-primary flex-1 py-2 px-3 text-xs justify-between"
                classList={{ "is-focused": ui().overlayFocusIndex === 0 }}
              >
                <span>{ui().overlayFocusIndex === 0 ? "▶ " : ""}LUTAR AGORA!</span>
                <Show when={effectiveMode() !== "mobile"}>
                  <span class="px-1 py-0.2 bg-black/30 border border-black/40 font-mono text-[8.5px]">
                    {confirmKey()}
                  </span>
                </Show>
              </button>
              <button
                id="towerMenuBtn"
                type="button"
                onClick={() => props.controller.goMenu()}
                class="arcade-btn-frame px-2.5 py-2 text-[11px] gap-1.5"
                classList={{ "is-focused": ui().overlayFocusIndex === 1 }}
              >
                <span>MENU</span>
                <Show when={effectiveMode() !== "mobile"}>
                  <span class="px-1 bg-black/50 border border-slate-600 font-mono text-[8.5px] text-amber-300">
                    {backKey()}
                  </span>
                </Show>
              </button>
            </div>
          </div>

          <div class="flex-1 min-h-0">
            <Show
              when={inspectedOpp()}
              fallback={
                <div class="arcade-panel arcade-panel-accent h-full flex flex-col p-3 gap-2 min-h-0">
                  <div class="flex items-center gap-3 border-b border-slate-700/80 pb-2">
                    <div class="w-12 h-12 bg-[#0d111a] border-2 border-amber-400/70 flex items-center justify-center shrink-0">
                      <span class="font-display text-2xl font-black text-amber-400">?</span>
                    </div>
                    <div class="min-w-0">
                      <div class="text-[9px] font-mono font-black uppercase text-amber-300">
                        CAP.{inspectedChapter()?.number} {inspectedLayout()?.code.toUpperCase()} •
                        EM BREVE
                      </div>
                      <div class="font-display text-sm font-black uppercase text-white">
                        NOVO DESAFIANTE
                      </div>
                      <div class="text-[10px] font-mono text-slate-400">
                        {inspectedChapter()?.title}
                      </div>
                    </div>
                  </div>
                  <div class="flex-1 min-h-0 text-[11px] text-slate-300 leading-relaxed space-y-2 overflow-y-auto subtle-scroll">
                    <p>{inspectedLayout()?.briefing}</p>
                    <div class="bg-[#090b10] border-l-2 border-amber-400 px-2.5 py-2 text-[10.5px] text-amber-200/90">
                      Reservado para próximos personagens do capítulo e{" "}
                      <strong>pulado automaticamente</strong> na campanha.
                    </div>
                  </div>
                </div>
              }
            >
              {(opp) => (
                <FighterDossierCard
                  opponent={opp()}
                  codeLabel={`CAP.${inspectedChapter()?.number ?? 1} ${inspectedLayout()?.code.toUpperCase() ?? ""}`}
                  active={ui().phase === "tower"}
                  showKeyHints={effectiveMode() === "desktop"}
                  footerSlot={
                    <button
                      id="startQuickBtn"
                      type="button"
                      onClick={() =>
                        props.controller.startQuickMatch(getOpponentIndexById(opp().id))
                      }
                      class="arcade-btn-frame arcade-btn-secondary w-full py-1.5 px-3 text-[11px] justify-center gap-1.5"
                    >
                      <span>⚡ LUTA RÁPIDA CONTRA {opp().shortName}</span>
                    </button>
                  }
                />
              )}
            </Show>
          </div>
        </div>
      }
      actions={actions()}
      onInspectNode={handleInspectMapNode}
      onFocusAction={(idx) => props.controller.setOverlayFocusIndex(idx)}
    />
  );
}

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
      : "←→ Mapa • Z/+/- Zoom • 1/2/3 Abas • Q/E Dificuldade";

  function handleInspectMapNode(mapIdx: number): void {
    setInspectedMapIdx(mapIdx);
    const node = MAP_NODES[mapIdx];
    if (node?.oppId) {
      props.controller.setMapInspectedIndex(getOpponentIndexById(node.oppId));
    }
  }

  const footerBlock = () => (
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
        <span class="text-[9px] font-mono text-slate-400 uppercase truncate">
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
  );

  return (
    <CampaignMapOverlay
      id="towerOverlay"
      visible={ui().phase === "tower"}
      worldWidth={ARCADE_WORLD_W}
      worldHeight={ARCADE_WORLD_H}
      defaultChapterZoom={true}
      badgeText={`CAPÍTULO ${inspectedChapter()?.number ?? 1} / ${ARCADE_CHAPTERS.length}`}
      badgeColor={inspectedChapter()?.accent ?? "#a16207"}
      progressText={`BATALHA ${ui().currentOppIndex + 1} DE ${OPPONENTS.length}`}
      title={(inspectedChapter()?.title ?? "OLAVISMO").toUpperCase()}
      subtitle={inspectedChapter()?.subtitle ?? ""}
      territories={territories()}
      nodes={nodes()}
      activeIndex={activeMapIndex()}
      fromIndex={fromMapIndex()}
      inspectedIndex={inspectedMapIdx()}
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
                    CAP.{inspectedChapter()?.number} {inspectedLayout()?.code.toUpperCase()} • EM
                    BREVE
                  </div>
                  <div class="font-display text-sm font-black uppercase text-white">
                    NOVO DESAFIANTE
                  </div>
                  <div class="text-[10px] font-mono text-slate-400">
                    {inspectedChapter()?.title}
                  </div>
                </div>
              </div>
              <div class="flex-1 min-h-0 text-[11px] text-slate-300 leading-relaxed space-y-2">
                <p>{inspectedLayout()?.briefing}</p>
                <div class="bg-[#090b10] border-l-2 border-amber-400 px-2.5 py-2 text-[10.5px] text-amber-200/90">
                  Este espaço está reservado para os próximos personagens do capítulo e é{" "}
                  <strong>pulado automaticamente</strong> durante o Modo Arcade.
                </div>
              </div>
              <div class="border-t border-slate-700/80 pt-2 shrink-0">{footerBlock()}</div>
            </div>
          }
        >
          {(opp) => (
            <FighterDossierCard
              opponent={opp()}
              codeLabel={`CAP.${inspectedChapter()?.number ?? 1} ${inspectedLayout()?.code.toUpperCase() ?? ""}`}
              active={ui().phase === "tower"}
              showKeyHints={effectiveMode() === "desktop"}
              footerSlot={footerBlock()}
            />
          )}
        </Show>
      }
      actions={actions()}
      onInspectNode={handleInspectMapNode}
      onFocusAction={(idx) => props.controller.setOverlayFocusIndex(idx)}
    />
  );
}

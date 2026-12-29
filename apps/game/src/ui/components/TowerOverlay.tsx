import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { ARCHETYPE_LABELS, SIZE_CLASS_SPECS } from "../../game/frame-data";
import {
  ARCADE_CHAPTERS,
  getChapterForOpponent,
  getOpponentByIndex,
  getOpponentIndexById,
  OPPONENTS,
  PLAYER_ROSTER,
} from "../../game/roster";
import type { PlayerId } from "../../game/types";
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
  const [unlockNotice, setUnlockNotice] = createSignal(false);

  function handleSelectPlayer(id: PlayerId): void {
    const ok = props.controller.setSelectedPlayer(id);
    setUnlockNotice(!ok);
  }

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

  const confirmKey = () => (effectiveMode() === "gamepad" ? "A" : "ENTER");
  const backKey = () => (effectiveMode() === "gamepad" ? "B" : "ESC");
  const diffLabel = () =>
    ui().difficulty === "hard" ? "HARDCORE" : ui().difficulty === "easy" ? "FÁCIL" : "NORMAL";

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
      playerKey={ui().selectedPlayer}
      worldWidth={ARCADE_WORLD_W}
      worldHeight={ARCADE_WORLD_H}
      defaultChapterZoom={true}
      showKeyHints={effectiveMode() !== "mobile"}
      compactLandscape={ui().isShortViewport}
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
                      <small class="block font-mono font-black uppercase text-amber-300">
                        CAP.{inspectedChapter()?.number} {inspectedLayout()?.code.toUpperCase()} •
                        EM BREVE
                      </small>
                      <div class="font-display text-base font-black uppercase text-white">
                        NOVO DESAFIANTE
                      </div>
                      <small class="block font-mono text-slate-400">
                        {inspectedChapter()?.title}
                      </small>
                    </div>
                  </div>
                  <div class="flex-1 min-h-0 text-base text-slate-300 leading-relaxed space-y-2 overflow-y-auto subtle-scroll">
                    <p>{inspectedLayout()?.briefing}</p>
                    <div class="bg-[#090b10] border-l-2 border-amber-400 px-2.5 py-2 text-base text-amber-200/90">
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
                />
              )}
            </Show>
          </div>
        </div>
      }
      sideFooter={
        <div class="arcade-panel arcade-panel-accent p-2 short-landscape:p-1.5 space-y-1.5 short-landscape:space-y-1 shrink-0">
          <div class="grid grid-cols-2 gap-1.5 short-landscape:gap-1">
            <For each={PLAYER_ROSTER}>
              {(fighter) => {
                const locked = () => fighter.id === "pedro_evil" && !ui().evilPedroUnlocked;
                const selected = () => ui().selectedPlayer === fighter.id;
                return (
                  <button
                    id={`selectPlayer_${fighter.id}`}
                    type="button"
                    title={locked() ? (fighter.unlockHint ?? "") : fighter.title}
                    onClick={() => handleSelectPlayer(fighter.id)}
                    class="flex items-center gap-1.5 p-1 short-landscape:p-0.5 border text-left transition-colors cursor-pointer min-w-0"
                    classList={{
                      "bg-amber-400/15 border-amber-400": selected() && fighter.id === "pedro_evil",
                      "bg-cyan-400/15 border-cyan-400": selected() && fighter.id === "pedro",
                      "bg-[#090b10] border-slate-700/90 hover:border-slate-500":
                        !selected() && !locked(),
                      "bg-[#090b10]/70 border-slate-800 opacity-75 hover:border-amber-500/60":
                        locked(),
                    }}
                  >
                    <div
                      role="img"
                      aria-label={fighter.name}
                      class="w-7 h-7 short-landscape:w-6 short-landscape:h-6 border shrink-0 relative"
                      classList={{
                        "border-amber-400": selected() && fighter.id === "pedro_evil",
                        "border-cyan-400": selected() && fighter.id === "pedro",
                        "border-slate-600": !selected(),
                        grayscale: locked(),
                      }}
                      style={getPortraitBgStyle(fighter.id)}
                    />
                    <span
                      class="font-display text-xs sm:text-sm short-landscape:text-xs font-black uppercase leading-tight truncate min-w-0"
                      classList={{
                        "text-amber-300": selected() && fighter.id === "pedro_evil",
                        "text-cyan-300": selected() && fighter.id === "pedro",
                        "text-slate-200": !selected() && !locked(),
                        "text-slate-400": locked(),
                      }}
                    >
                      {locked() ? "🔒 EVIL" : fighter.shortName}
                    </span>
                  </button>
                );
              }}
            </For>
          </div>

          <div class="flex items-center justify-between gap-1.5 bg-[#090b10]/80 border border-slate-800 px-2 py-1 short-landscape:py-0.5">
            <div class="flex items-center gap-1.5 shrink-0">
              <small class="font-mono text-amber-300 whitespace-nowrap text-xs sm:text-sm short-landscape:text-[11px]">
                {ui().currentOppIndex}/{OPPONENTS.length}
              </small>
              <small
                class="px-1.5 py-0.5 font-mono font-black uppercase border leading-none text-xs short-landscape:text-[10px]"
                classList={{
                  "bg-red-600/20 border-red-500/70 text-red-300": ui().difficulty === "hard",
                  "bg-cyan-500/15 border-cyan-400/60 text-cyan-300": ui().difficulty === "normal",
                  "bg-emerald-500/15 border-emerald-400/60 text-emerald-300":
                    ui().difficulty === "easy",
                }}
              >
                {diffLabel()}
              </small>
            </div>
            <div class="text-right min-w-0 truncate">
              <small class="font-mono uppercase text-slate-400 mr-1 text-xs short-landscape:hidden">
                ALVO:
              </small>
              <span class="font-display text-sm sm:text-base short-landscape:text-xs font-black uppercase text-amber-300">
                {activeOpp().shortName}
              </span>
            </div>
          </div>

          <Show when={(unlockNotice() && !ui().evilPedroUnlocked) || ui().difficulty === "hard"}>
            <small
              class="block font-mono text-center truncate text-xs short-landscape:text-[10px]"
              classList={{
                "text-amber-300 font-bold": unlockNotice() && !ui().evilPedroUnlocked,
                "text-red-400":
                  !(unlockNotice() && !ui().evilPedroUnlocked) && ui().difficulty === "hard",
              }}
            >
              {unlockNotice() && !ui().evilPedroUnlocked
                ? "🔒 Zere o Arcade no Hardcore para liberar Pedro Evil"
                : "⚠ Interferências do Grande Líder ativas"}
            </small>
          </Show>

          <div class="flex items-center gap-1.5">
            <button
              id="towerFightBtn"
              type="button"
              onClick={() => props.controller.startCurrentTowerFight()}
              class="arcade-btn-frame arcade-btn-primary flex-1 py-1.5 short-landscape:py-1 px-2.5 text-sm sm:text-base short-landscape:text-sm justify-between whitespace-nowrap"
              classList={{ "is-focused": ui().overlayFocusIndex === 0 }}
            >
              <span>{ui().overlayFocusIndex === 0 ? "▶ " : ""}LUTAR</span>
              <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                <small class="px-1.5 bg-black/30 border border-black/40 font-mono leading-tight">
                  {confirmKey()}
                </small>
              </Show>
            </button>
            <button
              id="towerMenuBtn"
              type="button"
              onClick={() => props.controller.goMenu()}
              class="arcade-btn-frame px-2.5 py-1.5 short-landscape:py-1 text-sm sm:text-base short-landscape:text-sm gap-1 whitespace-nowrap"
              classList={{ "is-focused": ui().overlayFocusIndex === 1 }}
            >
              <span>MENU</span>
              <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                <small class="px-1 bg-black/50 border border-slate-600 font-mono text-amber-300 leading-tight">
                  {backKey()}
                </small>
              </Show>
            </button>
          </div>
        </div>
      }
      actions={actions()}
      onInspectNode={handleInspectMapNode}
      onFocusAction={(idx) => props.controller.setOverlayFocusIndex(idx)}
    />
  );
}

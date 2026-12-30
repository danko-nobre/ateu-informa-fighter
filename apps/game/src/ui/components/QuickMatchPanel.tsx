import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { DIFFICULTY_OPTIONS } from "../../game/constants";
import {
  ALL_FIGHTER_IDS,
  getChapterForOpponent,
  getFighterProfile,
  getOpponentByIndex,
  OPPONENTS,
} from "../../game/roster";
import type { FighterId } from "../../game/types";
import { getPortraitBgStyle } from "../../platform/assets";
import { FighterDossierCard } from "./FighterDossierCard";

interface QuickMatchPanelProps {
  controller: GameController;
}

export function QuickMatchPanel(props: QuickMatchPanelProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const [unlockNotice, setUnlockNotice] = createSignal(false);
  const [mobileView, setMobileView] = createSignal<"roster" | "dossier">("roster");
  const [gridTarget, setGridTarget] = createSignal<"opponent" | "player">("opponent");

  const selectedOpp = createMemo(() => getOpponentByIndex(ui().selectedOppIndex));
  const selectedChapter = createMemo(() => getChapterForOpponent(selectedOpp().id));
  const selectedP1 = createMemo(() => getFighterProfile(ui().selectedFighter));

  const prevKey = () => (effectiveMode() === "gamepad" ? "L1" : "Q");
  const nextKey = () => (effectiveMode() === "gamepad" ? "R1" : "E");
  const confirmKey = () => (effectiveMode() === "gamepad" ? "A" : "ENTER");
  const backKey = () => (effectiveMode() === "gamepad" ? "B" : "ESC");

  function handleSelectFighter(id: FighterId): void {
    const ok = props.controller.setP1Fighter(id);
    setUnlockNotice(!ok);
  }

  function openP1Picker(): void {
    setGridTarget("player");
    setMobileView("roster");
  }

  return (
    <div
      id="quickMatchPanel"
      class="menu-screen-enter arcade-panel arcade-panel-accent w-full max-w-5xl flex-1 min-h-0 p-2 sm:p-3 short-landscape:p-1.5 flex flex-col gap-2 short-landscape:gap-1.5"
    >
      <div class="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1.5 short-landscape:pb-1 shrink-0">
        <div class="flex items-center gap-2 min-w-0">
          <small class="px-2 py-0.5 bg-cyan-500/20 border border-cyan-400 text-cyan-300 font-display font-black uppercase tracking-widest shrink-0 text-xs sm:text-sm">
            X1 FRANCO
          </small>
          <span class="font-display text-sm sm:text-base font-black uppercase text-white truncate">
            {selectedP1().shortName} VS {selectedOpp().shortName}
          </span>
        </div>
        <button
          id="quickBackBtn"
          type="button"
          onClick={() => props.controller.backMenu()}
          class="arcade-btn-frame px-2.5 sm:px-3 py-1 text-xs sm:text-base gap-1.5 shrink-0 whitespace-nowrap"
        >
          <span>VOLTAR</span>
          <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
            <small class="px-1.5 bg-black/50 border border-slate-600 font-mono text-amber-300 leading-tight">
              {backKey()}
            </small>
          </Show>
        </button>
      </div>

      <div class="sm:hidden grid grid-cols-2 border border-slate-700/90 bg-[#0c101a] shrink-0">
        <button
          type="button"
          onClick={() => setMobileView("roster")}
          class="arcade-tab py-1 text-xs"
          classList={{ "is-active": mobileView() === "roster" }}
        >
          ELENCO
        </button>
        <button
          type="button"
          onClick={() => setMobileView("dossier")}
          class="arcade-tab py-1 text-xs truncate px-1"
          classList={{ "is-active": mobileView() === "dossier" }}
        >
          DOSSIÊ · {selectedOpp().shortName}
        </button>
      </div>

      <div class="flex-1 min-h-0 flex flex-col sm:grid sm:grid-cols-12 gap-2 sm:gap-2.5 short-landscape:gap-1.5 overflow-hidden">
        <div
          class="flex-1 sm:col-span-7 short-landscape:col-span-7 flex flex-col gap-1.5 min-h-0"
          classList={{ "hidden sm:flex": mobileView() !== "roster" }}
        >
          <div class="grid grid-cols-2 border border-slate-700/90 bg-[#0c101a] shrink-0">
            <button
              type="button"
              onClick={() => setGridTarget("opponent")}
              class="arcade-tab py-1 text-xs sm:text-sm truncate px-2"
              classList={{ "is-active": gridTarget() === "opponent" }}
            >
              ADVERSÁRIO · {selectedOpp().shortName}
            </button>
            <button
              type="button"
              onClick={() => setGridTarget("player")}
              class="arcade-tab py-1 text-xs sm:text-sm truncate px-2"
              classList={{ "is-active": gridTarget() === "player" }}
            >
              SEU LUTADOR (18) · {selectedP1().shortName}
            </button>
          </div>

          <Show
            when={gridTarget() === "player"}
            fallback={
              <div class="flex-1 subtle-scroll overflow-y-auto grid grid-cols-3 lg:grid-cols-4 short-landscape:grid-cols-4 gap-1.5 pr-1 content-start min-h-0">
                <For each={OPPONENTS}>
                  {(opp, idx) => {
                    const selected = () => ui().selectedOppIndex === idx();
                    const ch = getChapterForOpponent(opp.id);
                    return (
                      <button
                        type="button"
                        ref={(el) => {
                          createEffect(() => {
                            if (selected()) {
                              el.scrollIntoView({ block: "nearest" });
                            }
                          });
                        }}
                        onClick={() => props.controller.selectOpponent(idx())}
                        class="p-1.5 short-landscape:p-1 border text-left transition-colors cursor-pointer bg-[#0b0e16]"
                        classList={{
                          "border-amber-400 bg-amber-400/15": selected(),
                          "border-slate-700/90 hover:border-slate-400": !selected(),
                        }}
                      >
                        <div
                          class="w-full aspect-square border mb-1 short-landscape:mb-0.5"
                          classList={{
                            "border-amber-400": selected(),
                            "border-slate-700": !selected(),
                          }}
                          style={getPortraitBgStyle(opp.id)}
                        />
                        <div
                          class="font-display text-xs sm:text-base short-landscape:text-xs font-black uppercase truncate leading-tight"
                          classList={{
                            "text-amber-300": selected(),
                            "text-slate-100": !selected(),
                          }}
                        >
                          {opp.shortName}
                        </div>
                        <small class="block font-mono text-slate-400 truncate text-xs short-landscape:text-[10px]">
                          CAP.{ch.number}
                        </small>
                      </button>
                    );
                  }}
                </For>
              </div>
            }
          >
            <div class="flex-1 subtle-scroll overflow-y-auto grid grid-cols-3 lg:grid-cols-4 short-landscape:grid-cols-4 gap-1.5 pr-1 content-start min-h-0">
              <For each={ALL_FIGHTER_IDS}>
                {(fighterId) => {
                  const profile = getFighterProfile(fighterId);
                  const locked = () => fighterId === "pedro_evil" && !ui().evilPedroUnlocked;
                  const selected = () => ui().selectedFighter === fighterId;
                  return (
                    <button
                      type="button"
                      ref={(el) => {
                        createEffect(() => {
                          if (selected()) {
                            el.scrollIntoView({ block: "nearest" });
                          }
                        });
                      }}
                      onClick={() => handleSelectFighter(fighterId)}
                      class="p-1.5 short-landscape:p-1 border text-left transition-colors cursor-pointer bg-[#0b0e16]"
                      classList={{
                        "border-cyan-400 bg-cyan-400/15": selected() && !locked(),
                        "border-slate-700/90 hover:border-slate-400": !selected() && !locked(),
                        "border-slate-800 opacity-65": locked(),
                      }}
                    >
                      <div
                        class="w-full aspect-square border mb-1 short-landscape:mb-0.5"
                        classList={{
                          "border-cyan-400": selected() && !locked(),
                          "border-slate-700": !selected() || locked(),
                          grayscale: locked(),
                        }}
                        style={getPortraitBgStyle(fighterId)}
                      />
                      <div
                        class="font-display text-xs sm:text-base short-landscape:text-xs font-black uppercase truncate leading-tight"
                        classList={{
                          "text-cyan-300": selected() && !locked(),
                          "text-slate-100": !selected() || locked(),
                        }}
                      >
                        {locked() ? "🔒 EVIL" : profile.shortName}
                      </div>
                      <small class="block font-mono text-slate-400 truncate text-xs short-landscape:text-[10px]">
                        {profile.playableHp} HP
                      </small>
                    </button>
                  );
                }}
              </For>
            </div>
          </Show>
        </div>

        <div
          class="sm:col-span-5 flex flex-col gap-1.5 sm:gap-2 short-landscape:gap-1.5 min-h-0"
          classList={{
            "flex-1": mobileView() === "dossier",
            "shrink-0": mobileView() !== "dossier",
          }}
        >
          <div
            class="flex-1 min-h-0 short-landscape:hidden"
            classList={{
              "hidden sm:block": mobileView() !== "dossier",
              block: mobileView() === "dossier",
            }}
          >
            <FighterDossierCard
              opponent={selectedOpp()}
              codeLabel={`CAP.${selectedChapter().number} • ${selectedChapter().title.toUpperCase()}`}
              active={ui().phase === "menu" && ui().menuScreen === "quick"}
              showKeyHints={effectiveMode() === "desktop"}
            />
          </div>

          <div class="hidden short-landscape:flex items-center gap-2 bg-[#090b10] border border-slate-700/90 p-1.5 shrink-0">
            <div
              class="w-10 h-10 border-2 shrink-0"
              style={{
                ...getPortraitBgStyle(selectedOpp().id),
                "border-color": selectedOpp().color,
              }}
            />
            <div class="min-w-0 flex-1">
              <div class="font-display text-sm font-black uppercase text-white truncate leading-tight">
                {selectedOpp().name}
              </div>
              <small class="block font-mono text-cyan-300 text-[11px] truncate">
                CAP.{selectedChapter().number} • {selectedOpp().hp} HP
              </small>
            </div>
          </div>

          <div class="bg-[#090b10] border border-slate-700/90 p-1.5 space-y-1.5 short-landscape:space-y-1 shrink-0">
            <button
              type="button"
              onClick={openP1Picker}
              class="w-full flex items-center gap-2 p-1.5 border bg-[#0d111a] border-cyan-500/60 hover:border-cyan-300 text-left transition-colors cursor-pointer min-w-0"
            >
              <div
                class="w-8 h-8 border-2 shrink-0"
                style={{
                  ...getPortraitBgStyle(selectedP1().id),
                  "border-color": selectedP1().color,
                }}
              />
              <div class="min-w-0 flex-1">
                <div class="font-display text-xs sm:text-sm font-black uppercase text-cyan-300 truncate leading-tight">
                  P1: {selectedP1().shortName} ({selectedP1().playableHp} HP)
                </div>
                <small class="block font-mono text-slate-300 truncate text-[11px] leading-tight">
                  U: {selectedP1().uniqueName}
                </small>
              </div>
              <small class="px-1.5 py-0.5 bg-cyan-500/20 border border-cyan-400/70 font-mono text-cyan-200 uppercase text-[11px] shrink-0">
                TROCAR
              </small>
            </button>

            <div class="flex items-center justify-between gap-1 bg-[#0d111a] border border-slate-700/80 px-1 py-0.5">
              <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                <button
                  type="button"
                  aria-label="Dificuldade anterior"
                  onClick={() => props.controller.cycleSettingsTab(-1)}
                  class="px-1.5 py-0.5 text-sm font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer shrink-0"
                >
                  {prevKey()}
                </button>
              </Show>
              <div class="grid grid-cols-3 gap-0.5 flex-1 min-w-0">
                <For each={DIFFICULTY_OPTIONS}>
                  {(opt) => {
                    const shortLabel = opt.label.replace("Dificuldade: ", "");
                    return (
                      <button
                        type="button"
                        onClick={() => props.controller.setQuickDifficulty(opt.value)}
                        class="arcade-tab px-1 py-1 sm:py-0.5 text-xs sm:text-sm truncate"
                        classList={{ "is-active": ui().quickDifficulty === opt.value }}
                      >
                        {shortLabel}
                      </button>
                    );
                  }}
                </For>
              </div>
              <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                <button
                  type="button"
                  aria-label="Próxima dificuldade"
                  onClick={() => props.controller.cycleSettingsTab(1)}
                  class="px-1.5 py-0.5 text-sm font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer shrink-0"
                >
                  {nextKey()}
                </button>
              </Show>
            </div>

            <Show
              when={(unlockNotice() && !ui().evilPedroUnlocked) || ui().quickDifficulty === "hard"}
            >
              <small
                class="block font-mono text-center truncate text-xs short-landscape:text-[10px]"
                classList={{
                  "text-amber-300": unlockNotice() && !ui().evilPedroUnlocked,
                  "text-red-400 font-bold":
                    !(unlockNotice() && !ui().evilPedroUnlocked) && ui().quickDifficulty === "hard",
                }}
              >
                {unlockNotice() && !ui().evilPedroUnlocked
                  ? "🔒 Zere o Arcade no Hardcore para liberar Pedro Evil"
                  : "⚠ Interferências do Grande Líder ativas"}
              </small>
            </Show>

            <button
              id="startQuickBtn"
              type="button"
              onClick={() => props.controller.startQuickMatch(ui().selectedOppIndex)}
              class="arcade-btn-frame arcade-btn-primary is-focused w-full py-2 sm:py-1.5 short-landscape:py-1.5 px-3 text-sm sm:text-base justify-between whitespace-nowrap"
            >
              <span class="truncate">▶ LUTAR ({selectedOpp().shortName})</span>
              <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                <small class="px-1.5 bg-black/30 border border-black/40 font-mono leading-tight">
                  {confirmKey()}
                </small>
              </Show>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

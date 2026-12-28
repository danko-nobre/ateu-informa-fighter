import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { DIFFICULTY_OPTIONS } from "../../game/constants";
import {
  getChapterForOpponent,
  getOpponentByIndex,
  OPPONENTS,
  PLAYER_ROSTER,
} from "../../game/roster";
import type { PlayerId } from "../../game/types";
import { getPortraitBgStyle } from "../../platform/assets";
import { FighterDossierCard } from "./FighterDossierCard";

interface QuickMatchPanelProps {
  controller: GameController;
}

export function QuickMatchPanel(props: QuickMatchPanelProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const [unlockNotice, setUnlockNotice] = createSignal(false);

  const selectedOpp = createMemo(() => getOpponentByIndex(ui().selectedOppIndex));
  const selectedChapter = createMemo(() => getChapterForOpponent(selectedOpp().id));

  const prevKey = () =>
    effectiveMode() === "gamepad" ? "L1" : effectiveMode() === "mobile" ? "‹" : "Q";
  const nextKey = () =>
    effectiveMode() === "gamepad" ? "R1" : effectiveMode() === "mobile" ? "›" : "E";
  const confirmKey = () => (effectiveMode() === "gamepad" ? "A" : "ENTER");
  const backKey = () => (effectiveMode() === "gamepad" ? "B" : "ESC");

  function handleSelectPlayer(id: PlayerId): void {
    const ok = props.controller.setSelectedPlayer(id);
    setUnlockNotice(!ok);
  }

  return (
    <div
      id="quickMatchPanel"
      class="menu-screen-enter arcade-panel arcade-panel-accent w-full max-w-5xl flex-1 min-h-0 p-2 sm:p-3 flex flex-col gap-2"
    >
      <div class="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1.5 shrink-0">
        <div class="flex items-center gap-2 min-w-0">
          <small class="px-2 py-0.5 bg-cyan-500/20 border border-cyan-400 text-cyan-300 font-display font-black uppercase tracking-widest shrink-0">
            X1 FRANCO
          </small>
          <span class="font-display text-base font-black uppercase text-white truncate">
            ESCOLHA SEU ADVERSÁRIO (LUTA RÁPIDA)
          </span>
        </div>
        <button
          id="quickBackBtn"
          type="button"
          onClick={() => props.controller.backMenu()}
          class="arcade-btn-frame px-3 py-1 text-base gap-1.5 shrink-0"
        >
          <span>VOLTAR</span>
          <Show when={effectiveMode() !== "mobile"}>
            <small class="px-1.5 bg-black/50 border border-slate-600 font-mono text-amber-300 leading-tight">
              {backKey()}
            </small>
          </Show>
        </button>
      </div>

      <div class="flex-1 min-h-0 flex flex-col sm:grid sm:grid-cols-12 gap-2 sm:gap-2.5 overflow-hidden">
        <div class="flex-1 sm:col-span-7 subtle-scroll overflow-y-auto grid grid-cols-3 lg:grid-cols-4 gap-1.5 pr-1 content-start min-h-0">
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
                  class="p-1.5 border text-left transition-colors cursor-pointer bg-[#0b0e16]"
                  classList={{
                    "border-amber-400 bg-amber-400/15": selected(),
                    "border-slate-700/90 hover:border-slate-400": !selected(),
                  }}
                >
                  <div
                    class="w-full aspect-square border mb-1"
                    classList={{
                      "border-amber-400": selected(),
                      "border-slate-700": !selected(),
                    }}
                    style={getPortraitBgStyle(opp.id)}
                  />
                  <div
                    class="font-display text-base font-black uppercase truncate leading-tight"
                    classList={{
                      "text-amber-300": selected(),
                      "text-slate-100": !selected(),
                    }}
                  >
                    {opp.shortName}
                  </div>
                  <small class="block font-mono text-slate-400 truncate">CAP.{ch.number}</small>
                </button>
              );
            }}
          </For>
        </div>

        <div class="shrink-0 sm:col-span-5 flex flex-col gap-1.5 sm:gap-2 min-h-0">
          <div class="hidden sm:block flex-1 min-h-0">
            <FighterDossierCard
              opponent={selectedOpp()}
              codeLabel={`CAP.${selectedChapter().number} • ${selectedChapter().title.toUpperCase()}`}
              active={ui().phase === "menu" && ui().menuScreen === "quick"}
              showKeyHints={effectiveMode() === "desktop"}
            />
          </div>

          <div class="bg-[#090b10] border border-slate-700/90 p-1.5 space-y-1.5 shrink-0">
            <div class="grid grid-cols-2 gap-1">
              <For each={PLAYER_ROSTER}>
                {(fighter) => {
                  const locked = () => fighter.id === "pedro_evil" && !ui().evilPedroUnlocked;
                  const selected = () => ui().selectedPlayer === fighter.id;
                  return (
                    <button
                      type="button"
                      title={locked() ? (fighter.unlockHint ?? "") : fighter.title}
                      onClick={() => handleSelectPlayer(fighter.id)}
                      class="flex items-center gap-1.5 p-1 border text-left transition-colors cursor-pointer min-w-0"
                      classList={{
                        "bg-amber-400/15 border-amber-400":
                          selected() && fighter.id === "pedro_evil",
                        "bg-cyan-400/15 border-cyan-400": selected() && fighter.id === "pedro",
                        "bg-[#0d111a] border-slate-700 hover:border-slate-500":
                          !selected() && !locked(),
                        "bg-[#0b0e16] border-slate-800 opacity-70": locked(),
                      }}
                    >
                      <div
                        class="w-6 h-6 border border-slate-600 shrink-0"
                        classList={{ grayscale: locked() }}
                        style={getPortraitBgStyle(fighter.id)}
                      />
                      <span class="font-display text-sm font-black uppercase truncate text-slate-100">
                        {locked() ? "🔒 " : ""}
                        {fighter.shortName}
                      </span>
                    </button>
                  );
                }}
              </For>
            </div>

            <div class="flex items-center justify-between gap-1 bg-[#0d111a] border border-slate-700/80 px-1 py-0.5">
              <button
                type="button"
                aria-label="Dificuldade anterior"
                onClick={() => props.controller.cycleSettingsTab(-1)}
                class="px-1.5 py-0.5 text-sm font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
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
                        onClick={() => props.controller.setQuickDifficulty(opt.value)}
                        class="arcade-tab px-1.5 py-0.5 text-sm"
                        classList={{ "is-active": ui().quickDifficulty === opt.value }}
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
                class="px-1.5 py-0.5 text-sm font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
              >
                {nextKey()}
              </button>
            </div>

            <Show
              when={(unlockNotice() && !ui().evilPedroUnlocked) || ui().quickDifficulty === "hard"}
            >
              <small
                class="block font-mono text-center truncate"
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
              class="arcade-btn-frame arcade-btn-primary is-focused w-full py-1.5 px-3 text-base justify-between whitespace-nowrap"
            >
              <span class="truncate">▶ LUTAR ({selectedOpp().shortName})</span>
              <Show when={effectiveMode() !== "mobile"}>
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

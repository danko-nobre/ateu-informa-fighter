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

interface QuickMatchPanelProps {
  controller: GameController;
}

export function QuickMatchPanel(props: QuickMatchPanelProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const [unlockNotice, setUnlockNotice] = createSignal(false);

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
          <span class="font-display text-xs sm:text-base font-black uppercase text-white truncate">
            <span class="text-cyan-300">{selectedP1().shortName}</span>
            <span class="text-amber-400 mx-1.5">VS</span>
            <span class="text-red-400">{selectedOpp().shortName}</span>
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

      <div class="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 short-landscape:gap-1.5 overflow-hidden">
        <div class="flex flex-col gap-1.5 min-h-0 border border-cyan-500/40 bg-[#090d16] p-1.5 sm:p-2">
          <div class="flex items-center justify-between gap-2 border-b border-cyan-500/30 pb-1 shrink-0">
            <div class="flex items-center gap-2 min-w-0">
              <span class="px-1.5 py-0.5 bg-cyan-400 text-black font-display font-black text-xs uppercase shrink-0">
                P1
              </span>
              <span class="font-display text-xs sm:text-sm font-black uppercase text-cyan-300 truncate">
                {selectedP1().shortName}
              </span>
            </div>
            <small class="font-mono text-cyan-200/80 text-[11px] shrink-0">
              {selectedP1().playableHp} HP
            </small>
          </div>

          <div class="flex-1 subtle-scroll overflow-y-auto grid grid-cols-4 sm:grid-cols-3 lg:grid-cols-4 gap-1 sm:gap-1.5 pr-0.5 content-start min-h-0">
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
                    class="p-1 border text-left transition-colors cursor-pointer bg-[#0b0e16]"
                    classList={{
                      "border-cyan-400 bg-cyan-400/20 shadow-[0_0_10px_rgba(34,211,238,0.28)]":
                        selected() && !locked(),
                      "border-slate-700/90 hover:border-cyan-400/60": !selected() && !locked(),
                      "border-slate-800 opacity-60": locked(),
                    }}
                  >
                    <div
                      class="w-full aspect-square border mb-0.5"
                      classList={{
                        "border-cyan-400": selected() && !locked(),
                        "border-slate-700": !selected() || locked(),
                        grayscale: locked(),
                      }}
                      style={getPortraitBgStyle(fighterId)}
                    />
                    <div
                      class="font-display text-[11px] sm:text-xs font-black uppercase truncate leading-tight"
                      classList={{
                        "text-cyan-300": selected() && !locked(),
                        "text-slate-100": !selected() || locked(),
                      }}
                    >
                      {locked() ? "🔒 EVIL" : profile.shortName}
                    </div>
                  </button>
                );
              }}
            </For>
          </div>
        </div>

        <div class="flex flex-col gap-1.5 min-h-0 border border-red-500/40 bg-[#120b0e] p-1.5 sm:p-2">
          <div class="flex items-center justify-between gap-2 border-b border-red-500/30 pb-1 shrink-0">
            <div class="flex items-center gap-2 min-w-0">
              <span class="px-1.5 py-0.5 bg-red-500 text-white font-display font-black text-xs uppercase shrink-0">
                P2
              </span>
              <span class="font-display text-xs sm:text-sm font-black uppercase text-red-300 truncate">
                {selectedOpp().shortName}
              </span>
            </div>
            <small class="font-mono text-amber-300/90 text-[11px] shrink-0">
              CAP.{selectedChapter().number} • {selectedOpp().hp} HP
            </small>
          </div>

          <div class="flex-1 subtle-scroll overflow-y-auto grid grid-cols-4 sm:grid-cols-3 lg:grid-cols-4 gap-1 sm:gap-1.5 pr-0.5 content-start min-h-0">
            <For each={OPPONENTS}>
              {(opp, idx) => {
                const selected = () => ui().selectedOppIndex === idx();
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
                    class="p-1 border text-left transition-colors cursor-pointer bg-[#0b0e16]"
                    classList={{
                      "border-red-400 bg-red-500/20 shadow-[0_0_10px_rgba(248,113,113,0.28)]":
                        selected(),
                      "border-slate-700/90 hover:border-red-400/60": !selected(),
                    }}
                  >
                    <div
                      class="w-full aspect-square border mb-0.5"
                      classList={{
                        "border-red-400": selected(),
                        "border-slate-700": !selected(),
                      }}
                      style={getPortraitBgStyle(opp.id)}
                    />
                    <div
                      class="font-display text-[11px] sm:text-xs font-black uppercase truncate leading-tight"
                      classList={{
                        "text-red-300": selected(),
                        "text-slate-100": !selected(),
                      }}
                    >
                      {opp.shortName}
                    </div>
                  </button>
                );
              }}
            </For>
          </div>
        </div>
      </div>

      <div class="bg-[#090b10] border border-slate-700/90 p-1.5 sm:p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 sm:gap-2 shrink-0">
        <div class="flex items-center justify-between gap-1 bg-[#0d111a] border border-slate-700/80 px-1 py-0.5 sm:flex-1">
          <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
            <button
              type="button"
              aria-label="Dificuldade anterior"
              onClick={() => props.controller.cycleSettingsTab(-1)}
              class="px-1.5 py-0.5 text-xs sm:text-sm font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer shrink-0"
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
              class="px-1.5 py-0.5 text-xs sm:text-sm font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer shrink-0"
            >
              {nextKey()}
            </button>
          </Show>
        </div>

        <Show when={(unlockNotice() && !ui().evilPedroUnlocked) || ui().quickDifficulty === "hard"}>
          <small
            class="block font-mono text-center truncate text-xs"
            classList={{
              "text-amber-300": unlockNotice() && !ui().evilPedroUnlocked,
              "text-red-400 font-bold":
                !(unlockNotice() && !ui().evilPedroUnlocked) && ui().quickDifficulty === "hard",
            }}
          >
            {unlockNotice() && !ui().evilPedroUnlocked
              ? "🔒 Zere no Hardcore para liberar Pedro Evil"
              : "⚠ Interferências do Grande Líder ativas"}
          </small>
        </Show>

        <button
          id="startQuickBtn"
          type="button"
          onClick={() => props.controller.startQuickMatch(ui().selectedOppIndex)}
          class="arcade-btn-frame arcade-btn-primary is-focused sm:min-w-[260px] py-2 sm:py-1.5 px-3 text-sm sm:text-base justify-between whitespace-nowrap"
        >
          <span class="truncate">
            ▶ LUTAR ({selectedP1().shortName} vs {selectedOpp().shortName})
          </span>
          <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
            <small class="px-1.5 bg-black/30 border border-black/40 font-mono leading-tight">
              {confirmKey()}
            </small>
          </Show>
        </button>
      </div>
    </div>
  );
}

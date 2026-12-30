import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import {
  getChapterForOpponent,
  getOpponentByIndex,
  OPPONENTS,
  PLAYER_ROSTER,
} from "../../game/roster";
import type { TrainingDummyMode } from "../../game/types";
import { getPortraitBgStyle } from "../../platform/assets";
import { FighterDossierCard } from "./FighterDossierCard";

interface TrainingPanelProps {
  controller: GameController;
}

const DUMMY_MODE_OPTIONS: readonly { readonly value: TrainingDummyMode; readonly label: string }[] =
  [
    { value: "stand", label: "Parado" },
    { value: "guard", label: "Defesa" },
    { value: "crouch_guard", label: "Abaixado" },
    { value: "jump", label: "Pulando" },
  ];

export function TrainingPanel(props: TrainingPanelProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const [mobileView, setMobileView] = createSignal<"roster" | "dossier">("roster");

  const selectedOpp = createMemo(() => getOpponentByIndex(ui().selectedOppIndex));
  const selectedChapter = createMemo(() => getChapterForOpponent(selectedOpp().id));

  const prevKey = () => (effectiveMode() === "gamepad" ? "L1" : "Q");
  const nextKey = () => (effectiveMode() === "gamepad" ? "R1" : "E");
  const confirmKey = () => (effectiveMode() === "gamepad" ? "A" : "ENTER");
  const backKey = () => (effectiveMode() === "gamepad" ? "B" : "ESC");

  return (
    <div
      id="trainingPanel"
      class="menu-screen-enter arcade-panel arcade-panel-accent w-full max-w-5xl flex-1 min-h-0 p-2 sm:p-3 short-landscape:p-1.5 flex flex-col gap-2 short-landscape:gap-1.5"
    >
      <div class="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1.5 short-landscape:pb-1 shrink-0">
        <div class="flex items-center gap-2 min-w-0">
          <small class="px-2 py-0.5 bg-slate-100/15 border border-slate-200 text-slate-100 font-display font-black uppercase tracking-widest shrink-0 text-xs sm:text-sm">
            SALA DE TESTES
          </small>
          <span class="font-display text-sm sm:text-base font-black uppercase text-white truncate">
            ESCOLHA O LUTADOR E O ESPANTALHO
          </span>
        </div>
        <button
          id="trainingBackBtn"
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
          ESPANTALHOS
        </button>
        <button
          type="button"
          onClick={() => setMobileView("dossier")}
          class="arcade-tab py-1 text-xs truncate px-1"
          classList={{ "is-active": mobileView() === "dossier" }}
        >
          ALVO · {selectedOpp().shortName}
        </button>
      </div>

      <div class="flex-1 min-h-0 flex flex-col sm:grid sm:grid-cols-12 gap-2 sm:gap-2.5 short-landscape:gap-1.5 overflow-hidden">
        <div
          class="flex-1 sm:col-span-7 short-landscape:col-span-7 subtle-scroll overflow-y-auto grid grid-cols-3 lg:grid-cols-4 short-landscape:grid-cols-4 gap-1.5 pr-1 content-start min-h-0"
          classList={{ "hidden sm:grid": mobileView() !== "roster" }}
        >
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
              codeLabel={`ESPANTALHO • CAP.${selectedChapter().number}`}
              active={ui().phase === "menu" && ui().menuScreen === "training"}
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
              <small class="block font-mono text-slate-300 text-[11px] truncate">
                ESPANTALHO • {selectedOpp().hp} HP
              </small>
            </div>
          </div>

          <div class="bg-[#090b10] border border-slate-700/90 p-1.5 space-y-1.5 short-landscape:space-y-1 shrink-0">
            <div class="grid grid-cols-2 gap-1">
              <For each={PLAYER_ROSTER}>
                {(fighter) => {
                  const selected = () => ui().selectedPlayer === fighter.id;
                  return (
                    <button
                      type="button"
                      title={fighter.title}
                      onClick={() => props.controller.setTrainingPlayer(fighter.id)}
                      class="flex items-center gap-1.5 p-1 border text-left transition-colors cursor-pointer min-w-0"
                      classList={{
                        "bg-amber-400/15 border-amber-400":
                          selected() && fighter.id === "pedro_evil",
                        "bg-cyan-400/15 border-cyan-400": selected() && fighter.id === "pedro",
                        "bg-[#0d111a] border-slate-700 hover:border-slate-500": !selected(),
                      }}
                    >
                      <div
                        class="w-6 h-6 border border-slate-600 shrink-0"
                        style={getPortraitBgStyle(fighter.id)}
                      />
                      <span class="font-display text-xs sm:text-sm font-black uppercase truncate text-slate-100">
                        {fighter.shortName}
                      </span>
                    </button>
                  );
                }}
              </For>
            </div>

            <div class="flex items-center justify-between gap-1 bg-[#0d111a] border border-slate-700/80 px-1 py-0.5">
              <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                <button
                  type="button"
                  aria-label="Comportamento anterior do espantalho"
                  onClick={() => props.controller.cycleTrainingDummyMode(-1)}
                  class="px-1.5 py-0.5 text-sm font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer shrink-0"
                >
                  {prevKey()}
                </button>
              </Show>
              <div class="grid grid-cols-4 gap-0.5 flex-1 min-w-0">
                <For each={DUMMY_MODE_OPTIONS}>
                  {(opt) => (
                    <button
                      type="button"
                      onClick={() => props.controller.setTrainingDummyMode(opt.value)}
                      class="arcade-tab px-1 py-1 sm:py-0.5 text-xs truncate"
                      classList={{ "is-active": ui().trainingDummyMode === opt.value }}
                    >
                      {opt.label}
                    </button>
                  )}
                </For>
              </div>
              <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                <button
                  type="button"
                  aria-label="Próximo comportamento do espantalho"
                  onClick={() => props.controller.cycleTrainingDummyMode(1)}
                  class="px-1.5 py-0.5 text-sm font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer shrink-0"
                >
                  {nextKey()}
                </button>
              </Show>
            </div>

            <button
              id="startTrainingFightBtn"
              type="button"
              onClick={() => props.controller.startTrainingMode(ui().selectedOppIndex)}
              class="arcade-btn-frame arcade-btn-primary is-focused w-full py-2 sm:py-1.5 short-landscape:py-1.5 px-3 text-sm sm:text-base justify-between whitespace-nowrap"
            >
              <span class="truncate">▶ TREINAR ({selectedOpp().shortName})</span>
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

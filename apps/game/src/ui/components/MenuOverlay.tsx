import { createMemo, For, Match, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { APP_VERSION, DIFFICULTY_OPTIONS } from "../../game/constants";
import { getChapterForOpponent, getOpponentByIndex, OPPONENTS } from "../../game/roster";
import { assetUrl } from "../../platform/asset-url";
import { getPortraitBgStyle } from "../../platform/assets";
import { getControlHints } from "../controls-data";
import { FighterDossierCard } from "./FighterDossierCard";
import { ControlHintPill } from "./Keycap";
import { SettingsPanel } from "./SettingsPanel";

interface MenuOverlayProps {
  controller: GameController;
}

export function MenuOverlay(props: MenuOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const hints = () => getControlHints(effectiveMode());

  const selectedOpp = createMemo(() => getOpponentByIndex(ui().selectedOppIndex));
  const selectedChapter = createMemo(() => getChapterForOpponent(selectedOpp().id));

  const navLegend = () =>
    effectiveMode() === "gamepad"
      ? "D-Pad Navegar • A Confirmar • B Voltar • L1/R1 Abas"
      : "↑↓←→ Navegar • Enter Confirmar • Esc Voltar • Q/E Abas";

  return (
    <div
      id="menuOverlay"
      class="absolute inset-0 z-20 bg-[#090b10]/[0.94] flex flex-col items-center p-3 sm:p-4 text-white overflow-y-auto subtle-scroll"
      style={{
        "background-image":
          "repeating-linear-gradient(-35deg, rgba(250,204,21,0.025) 0 12px, transparent 12px 28px), radial-gradient(ellipse at 50% 30%, rgba(23,31,48,0.86) 0%, rgba(9,11,16,0.92) 75%)",
      }}
      classList={{ hidden: ui().phase !== "menu" }}
    >
      <div class="w-full flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-slate-400 select-none shrink-0">
        <span class="inline-flex items-center gap-1.5">
          <span class="w-2 h-2 bg-red-500 live-dot" />
          ARCADE EDITION
        </span>
        <span>v{APP_VERSION}</span>
      </div>

      <div class="flex justify-center pt-1 pb-2 shrink-0">
        <img
          src={assetUrl("/logo.png?v=7")}
          id="menuLogo"
          alt="Ateu Informa Fighter II"
          class="h-12 sm:h-16 w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.95)] select-none"
        />
      </div>

      <div class="w-full flex-1 min-h-0 flex flex-col items-center justify-start pt-1 sm:pt-2">
        <Switch>
          <Match when={ui().menuScreen === "root"}>
            <div class="w-full max-w-xs flex flex-col gap-2">
              <button
                id="menuPlayBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(0)}
                onClick={() => props.controller.setMenuScreen("play")}
                class="arcade-btn-frame w-full py-2.5 px-5 justify-between text-base"
                classList={{ "is-focused": ui().menuFocusIndex === 0 }}
              >
                <span class="inline-flex items-center gap-2.5">
                  <span class="w-3 text-xs">{ui().menuFocusIndex === 0 ? "▶" : ""}</span>
                  JOGAR
                </span>
                <span class="text-[10px] font-mono opacity-75">3 MODOS</span>
              </button>

              <button
                id="menuSettingsBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
                onClick={() => props.controller.setMenuScreen("settings")}
                class="arcade-btn-frame w-full py-2.5 px-5 justify-between text-base"
                classList={{ "is-focused": ui().menuFocusIndex === 1 }}
              >
                <span class="inline-flex items-center gap-2.5">
                  <span class="w-3 text-xs">{ui().menuFocusIndex === 1 ? "▶" : ""}</span>
                  CONFIGURAR
                </span>
                <span class="text-[10px] font-mono opacity-75">SOM • CONTROLE</span>
              </button>
            </div>
          </Match>

          <Match when={ui().menuScreen === "play"}>
            <div class="arcade-panel arcade-panel-accent w-full max-w-md p-3.5 sm:p-4 flex flex-col gap-2">
              <div class="flex items-center justify-between border-b border-slate-700/70 pb-1.5 mb-0.5">
                <span class="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-amber-400">
                  SELECIONE O MODO DE JOGO
                </span>
                <span class="text-[10px] font-mono text-slate-400">1P ARCADE</span>
              </div>

              <button
                id="startArcadeBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(0)}
                onClick={() => props.controller.openArcadeTower(0, 0)}
                class="arcade-btn-frame w-full py-2.5 px-4 justify-between text-sm sm:text-base"
                classList={{ "is-focused": ui().menuFocusIndex === 0 }}
              >
                <span class="inline-flex items-center gap-2">
                  <span class="w-3 text-xs">{ui().menuFocusIndex === 0 ? "▶" : ""}</span>
                  MODO ARCADE
                </span>
                <span class="text-[10px] font-mono opacity-80">4 CAPÍTULOS • 1v1</span>
              </button>

              <button
                id="startBrawlerBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
                onClick={() => props.controller.openBrawlerMode()}
                class="arcade-btn-frame w-full py-2.5 px-4 justify-between text-sm sm:text-base"
                classList={{ "is-focused": ui().menuFocusIndex === 1 }}
              >
                <span class="inline-flex items-center gap-2">
                  <span class="w-3 text-xs">{ui().menuFocusIndex === 1 ? "▶" : ""}</span>
                  BRIGA DE RUA — VALE DO NILO
                </span>
                <span class="text-[10px] font-mono opacity-80">BEAT 'EM UP</span>
              </button>

              <button
                id="openQuickSelectBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(2)}
                onClick={() => props.controller.setMenuScreen("quick_select")}
                class="arcade-btn-frame w-full py-2.5 px-4 justify-between text-sm sm:text-base"
                classList={{ "is-focused": ui().menuFocusIndex === 2 }}
              >
                <span class="inline-flex items-center gap-2">
                  <span class="w-3 text-xs">{ui().menuFocusIndex === 2 ? "▶" : ""}</span>
                  LUTA RÁPIDA
                </span>
                <span class="text-[10px] font-mono opacity-80">VERSUS DIRETO</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(3)}
                onClick={() => props.controller.backMenu()}
                class="arcade-btn-frame w-full py-1.5 px-4 justify-center text-xs mt-0.5"
                classList={{ "is-focused": ui().menuFocusIndex === 3 }}
              >
                {ui().menuFocusIndex === 3 ? "▶ " : ""}VOLTAR
              </button>
            </div>
          </Match>

          <Match when={ui().menuScreen === "quick_select"}>
            <div class="w-full max-w-5xl flex-1 min-h-0 flex flex-col md:flex-row gap-2.5 pb-1">
              <div class="arcade-panel arcade-panel-accent flex-1 min-h-0 p-2.5 sm:p-3 flex flex-col gap-2">
                <div class="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-1.5 flex-wrap">
                  <span class="font-display text-xs sm:text-sm font-black uppercase tracking-[0.16em] text-amber-400">
                    SELEÇÃO DE DESAFIANTE
                  </span>
                  <div class="flex items-center gap-1">
                    <span class="text-[9px] font-mono text-slate-400 uppercase hidden sm:inline">
                      DIFICULDADE
                    </span>
                    <button
                      type="button"
                      aria-label="Dificuldade anterior"
                      onClick={() => props.controller.cycleSettingsTab(-1)}
                      class="px-1 py-0.5 text-[9px] font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
                    >
                      {effectiveMode() === "gamepad" ? "L1" : "Q"}
                    </button>
                    <For each={DIFFICULTY_OPTIONS}>
                      {(opt) => (
                        <button
                          type="button"
                          onClick={() => props.controller.setDifficulty(opt.value)}
                          class="arcade-tab px-1.5 py-0.5 text-[9px]"
                          classList={{ "is-active": ui().difficulty === opt.value }}
                        >
                          {opt.label.replace("Dificuldade: ", "")}
                        </button>
                      )}
                    </For>
                    <button
                      type="button"
                      aria-label="Próxima dificuldade"
                      onClick={() => props.controller.cycleSettingsTab(1)}
                      class="px-1 py-0.5 text-[9px] font-mono font-black bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
                    >
                      {effectiveMode() === "gamepad" ? "R1" : "E"}
                    </button>
                  </div>
                </div>

                <div
                  id="opponentGrid"
                  class="grid grid-cols-3 sm:grid-cols-4 gap-1.5 flex-1 min-h-0 overflow-y-auto subtle-scroll pr-0.5"
                >
                  <For each={OPPONENTS}>
                    {(opp, idx) => (
                      <button
                        type="button"
                        onClick={() => props.controller.selectOpponent(idx())}
                        class="p-1.5 border text-center transition-colors cursor-pointer flex flex-col items-center justify-center"
                        classList={{
                          "border-amber-400 bg-amber-400/20 text-amber-200":
                            ui().selectedOppIndex === idx(),
                          "border-slate-700/90 bg-[#0d111a] text-slate-300 hover:border-slate-400 hover:bg-[#171e2e]":
                            ui().selectedOppIndex !== idx(),
                        }}
                      >
                        <div class="w-10 h-10 sm:w-12 sm:h-12 mb-1 bg-black/65 border border-slate-700 overflow-hidden shrink-0">
                          <div class="w-full h-full" style={getPortraitBgStyle(opp.id)} />
                        </div>
                        <div class="font-display text-[9.5px] font-extrabold uppercase tracking-wide truncate w-full">
                          {opp.shortName}
                        </div>
                      </button>
                    )}
                  </For>
                </div>

                <div class="hidden sm:flex items-center justify-between text-[9.5px] font-mono text-slate-400 pt-0.5">
                  <span>
                    CAP. {selectedChapter().number} • {selectedChapter().title.toUpperCase()}
                  </span>
                  <span>
                    {effectiveMode() === "gamepad"
                      ? "D-Pad Escolher • L1/R1 Dificuldade • A Lutar • B Voltar"
                      : "↑↓←→ Escolher • 1/2/3 Abas • Q/E Dificuldade • Enter Lutar"}
                  </span>
                </div>
              </div>

              <div class="w-full md:w-[34%] lg:w-[33%] shrink-0 min-h-0">
                <FighterDossierCard
                  opponent={selectedOpp()}
                  active={ui().phase === "menu" && ui().menuScreen === "quick_select"}
                  showKeyHints={effectiveMode() === "desktop"}
                  footerSlot={
                    <div class="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => props.controller.backMenu()}
                        class="arcade-btn-frame px-3 py-2 text-[11px]"
                      >
                        VOLTAR
                      </button>
                      <button
                        id="startQuickBtn"
                        type="button"
                        onClick={() => props.controller.startQuickMatch()}
                        class="arcade-btn-frame arcade-btn-primary is-focused flex-1 py-2 text-xs sm:text-sm"
                      >
                        ▶ LUTAR!
                      </button>
                    </div>
                  }
                />
              </div>
            </div>
          </Match>

          <Match when={ui().menuScreen === "settings"}>
            <SettingsPanel controller={props.controller} />
          </Match>
        </Switch>
      </div>

      <div
        id="kbGuideRow"
        class="w-full max-w-3xl flex flex-col items-center gap-1 text-center pt-2 shrink-0"
        classList={{
          hidden:
            (effectiveMode() === "mobile" && ui().isShortViewport) ||
            ui().menuScreen === "quick_select" ||
            ui().menuScreen === "settings",
        }}
      >
        <div class="flex items-center justify-center gap-x-3 gap-y-1 flex-wrap">
          <For each={hints().move}>{(item) => <ControlHintPill item={item} compact />}</For>
          <span class="text-slate-600 hidden sm:inline">|</span>
          <For each={hints().actions}>
            {(item) => <ControlHintPill item={item} highlight={Boolean(item.isSuper)} compact />}
          </For>
        </div>
        <div class="text-[10px] font-mono text-slate-400">{navLegend()}</div>
      </div>
    </div>
  );
}

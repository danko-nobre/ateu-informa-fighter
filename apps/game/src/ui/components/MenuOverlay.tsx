import { For, Match, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { APP_VERSION } from "../../game/constants";
import { assetUrl } from "../../platform/asset-url";
import { getControlHints } from "../controls-data";
import { ControlHintPill } from "./Keycap";
import { SettingsPanel } from "./SettingsPanel";

interface MenuOverlayProps {
  controller: GameController;
}

export function MenuOverlay(props: MenuOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const hints = () => getControlHints(effectiveMode());

  const backKey = () => (effectiveMode() === "gamepad" ? "B" : "ESC");

  return (
    <div
      id="menuOverlay"
      class="absolute inset-0 z-20 bg-[#090b10]/[0.94] flex flex-col items-center p-2 sm:p-4 text-white overflow-y-auto subtle-scroll"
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

      <div class="flex justify-center pt-0.5 pb-1 sm:pt-1 sm:pb-2 shrink-0">
        <img
          src={assetUrl("/logo.png?v=7")}
          id="menuLogo"
          alt="Ateu Informa Fighter II"
          class="h-8 sm:h-16 w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.95)] select-none"
        />
      </div>

      <div class="w-full flex-1 flex flex-col items-center justify-center sm:justify-start pt-0.5 sm:pt-2">
        <Switch>
          <Match when={ui().menuScreen === "root"}>
            <div class="w-full max-w-[270px] sm:max-w-xs flex flex-col gap-1.5 sm:gap-2">
              <button
                id="menuPlayBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(0)}
                onClick={() => props.controller.setMenuScreen("play")}
                class="arcade-btn-frame w-full py-1.5 sm:py-2.5 px-3.5 sm:px-5 justify-between text-xs sm:text-base"
                classList={{ "is-focused": ui().menuFocusIndex === 0 }}
              >
                <span class="inline-flex items-center gap-2 sm:gap-2.5">
                  <span class="w-3 text-[10px] sm:text-xs">
                    {ui().menuFocusIndex === 0 ? "▶" : ""}
                  </span>
                  JOGAR
                </span>
                <span class="text-[9px] sm:text-[10px] font-mono opacity-75">2 MODOS</span>
              </button>

              <button
                id="menuSettingsBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
                onClick={() => props.controller.setMenuScreen("settings")}
                class="arcade-btn-frame w-full py-1.5 sm:py-2.5 px-3.5 sm:px-5 justify-between text-xs sm:text-base"
                classList={{ "is-focused": ui().menuFocusIndex === 1 }}
              >
                <span class="inline-flex items-center gap-2 sm:gap-2.5">
                  <span class="w-3 text-[10px] sm:text-xs">
                    {ui().menuFocusIndex === 1 ? "▶" : ""}
                  </span>
                  CONFIGURAR
                </span>
                <span class="text-[9px] sm:text-[10px] font-mono opacity-75">SOM • CONTROLE</span>
              </button>
            </div>
          </Match>

          <Match when={ui().menuScreen === "play"}>
            <div class="arcade-panel arcade-panel-accent w-full max-w-md p-2 sm:p-4 flex flex-col gap-1.5 sm:gap-2">
              <div class="hidden sm:flex items-center justify-between border-b border-slate-700/70 pb-1.5 mb-0.5">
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
                class="arcade-btn-frame w-full py-1.5 sm:py-2.5 px-3 sm:px-4 justify-between text-xs sm:text-base"
                classList={{ "is-focused": ui().menuFocusIndex === 0 }}
              >
                <span class="inline-flex items-center gap-1.5 sm:gap-2">
                  <span class="w-3 text-[10px] sm:text-xs">
                    {ui().menuFocusIndex === 0 ? "▶" : ""}
                  </span>
                  MODO LUTA (1v1)
                </span>
                <span class="text-[9px] sm:text-[10px] font-mono opacity-80">ARCADE • RÁPIDA</span>
              </button>

              <button
                id="startBrawlerBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
                onClick={() => props.controller.openBrawlerMode()}
                class="arcade-btn-frame w-full py-1.5 sm:py-2.5 px-3 sm:px-4 justify-between text-xs sm:text-base"
                classList={{ "is-focused": ui().menuFocusIndex === 1 }}
              >
                <span class="inline-flex items-center gap-1.5 sm:gap-2">
                  <span class="w-3 text-[10px] sm:text-xs">
                    {ui().menuFocusIndex === 1 ? "▶" : ""}
                  </span>
                  BRIGA DE RUA — VALE DO NILO
                </span>
                <span class="text-[9px] sm:text-[10px] font-mono opacity-80">BEAT 'EM UP</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(2)}
                onClick={() => props.controller.backMenu()}
                class="arcade-btn-frame w-full py-1 sm:py-1.5 px-3 sm:px-4 justify-center gap-2 text-[11px] sm:text-xs mt-0.5"
                classList={{ "is-focused": ui().menuFocusIndex === 2 }}
              >
                <span>{ui().menuFocusIndex === 2 ? "▶ " : ""}VOLTAR</span>
                <span class="hidden sm:inline px-1 py-0.2 bg-black/50 border border-slate-600 font-mono text-[9px] text-amber-300">
                  {backKey()}
                </span>
              </button>
            </div>
          </Match>

          <Match when={ui().menuScreen === "settings"}>
            <SettingsPanel controller={props.controller} />
          </Match>
        </Switch>
      </div>

      <div
        id="kbGuideRow"
        class="hidden sm:flex w-full max-w-3xl flex-col items-center gap-1 text-center pt-2 shrink-0"
        classList={{
          "!hidden": effectiveMode() === "mobile" || ui().menuScreen === "settings",
        }}
      >
        <div class="flex items-center justify-center gap-x-3 gap-y-1 flex-wrap">
          <For each={hints().move}>{(item) => <ControlHintPill item={item} compact />}</For>
          <span class="text-slate-600 hidden sm:inline">|</span>
          <For each={hints().actions}>
            {(item) => <ControlHintPill item={item} highlight={Boolean(item.isSuper)} compact />}
          </For>
        </div>
      </div>
    </div>
  );
}

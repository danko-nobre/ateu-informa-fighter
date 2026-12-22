import { For, Match, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { APP_VERSION } from "../../game/constants";
import { OPPONENTS } from "../../game/roster";
import { assetUrl } from "../../platform/asset-url";
import { SPRITE_META } from "../../platform/assets";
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

  const navLegend = () =>
    effectiveMode() === "gamepad"
      ? "D-Pad Navegar • A Confirmar • B Voltar • L1/R1 Abas"
      : "↑↓←→ Navegar • Enter Confirmar • Esc Voltar";

  return (
    <div
      id="menuOverlay"
      class="absolute inset-0 z-20 bg-black/[0.78] backdrop-blur-[2px] flex flex-col items-center justify-between p-3 sm:p-5 text-white overflow-y-auto"
      classList={{ hidden: ui().phase !== "menu" }}
    >
      <span class="absolute top-2.5 right-3 text-[11px] font-mono font-bold text-white/50 select-none">
        v{APP_VERSION}
      </span>

      <div class="flex justify-center pt-0.5">
        <img
          src={assetUrl("/logo.png?v=7")}
          id="menuLogo"
          alt="Ateu Informa Fighter II"
          class="h-16 sm:h-28 w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)] select-none"
        />
      </div>

      <div class="w-full flex flex-col items-center justify-center my-2">
        <Switch>
          <Match when={ui().menuScreen === "root"}>
            <div class="w-full max-w-xs flex flex-col gap-2.5">
              <button
                id="menuPlayBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(0)}
                onClick={() => props.controller.setMenuScreen("play")}
                class="w-full py-2.5 px-6 rounded-lg font-black text-sm tracking-wide transition cursor-pointer"
                classList={{
                  "bg-amber-400 text-neutral-950 shadow-[0_3px_0_#92400e] ring-2 ring-amber-200":
                    ui().menuFocusIndex === 0,
                  "bg-neutral-900/90 text-white border border-neutral-600 hover:bg-neutral-800":
                    ui().menuFocusIndex !== 0,
                }}
              >
                JOGAR
              </button>

              <button
                id="menuSettingsBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
                onClick={() => props.controller.setMenuScreen("settings")}
                class="w-full py-2.5 px-6 rounded-lg font-bold text-sm tracking-wide transition cursor-pointer"
                classList={{
                  "bg-amber-400 text-neutral-950 shadow-[0_3px_0_#92400e] ring-2 ring-amber-200":
                    ui().menuFocusIndex === 1,
                  "bg-neutral-900/90 text-white border border-neutral-600 hover:bg-neutral-800":
                    ui().menuFocusIndex !== 1,
                }}
              >
                CONFIGURAR
              </button>
            </div>
          </Match>

          <Match when={ui().menuScreen === "play"}>
            <div class="w-full max-w-sm bg-neutral-950/85 border border-white/15 rounded-xl p-4 flex flex-col gap-2.5">
              <div class="text-center text-[10px] font-black uppercase tracking-[0.22em] text-amber-400">
                Escolha o Modo
              </div>
              <button
                id="startArcadeBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(0)}
                onClick={() => props.controller.openArcadeTower(0)}
                class="w-full py-2.5 px-5 rounded-lg font-black text-sm tracking-wide transition cursor-pointer"
                classList={{
                  "bg-amber-400 text-neutral-950 shadow-[0_3px_0_#92400e] ring-2 ring-amber-200":
                    ui().menuFocusIndex === 0,
                  "bg-neutral-900 text-white border border-neutral-700 hover:bg-neutral-800":
                    ui().menuFocusIndex !== 0,
                }}
              >
                MODO ARCADE (CAPÍTULOS)
              </button>

              <button
                id="startBrawlerBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
                onClick={() => props.controller.openBrawlerMode()}
                class="w-full py-2.5 px-5 rounded-lg font-black text-sm tracking-wide transition cursor-pointer"
                classList={{
                  "bg-amber-400 text-neutral-950 shadow-[0_3px_0_#92400e] ring-2 ring-amber-200":
                    ui().menuFocusIndex === 1,
                  "bg-neutral-900 text-white border border-neutral-700 hover:bg-neutral-800":
                    ui().menuFocusIndex !== 1,
                }}
              >
                BRIGA DE RUA — VALE DO NILO
              </button>

              <button
                id="openQuickSelectBtn"
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(2)}
                onClick={() => props.controller.setMenuScreen("quick_select")}
                class="w-full py-2.5 px-5 rounded-lg font-bold text-sm tracking-wide transition cursor-pointer"
                classList={{
                  "bg-amber-400 text-neutral-950 shadow-[0_3px_0_#92400e] ring-2 ring-amber-200":
                    ui().menuFocusIndex === 2,
                  "bg-neutral-900 text-white border border-neutral-700 hover:bg-neutral-800":
                    ui().menuFocusIndex !== 2,
                }}
              >
                LUTA RÁPIDA
              </button>

              <button
                type="button"
                onMouseEnter={() => props.controller.setMenuFocusIndex(3)}
                onClick={() => props.controller.backMenu()}
                class="w-full py-1.5 px-4 rounded-lg text-xs font-bold transition cursor-pointer"
                classList={{
                  "bg-white/15 text-white border border-amber-400": ui().menuFocusIndex === 3,
                  "bg-neutral-900/70 text-neutral-400 border border-white/10 hover:text-white":
                    ui().menuFocusIndex !== 3,
                }}
              >
                Voltar
              </button>
            </div>
          </Match>

          <Match when={ui().menuScreen === "quick_select"}>
            <div class="w-full max-w-2xl bg-neutral-950/85 border border-white/15 rounded-xl p-3.5 space-y-3">
              <div class="flex items-center justify-between">
                <div class="text-xs font-black uppercase tracking-widest text-amber-400">
                  Luta Rápida — Selecione o Inimigo
                </div>
                <span class="text-xs font-bold text-white">
                  {OPPONENTS[ui().selectedOppIndex]?.name}
                </span>
              </div>

              <div id="opponentGrid" class="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                <For each={OPPONENTS}>
                  {(opp, idx) => (
                    <button
                      type="button"
                      onClick={() => props.controller.selectOpponent(idx())}
                      class="p-1.5 rounded-lg border text-center transition cursor-pointer"
                      classList={{
                        "border-amber-400 bg-amber-500/20 ring-1 ring-amber-400":
                          ui().selectedOppIndex === idx(),
                        "border-neutral-700/80 bg-neutral-900/75 hover:border-neutral-500":
                          ui().selectedOppIndex !== idx(),
                      }}
                    >
                      <div class="w-11 h-11 mx-auto mb-1 rounded bg-black/55 border border-neutral-700/80 overflow-hidden flex items-center justify-center">
                        <div
                          style={{
                            width: "44px",
                            height: "44px",
                            "background-image": `url('${SPRITE_META[opp.id].url}')`,
                            "background-size": `${SPRITE_META[opp.id].cols * 100}% ${SPRITE_META[opp.id].rows * 100}%`,
                            "background-position": "0 0",
                            "image-rendering": "pixelated",
                          }}
                        />
                      </div>
                      <div class="text-[10px] font-black text-white truncate">{opp.shortName}</div>
                    </button>
                  )}
                </For>
              </div>

              <div class="flex items-center justify-center gap-2">
                <button
                  id="startQuickBtn"
                  type="button"
                  onClick={() => props.controller.startQuickMatch()}
                  class="px-6 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-xs sm:text-sm tracking-wide shadow-[0_3px_0_#92400e] cursor-pointer"
                >
                  LUTAR!
                </button>
                <button
                  type="button"
                  onClick={() => props.controller.backMenu()}
                  class="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 font-bold text-xs cursor-pointer"
                >
                  Voltar
                </button>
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
        class="w-full max-w-3xl flex flex-col items-center gap-1.5 text-center"
        classList={{ hidden: effectiveMode() === "mobile" && ui().isShortViewport }}
      >
        <div class="flex items-center justify-center gap-x-3 gap-y-1 flex-wrap opacity-85">
          <For each={hints().move}>{(item) => <ControlHintPill item={item} compact />}</For>
          <span class="text-white/20 hidden sm:inline">•</span>
          <For each={hints().actions}>
            {(item) => <ControlHintPill item={item} highlight={Boolean(item.isSuper)} compact />}
          </For>
        </div>
        <div class="text-[10px] font-mono text-white/45">{navLegend()}</div>
      </div>
    </div>
  );
}

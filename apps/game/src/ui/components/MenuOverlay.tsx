import { For } from "solid-js";
import type { GameController } from "../../app/controller";
import { isTouchControlsEnabled } from "../../app/store";
import { APP_VERSION, DIFFICULTY_OPTIONS } from "../../game/constants";
import { OPPONENTS } from "../../game/roster";
import type { Difficulty, StagePreference } from "../../game/types";
import { assetUrl } from "../../platform/asset-url";
import { SPRITE_META } from "../../platform/assets";

interface MenuOverlayProps {
  controller: GameController;
}

export function MenuOverlay(props: MenuOverlayProps) {
  const ui = () => props.controller.uiStore.ui;

  const showTouch = () => isTouchControlsEnabled(ui());

  const deviceLabel = () => {
    const mode = ui().activeInputMode;
    if (mode === "gamepad") return "Modo: Controle";
    if (mode === "mobile") return "Modo: Celular Touch";
    return "Modo: Teclado PC";
  };

  const deviceBadgeClass = () => {
    const mode = ui().activeInputMode;
    if (mode === "gamepad") {
      return "px-2 py-1 rounded-md border text-[11px] font-bold bg-emerald-500/15 border-emerald-500/40 text-emerald-300";
    }
    if (mode === "mobile") {
      return "px-2 py-1 rounded-md border text-[11px] font-bold bg-sky-500/15 border-sky-500/40 text-sky-300";
    }
    return "px-2 py-1 rounded-md border text-[11px] font-bold bg-neutral-900 border-neutral-700 text-neutral-300";
  };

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

      <div class="w-full max-w-2xl space-y-2.5 my-1">
        <div class="flex flex-wrap items-center justify-center gap-2.5">
          <button
            id="startArcadeBtn"
            type="button"
            onClick={() => props.controller.openArcadeTower(0)}
            class="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-xs sm:text-sm tracking-wide shadow-[0_3px_0_#92400e] active:translate-y-[2px] active:shadow-none transition cursor-pointer"
          >
            MODO ARCADE (TORRE)
          </button>
          <button
            id="startQuickBtn"
            type="button"
            onClick={() => props.controller.startQuickMatch()}
            class="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-600 text-white font-bold text-xs sm:text-sm shadow-[0_3px_0_#000] active:translate-y-[2px] active:shadow-none transition cursor-pointer"
          >
            LUTA RÁPIDA
          </button>
        </div>

        <div id="opponentGrid" class="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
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
                      "background-size": "400% 200%",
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
      </div>

      <div
        id="menuControlsCard"
        class="w-full max-w-2xl bg-neutral-950/85 border border-white/15 rounded-xl p-2.5 sm:p-3 space-y-2"
      >
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
          <div class="flex items-center gap-2 flex-wrap">
            <select
              id="difficultySelect"
              value={ui().difficulty}
              onChange={(e) => props.controller.setDifficulty(e.currentTarget.value as Difficulty)}
              class="bg-neutral-900 border border-neutral-700 rounded-md px-2 py-1 text-[11px] font-semibold text-white focus:outline-none cursor-pointer"
            >
              <For each={DIFFICULTY_OPTIONS}>
                {(opt) => <option value={opt.value}>{opt.label}</option>}
              </For>
            </select>

            <select
              id="stageSelect"
              value={ui().stagePreference}
              onChange={(e) =>
                props.controller.setStagePreference(e.currentTarget.value as StagePreference)
              }
              class="bg-neutral-900 border border-neutral-700 rounded-md px-2 py-1 text-[11px] font-semibold text-white focus:outline-none cursor-pointer"
            >
              <option value="auto">Cenário: Padrão</option>
              <option value="kremlin">Cenário: Praça Vermelha</option>
              <option value="training">Cenário: Sala Branca</option>
            </select>
          </div>

          <div class="flex items-center gap-1.5">
            <span id="deviceBadge" class={deviceBadgeClass()}>
              {deviceLabel()}
            </span>
            <button
              id="menuTouchBtn"
              type="button"
              onClick={() => props.controller.toggleTouchOverride()}
              class="px-2.5 py-1 rounded-md bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 text-[11px] font-semibold text-white cursor-pointer"
            >
              {showTouch() ? "Touch: ON" : "Touch: OFF"}
            </button>
            <button
              id="menuMuteBtn"
              type="button"
              onClick={() => props.controller.toggleMute()}
              class="px-2.5 py-1 rounded-md bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 text-[11px] font-semibold text-white cursor-pointer"
            >
              {ui().muted ? "Som: OFF" : "Som: ON"}
            </button>
            <button
              id="menuMusicBtn"
              type="button"
              onClick={() => props.controller.toggleMusic()}
              class="px-2.5 py-1 rounded-md bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 text-[11px] font-semibold text-white cursor-pointer"
            >
              {ui().musicEnabled ? "Música: ON" : "Música: OFF"}
            </button>
            <button
              id="menuFullscreenBtn"
              type="button"
              onClick={() => props.controller.toggleFullscreen()}
              class="px-2.5 py-1 rounded-md bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 text-[11px] font-semibold text-white cursor-pointer"
            >
              {ui().fullscreen ? "Sair Tela Cheia" : "Tela Cheia"}
            </button>
          </div>
        </div>

        <div
          id="kbGuideRow"
          class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]"
          classList={{ hidden: ui().activeInputMode === "mobile" && ui().isShortViewport }}
        >
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-neutral-300">
            <span class="text-[10px] font-black uppercase tracking-wider text-amber-400">
              Mover
            </span>
            <span>
              <kbd class="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-white font-mono text-[10px]">
                WASD
              </kbd>{" "}
              /{" "}
              <kbd class="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-white font-mono text-[10px]">
                Setas
              </kbd>
            </span>
            <span>
              <kbd class="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-white font-mono text-[10px]">
                Trás
              </kbd>{" "}
              Defender
            </span>
            <span>
              <kbd class="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-white font-mono text-[10px]">
                S / ↓
              </kbd>{" "}
              Abaixar
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-neutral-300">
            <span class="text-[10px] font-black uppercase tracking-wider text-amber-400">
              Golpes
            </span>
            <span>
              <kbd class="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-white font-mono text-[10px]">
                J
              </kbd>{" "}
              Soco
            </span>
            <span>
              <kbd class="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-white font-mono text-[10px]">
                K
              </kbd>{" "}
              Chute / Rasteira
            </span>
            <span>
              <kbd class="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-white font-mono text-[10px]">
                L
              </kbd>{" "}
              Xingar
            </span>
            <span>
              <kbd class="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-white font-mono text-[10px]">
                Espaço
              </kbd>{" "}
              BAN
            </span>
            <span>
              <kbd class="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-white font-mono text-[10px]">
                T
              </kbd>{" "}
              Rir
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

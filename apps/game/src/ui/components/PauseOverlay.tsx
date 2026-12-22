import { For, Match, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { SettingsPanel } from "./SettingsPanel";

interface PauseOverlayProps {
  controller: GameController;
}

export function PauseOverlay(props: PauseOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());

  const navLegend = () =>
    effectiveMode() === "gamepad"
      ? "D-Pad Navegar • A Confirmar • B/Start Continuar • L1/R1 Abas"
      : "↑↓ Navegar • Enter Confirmar • Esc Continuar";

  const items = () => [
    {
      id: "pauseResumeBtn",
      label: "CONTINUAR",
      onClick: () => props.controller.resumeFromPause(),
    },
    {
      id: "pauseRestartBtn",
      label: ui().phase === "brawler" ? "REINICIAR ZONA" : "REINICIAR LUTA",
      onClick: () => props.controller.restartFromPause(),
    },
    {
      id: "pauseSettingsBtn",
      label: "CONFIGURAR",
      onClick: () => props.controller.openPauseSettings(),
    },
    {
      id: "pauseMenuBtn",
      label: "VOLTAR AO MENU",
      onClick: () => props.controller.goMenu(),
    },
  ];

  return (
    <div
      id="pauseOverlay"
      class="absolute inset-0 z-30 bg-black/[0.84] backdrop-blur-sm flex flex-col items-center justify-center p-4 text-white"
      classList={{ hidden: !ui().paused }}
    >
      <Switch>
        <Match when={ui().pauseScreen === "root"}>
          <div class="w-full max-w-xs bg-neutral-950/95 border border-amber-400/40 rounded-2xl p-5 shadow-2xl space-y-3 text-center">
            <div class="space-y-0.5">
              <div class="text-[10px] font-black uppercase tracking-[0.25em] text-amber-400">
                JOGO PAUSADO
              </div>
              <h2 class="text-xl font-black tracking-tight text-white">PAUSA</h2>
            </div>

            <div class="flex flex-col gap-2">
              <For each={items()}>
                {(item, idx) => (
                  <button
                    id={item.id}
                    type="button"
                    onMouseEnter={() => props.controller.setPauseFocusIndex(idx())}
                    onClick={() => item.onClick()}
                    class="w-full py-2.5 px-4 rounded-lg text-xs sm:text-sm font-black tracking-wide transition cursor-pointer"
                    classList={{
                      "bg-amber-400 text-neutral-950 shadow-[0_3px_0_#92400e] ring-2 ring-amber-200":
                        ui().pauseFocusIndex === idx(),
                      "bg-neutral-900 text-neutral-200 border border-white/15 hover:bg-neutral-800":
                        ui().pauseFocusIndex !== idx(),
                    }}
                  >
                    {item.label}
                  </button>
                )}
              </For>
            </div>

            <div class="text-[10px] font-mono text-white/45 pt-1">{navLegend()}</div>
          </div>
        </Match>

        <Match when={ui().pauseScreen === "settings"}>
          <div class="w-full flex flex-col items-center gap-2">
            <SettingsPanel controller={props.controller} />
            <div class="text-[10px] font-mono text-white/50">{navLegend()}</div>
          </div>
        </Match>
      </Switch>
    </div>
  );
}

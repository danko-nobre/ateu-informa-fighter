import { For, Match, Show, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import type { TrainingDummyMode } from "../../game/types";
import { SettingsPanel } from "./SettingsPanel";

interface PauseOverlayProps {
  controller: GameController;
}

const DUMMY_MODE_LABELS: Readonly<Record<TrainingDummyMode, string>> = {
  stand: "PARADO",
  guard: "DEFESA EM PÉ",
  crouch_guard: "DEFESA BAIXA",
  jump: "PULANDO",
};

export function PauseOverlay(props: PauseOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());

  const navLegend = () =>
    effectiveMode() === "gamepad"
      ? "D-Pad Navegar • A Confirmar • B/Start Continuar • L1/R1 Abas"
      : "↑↓ Navegar • Enter Confirmar • Esc Continuar • Q/E Abas";

  const items = () => {
    if (ui().gameMode === "training") {
      return [
        {
          id: "pauseResumeBtn",
          label: "CONTINUAR",
          onClick: () => props.controller.resumeFromPause(),
        },
        {
          id: "pauseTrainingDummyBtn",
          label: `ESPANTALHO: ${DUMMY_MODE_LABELS[ui().trainingDummyMode]}`,
          onClick: () => props.controller.cycleTrainingDummyMode(1),
        },
        {
          id: "pauseTrainingResetBtn",
          label: "REINICIAR POSIÇÃO",
          onClick: () => props.controller.resetTraining(),
        },
        {
          id: "pauseTrainingChangeBtn",
          label: "TROCAR PERSONAGEM",
          onClick: () => props.controller.openTrainingSelect(),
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
    }
    return [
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
  };

  return (
    <div
      id="pauseOverlay"
      class="absolute inset-0 z-30 bg-[#07090f]/[0.88] flex flex-col items-center p-4 short-landscape:p-2 text-white overflow-y-auto subtle-scroll"
      classList={{ hidden: !ui().paused }}
    >
      <Switch>
        <Match when={ui().pauseScreen === "root"}>
          <div class="my-auto modal-pop arcade-panel arcade-panel-accent w-full max-w-xs sm:max-w-sm p-3.5 sm:p-5 short-landscape:p-2.5 space-y-2.5 sm:space-y-3 short-landscape:space-y-1.5 text-center">
            <div class="border-b border-slate-700/80 pb-1.5 sm:pb-2 short-landscape:pb-1">
              <small class="block font-display font-black uppercase tracking-[0.22em] text-amber-400 text-xs sm:text-sm">
                JOGO PAUSADO
              </small>
              <h2 class="font-display text-2xl sm:text-3xl short-landscape:text-xl font-black italic tracking-wide text-white">
                PAUSA
              </h2>
            </div>

            <div class="flex flex-col gap-1.5 sm:gap-2 short-landscape:gap-1">
              <For each={items()}>
                {(item, idx) => (
                  <button
                    id={item.id}
                    type="button"
                    onMouseEnter={() => props.controller.setPauseFocusIndex(idx())}
                    onClick={() => item.onClick()}
                    class="arcade-btn-frame w-full py-2.5 sm:py-2.5 short-landscape:py-1.5 px-3.5 sm:px-4 justify-start text-sm sm:text-base"
                    classList={{ "is-focused": ui().pauseFocusIndex === idx() }}
                  >
                    <span class="w-4">{ui().pauseFocusIndex === idx() ? "▶" : ""}</span>
                    {item.label}
                  </button>
                )}
              </For>
            </div>

            <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
              <small class="hidden sm:block font-mono text-slate-400 pt-1">{navLegend()}</small>
            </Show>
          </div>
        </Match>

        <Match when={ui().pauseScreen === "settings"}>
          <div class="w-full h-full max-h-full min-h-0 flex flex-col items-center justify-center gap-2">
            <SettingsPanel controller={props.controller} />
            <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
              <small class="font-mono text-slate-400">{navLegend()}</small>
            </Show>
          </div>
        </Match>
      </Switch>
    </div>
  );
}

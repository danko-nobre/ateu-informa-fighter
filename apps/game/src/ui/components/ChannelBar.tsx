import { Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { PEDRO_PORTRAIT_URL } from "../../platform/assets";

interface ChannelBarProps {
  controller: GameController;
}

export function ChannelBar(props: ChannelBarProps) {
  const ui = () => props.controller.uiStore.ui;
  const musicActive = () =>
    !ui().muted && ui().musicUnlocked && ui().audio.musicVolume > 0 && ui().audio.masterVolume > 0;

  return (
    <div
      id="streamBar"
      class="flex items-center justify-between gap-2 px-2 py-1.5 bg-[var(--surface)] border border-[var(--border)]"
    >
      <div class="flex items-center gap-2.5 min-w-0">
        <img
          id="channelAvatar"
          src={PEDRO_PORTRAIT_URL}
          class="w-9 h-9 sm:w-10 sm:h-10 border-2 border-amber-400 object-cover shrink-0"
          alt="Ateu Informa"
        />
        <div class="min-w-0">
          <div class="font-display text-base sm:text-lg font-black tracking-wide uppercase truncate leading-tight">
            LIVE DAS 3H — PEDRO IVO vs WEBCOMUNISTAS
          </div>
          <small class="block text-[var(--muted-foreground)] truncate">
            Ateu Informa • <span class="text-red-500 font-bold">● AO VIVO</span>
          </small>
        </div>
      </div>

      <div class="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          id="barMovesBtn"
          type="button"
          title="Lista de movimentos do lutador atual"
          onClick={() => props.controller.toggleMoveList()}
          class="arcade-btn-frame px-2.5 py-1 text-sm sm:text-base gap-1.5 whitespace-nowrap"
          classList={{
            "is-active":
              ui().moveListOpen ||
              (ui().paused && ui().pauseScreen === "moves") ||
              (ui().phase === "menu" && ui().menuScreen === "moves"),
          }}
        >
          <span>MOVIMENTOS</span>
        </button>

        <button
          id="barMusicBtn"
          type="button"
          title={
            musicActive()
              ? "Desligar música"
              : !ui().musicUnlocked
                ? "Clique para ativar a música"
                : "Ligar música"
          }
          aria-label={musicActive() ? "Desligar música" : "Ligar música"}
          onClick={() => props.controller.toggleMusic()}
          class="arcade-btn-frame px-2.5 py-1 text-sm sm:text-base gap-1.5 whitespace-nowrap"
          classList={{
            "is-active": musicActive(),
            "is-off": !musicActive(),
          }}
        >
          <Show
            when={musicActive()}
            fallback={
              <svg
                viewBox="0 0 24 24"
                class="w-4 h-4 stroke-current fill-none shrink-0"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
                <line x1="2" y1="2" x2="22" y2="22" />
              </svg>
            }
          >
            <svg
              viewBox="0 0 24 24"
              class="w-4 h-4 stroke-current fill-none shrink-0"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
          </Show>
          <span class="hidden sm:inline">{musicActive() ? "MÚSICA" : "SEM SOM"}</span>
        </button>

        <button
          id="barPerfBtn"
          type="button"
          title="Profiler de FPS (F3)"
          onClick={() => props.controller.profiler.toggle()}
          class="arcade-btn-frame px-3 py-1 text-base"
          classList={{ "is-active": props.controller.profiler.enabled() }}
        >
          FPS
        </button>
      </div>
    </div>
  );
}

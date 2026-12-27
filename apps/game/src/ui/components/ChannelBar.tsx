import type { GameController } from "../../app/controller";
import { isInMatchPhase } from "../../app/store";
import { PEDRO_PORTRAIT_URL } from "../../platform/assets";

interface ChannelBarProps {
  controller: GameController;
}

export function ChannelBar(props: ChannelBarProps) {
  const ui = () => props.controller.uiStore.ui;
  const inMatch = () => isInMatchPhase(ui().phase);

  return (
    <div
      id="streamBar"
      class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-2 py-1.5 bg-[var(--surface)] border border-[var(--border)]"
    >
      <div class="flex items-center gap-2.5 min-w-0">
        <img
          id="channelAvatar"
          src={PEDRO_PORTRAIT_URL}
          class="w-7 h-7 sm:w-8 sm:h-8 border-2 border-amber-400 object-cover shrink-0"
          alt="Ateu Informa"
        />
        <div class="min-w-0">
          <div class="font-display text-[11px] sm:text-sm font-black tracking-wide uppercase truncate">
            LIVE DAS 3H — PEDRO IVO vs WEBCOMUNISTAS
          </div>
          <div class="text-[10px] sm:text-[11px] text-[var(--muted-foreground)] truncate">
            Ateu Informa • <span class="text-red-500 font-bold">● AO VIVO</span>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-1 sm:gap-1.5 shrink-0 flex-wrap justify-between sm:justify-end">
        <button
          id="barMuteBtn"
          type="button"
          title="Som"
          onClick={() => props.controller.toggleMute()}
          class="arcade-btn-frame px-2.5 py-1 text-[11px]"
          classList={{ "is-off": ui().muted }}
        >
          {ui().muted ? "Mudo" : "Som"}
        </button>
        <button
          id="barMusicBtn"
          type="button"
          title="Música de fundo"
          onClick={() => props.controller.toggleMusic()}
          class="arcade-btn-frame px-2.5 py-1 text-[11px]"
          classList={{ "is-off": ui().audio.musicVolume <= 0 }}
        >
          {ui().audio.musicVolume > 0 ? "Música" : "Sem música"}
        </button>
        <button
          id="barFullscreenBtn"
          type="button"
          title="Tela cheia"
          onClick={() => props.controller.toggleFullscreen()}
          class="arcade-btn-frame px-2.5 py-1 text-[11px]"
          classList={{ "is-active": ui().fullscreen }}
        >
          {ui().fullscreen ? "Sair" : "Tela cheia"}
        </button>
        <button
          id="barPerfBtn"
          type="button"
          title="Profiler de FPS (F3)"
          onClick={() => props.controller.profiler.toggle()}
          class="arcade-btn-frame px-2.5 py-1 text-[11px]"
          classList={{ "is-active": props.controller.profiler.enabled() }}
        >
          FPS
        </button>
        <button
          id="barMenuBtn"
          type="button"
          title={inMatch() ? "Pausar (ESC)" : "Menu"}
          onClick={() => (inMatch() ? props.controller.togglePause() : props.controller.goMenu())}
          class="arcade-btn-frame px-2.5 py-1 text-[11px]"
        >
          {inMatch() ? "Pausa" : "Menu"}{" "}
          <span class="hidden sm:inline text-[9px] opacity-65 font-mono">ESC</span>
        </button>
      </div>
    </div>
  );
}

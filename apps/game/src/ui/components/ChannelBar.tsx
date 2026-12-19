import type { GameController } from "../../app/controller";
import { APP_VERSION } from "../../game/constants";
import { PEDRO_PORTRAIT_URL } from "../../platform/assets";

interface ChannelBarProps {
  controller: GameController;
}

export function ChannelBar(props: ChannelBarProps) {
  const ui = () => props.controller.uiStore.ui;

  return (
    <div id="streamBar" class="flex items-center justify-between gap-2 px-1 py-0.5">
      <div class="flex items-center gap-2.5 min-w-0">
        <img
          id="channelAvatar"
          src={PEDRO_PORTRAIT_URL}
          class="w-8 h-8 rounded-full border border-[var(--border)] object-cover shrink-0"
          alt="Ateu Informa"
        />
        <div class="min-w-0">
          <div class="text-xs sm:text-sm font-bold truncate">
            LIVE DAS 3H — PEDRO IVO vs WEBCOMUNISTAS
          </div>
          <div class="text-[11px] text-[var(--muted-foreground)] truncate">
            Ateu Informa • <span class="text-red-500 font-semibold">● Ao vivo</span> •{" "}
            <span class="font-mono">v{APP_VERSION}</span>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <button
          id="barMuteBtn"
          type="button"
          title="Som"
          onClick={() => props.controller.toggleMute()}
          class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] hover:bg-[var(--accent)] text-xs font-semibold cursor-pointer"
        >
          {ui().muted ? "Mudo" : "Som"}
        </button>
        <button
          id="barMusicBtn"
          type="button"
          title="Música de fundo"
          onClick={() => props.controller.toggleMusic()}
          class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] hover:bg-[var(--accent)] text-xs font-semibold cursor-pointer"
        >
          {ui().audio.musicVolume > 0 ? "Música" : "Sem música"}
        </button>
        <button
          id="barFullscreenBtn"
          type="button"
          title="Tela cheia"
          onClick={() => props.controller.toggleFullscreen()}
          class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] hover:bg-[var(--accent)] text-xs font-semibold cursor-pointer"
        >
          {ui().fullscreen ? "Sair" : "Tela cheia"}
        </button>
        <button
          id="barMenuBtn"
          type="button"
          title="Voltar ao Menu (ESC)"
          onClick={() => props.controller.goMenu()}
          class="px-3 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] hover:bg-[var(--accent)] text-xs font-semibold cursor-pointer"
        >
          Menu <span class="text-[10px] opacity-60 font-mono">ESC</span>
        </button>
      </div>
    </div>
  );
}

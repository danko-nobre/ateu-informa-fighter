import type { GameController } from "../../app/controller";
import { PEDRO_PORTRAIT_URL } from "../../platform/assets";

interface ChannelBarProps {
  controller: GameController;
}

export function ChannelBar(props: ChannelBarProps) {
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

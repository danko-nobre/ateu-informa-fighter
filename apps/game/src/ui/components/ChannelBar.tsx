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

      <div class="flex items-center gap-1 sm:gap-1.5 shrink-0">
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
      </div>
    </div>
  );
}

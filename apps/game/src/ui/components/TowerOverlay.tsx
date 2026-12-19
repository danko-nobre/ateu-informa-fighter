import { For, Match, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { OPPONENTS } from "../../game/roster";
import { PEDRO_PORTRAIT_URL, SPRITE_META } from "../../platform/assets";

interface TowerOverlayProps {
  controller: GameController;
}

const REVERSED_OPPONENTS = OPPONENTS.map((opp, index) => ({ opp, index })).reverse();

export function TowerOverlay(props: TowerOverlayProps) {
  const ui = () => props.controller.uiStore.ui;

  function stageBadge(index: number): string {
    if (index === OPPONENTS.length - 1) return "CHEFE FINAL";
    if (index === OPPONENTS.length - 2) return "SUB-CHEFE";
    return `FASE ${index + 1}`;
  }

  return (
    <div
      id="towerOverlay"
      class="absolute inset-0 z-20 bg-neutral-950/[0.92] backdrop-blur-sm flex flex-col items-center justify-between p-3 sm:p-4 text-white overflow-y-auto"
      classList={{ hidden: ui().phase !== "tower" }}
    >
      <div class="text-center">
        <div class="text-[10px] font-bold tracking-[0.25em] uppercase text-amber-400">
          Torre Arcade
        </div>
        <h2 class="text-lg sm:text-2xl font-black tracking-tight text-white">
          ESCOLHA SEU DESTINO
        </h2>
      </div>

      <div id="towerList" class="w-full max-w-sm flex flex-col gap-1.5 my-1">
        <For each={REVERSED_OPPONENTS}>
          {({ opp, index }) => {
            const isCurrent = () => index === ui().currentOppIndex;
            const isCleared = () => index < ui().currentOppIndex;
            return (
              <div
                class="flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg border transition"
                classList={{
                  "bg-neutral-900 border-amber-400 mk-active scale-[1.03]": isCurrent(),
                  "bg-neutral-900/50 border-neutral-800 opacity-50": isCleared(),
                  "bg-neutral-900/85 border-neutral-700/80": !isCurrent() && !isCleared(),
                }}
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  <div
                    class="w-9 h-9 rounded bg-black/60 border overflow-hidden shrink-0"
                    classList={{
                      "border-amber-400": isCurrent(),
                      "border-neutral-700": !isCurrent(),
                    }}
                  >
                    <div
                      style={{
                        width: "36px",
                        height: "36px",
                        "background-image": `url('${SPRITE_META[opp.id].url}')`,
                        "background-size": `${SPRITE_META[opp.id].cols * 100}% ${SPRITE_META[opp.id].rows * 100}%`,
                        "background-position": "0 0",
                        "image-rendering": "pixelated",
                      }}
                    />
                  </div>
                  <div class="min-w-0">
                    <div
                      class="text-xs font-black tracking-wide truncate"
                      classList={{ "text-amber-300": isCurrent(), "text-white": !isCurrent() }}
                    >
                      {opp.name}
                    </div>
                    <div class="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                      {stageBadge(index)}
                    </div>
                  </div>
                </div>

                <div class="shrink-0">
                  <Switch
                    fallback={
                      <span class="text-[11px] font-mono text-neutral-500">#{index + 1}</span>
                    }
                  >
                    <Match when={isCurrent()}>
                      <img
                        src={PEDRO_PORTRAIT_URL}
                        alt="Pedro Ivo"
                        class="w-8 h-8 rounded-full border-2 border-amber-400 object-cover"
                      />
                    </Match>
                    <Match when={isCleared()}>
                      <span class="text-xs font-black text-emerald-400">KO</span>
                    </Match>
                  </Switch>
                </div>
              </div>
            );
          }}
        </For>
      </div>

      <div class="flex items-center gap-2">
        <button
          id="towerFightBtn"
          type="button"
          onClick={() => props.controller.startCurrentTowerFight()}
          class="px-6 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-xs sm:text-sm tracking-wide shadow-[0_3px_0_#92400e] cursor-pointer"
        >
          LUTAR AGORA!
        </button>
        <button
          id="towerMenuBtn"
          type="button"
          onClick={() => props.controller.goMenu()}
          class="px-3 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 font-bold text-xs cursor-pointer"
        >
          Menu
        </button>
      </div>
    </div>
  );
}

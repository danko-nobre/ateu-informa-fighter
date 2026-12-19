import { For, Match, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import {
  ARCADE_CHAPTERS,
  getChapterForOpponent,
  getOpponentByIndex,
  getOpponentIndexById,
} from "../../game/roster";
import { PEDRO_PORTRAIT_URL, SPRITE_META } from "../../platform/assets";

interface TowerOverlayProps {
  controller: GameController;
}

const LETTERS = ["a", "b", "c", "d"] as const;

export function TowerOverlay(props: TowerOverlayProps) {
  const ui = () => props.controller.uiStore.ui;

  const currentOpp = () => getOpponentByIndex(ui().currentOppIndex);
  const currentChapter = () => getChapterForOpponent(currentOpp().id);

  return (
    <div
      id="towerOverlay"
      class="absolute inset-0 z-20 bg-neutral-950/[0.93] backdrop-blur-sm flex flex-col items-center justify-between p-3 sm:p-4 text-white overflow-y-auto subtle-scroll"
      classList={{ hidden: ui().phase !== "tower" }}
    >
      <div class="text-center">
        <div class="text-[10px] font-bold tracking-[0.25em] uppercase text-amber-400">
          Modo Arcade • História do Canal
        </div>
        <h2 class="text-base sm:text-xl font-black tracking-tight text-white">
          CAPÍTULO {currentChapter().number} — {currentChapter().title.toUpperCase()}
        </h2>
        <div class="text-[11px] text-neutral-400">{currentChapter().subtitle}</div>
      </div>

      <div id="towerList" class="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-2 my-1.5">
        <For each={ARCADE_CHAPTERS}>
          {(chapter) => {
            const firstIdx = () => getOpponentIndexById(chapter.opponentIds[0] ?? "velho_fascista");
            const lastIdx = () =>
              getOpponentIndexById(
                chapter.opponentIds[chapter.opponentIds.length - 1] ?? "velho_fascista",
              );
            const isActiveChapter = () => currentChapter().id === chapter.id;
            const isClearedChapter = () => ui().currentOppIndex > lastIdx();
            const isLockedChapter = () => ui().currentOppIndex < firstIdx();

            return (
              <div
                class="rounded-xl border p-2.5 flex flex-col gap-1.5 transition"
                classList={{
                  "bg-neutral-900/95 border-amber-400 ring-1 ring-amber-400/40": isActiveChapter(),
                  "bg-neutral-900/45 border-emerald-500/30 opacity-75": isClearedChapter(),
                  "bg-neutral-900/65 border-neutral-800 opacity-65": isLockedChapter(),
                }}
              >
                <div class="flex items-center justify-between gap-2 pb-1 border-b border-white/10">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span
                      class="px-1.5 py-0.5 rounded text-[10px] font-black tracking-wider text-white shrink-0"
                      style={{ background: chapter.accent }}
                    >
                      CAP. {chapter.number}
                    </span>
                    <span class="text-xs font-black uppercase tracking-wide text-white truncate">
                      {chapter.title}
                    </span>
                  </div>
                  <Switch>
                    <Match when={isActiveChapter()}>
                      <span class="text-[10px] font-black uppercase tracking-wider text-amber-400 shrink-0">
                        Em curso
                      </span>
                    </Match>
                    <Match when={isClearedChapter()}>
                      <span class="text-[10px] font-black uppercase tracking-wider text-emerald-400 shrink-0">
                        Concluído
                      </span>
                    </Match>
                  </Switch>
                </div>

                <div class="flex flex-col gap-1">
                  <For each={chapter.opponentIds}>
                    {(oppId, battlePos) => {
                      const oppIndex = () => getOpponentIndexById(oppId);
                      const opp = () => getOpponentByIndex(oppIndex());
                      const isCurrent = () => oppIndex() === ui().currentOppIndex;
                      const isCleared = () => oppIndex() < ui().currentOppIndex;
                      const meta = SPRITE_META[oppId];

                      return (
                        <div
                          class="flex items-center justify-between gap-2 px-2 py-1 rounded-lg border transition"
                          classList={{
                            "bg-amber-500/15 border-amber-400": isCurrent(),
                            "bg-black/25 border-white/5 opacity-55": isCleared(),
                            "bg-black/35 border-white/10": !isCurrent() && !isCleared(),
                          }}
                        >
                          <div class="flex items-center gap-2 min-w-0">
                            <span class="text-[10px] font-mono font-bold text-neutral-500 w-3 shrink-0">
                              {LETTERS[battlePos()] ?? String(battlePos() + 1)}.
                            </span>
                            <div
                              class="w-7 h-7 rounded bg-black/60 border overflow-hidden shrink-0"
                              classList={{
                                "border-amber-400": isCurrent(),
                                "border-neutral-700": !isCurrent(),
                              }}
                            >
                              <div
                                style={{
                                  width: "28px",
                                  height: "28px",
                                  "background-image": `url('${meta.url}')`,
                                  "background-size": `${meta.cols * 100}% ${meta.rows * 100}%`,
                                  "background-position": "0 0",
                                }}
                              />
                            </div>
                            <span
                              class="text-[11px] font-black tracking-wide truncate"
                              classList={{
                                "text-amber-300": isCurrent(),
                                "text-neutral-200": !isCurrent(),
                              }}
                            >
                              {opp().name}
                            </span>
                          </div>

                          <div class="shrink-0">
                            <Switch>
                              <Match when={isCurrent()}>
                                <img
                                  src={PEDRO_PORTRAIT_URL}
                                  alt="Pedro Ivo"
                                  class="w-6 h-6 rounded-full border-2 border-amber-400 object-cover"
                                />
                              </Match>
                              <Match when={isCleared()}>
                                <span class="text-[10px] font-black text-emerald-400">KO</span>
                              </Match>
                            </Switch>
                          </div>
                        </div>
                      );
                    }}
                  </For>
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

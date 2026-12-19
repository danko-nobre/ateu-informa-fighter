import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import {
  ARCADE_CHAPTERS,
  getChapterForOpponent,
  getOpponentByIndex,
  getOpponentIndexById,
  OPPONENTS,
} from "../../game/roster";
import { PEDRO_PORTRAIT_URL, SPRITE_META } from "../../platform/assets";
import { MAP_NODES, MAP_TERRITORIES } from "../arcade-map-data";

interface TowerOverlayProps {
  controller: GameController;
}

const ROUTE_SEGMENTS = MAP_NODES.slice(0, -1).map((from, idx) => ({
  idx,
  from,
  to: MAP_NODES[idx + 1] ?? from,
}));

export function TowerOverlay(props: TowerOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const [inspectedIdx, setInspectedIdx] = createSignal(0);

  createEffect(() => {
    setInspectedIdx(ui().currentOppIndex);
  });

  const activeOpp = createMemo(() => getOpponentByIndex(ui().currentOppIndex));
  const activeChapter = createMemo(() => getChapterForOpponent(activeOpp().id));

  const inspectedOpp = createMemo(() => getOpponentByIndex(inspectedIdx()));
  const inspectedChapter = createMemo(() => getChapterForOpponent(inspectedOpp().id));
  const inspectedNode = createMemo(() => MAP_NODES[inspectedIdx()] ?? MAP_NODES[0]);
  const inspectedMeta = createMemo(() => SPRITE_META[inspectedOpp().id]);

  return (
    <div
      id="towerOverlay"
      class="absolute inset-0 z-20 bg-[#070a10] text-white overflow-hidden select-none"
      classList={{ hidden: ui().phase !== "tower" }}
    >
      <div
        class="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(30,41,59,0.52) 0%, rgba(10,14,23,0.92) 70%, rgba(5,7,11,0.98) 100%)",
        }}
      />

      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="xMidYMid slice"
        class="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <pattern id="mapGrid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke="rgba(148,163,184,0.08)"
              stroke-width="1"
            />
          </pattern>
          <filter id="routeGlow">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="960" height="540" fill="url(#mapGrid)" />

        <g opacity="0.22" stroke="rgba(251,191,36,0.35)" fill="none" stroke-width="1">
          <circle cx="480" cy="270" r="190" stroke-dasharray="6 10" />
          <circle cx="480" cy="270" r="310" stroke-dasharray="3 12" />
          <line x1="0" y1="270" x2="960" y2="270" stroke-dasharray="4 14" />
          <line x1="480" y1="0" x2="480" y2="540" stroke-dasharray="4 14" />
        </g>

        <For each={MAP_TERRITORIES}>
          {(territory) => {
            const chapter = ARCADE_CHAPTERS.find((c) => c.id === territory.id);
            const isActive = () => activeChapter().id === territory.id;
            return (
              <g>
                <path
                  d={territory.path}
                  fill={territory.fill}
                  stroke={isActive() ? "#fbbf24" : territory.stroke}
                  stroke-width={isActive() ? 2.5 : 1.5}
                  stroke-dasharray={isActive() ? undefined : "6 4"}
                />
                <text
                  x={territory.labelX}
                  y={territory.labelY}
                  text-anchor="middle"
                  fill={isActive() ? "#fde68a" : "rgba(226,232,240,0.48)"}
                  font-size="12"
                  font-weight="900"
                  letter-spacing="3"
                >
                  {`CAP. ${chapter?.number ?? ""} • ${(chapter?.title ?? "").toUpperCase()}`}
                </text>
              </g>
            );
          }}
        </For>

        <For each={ROUTE_SEGMENTS}>
          {(seg) => {
            const isCleared = () => seg.idx < ui().currentOppIndex;
            const isNext = () => seg.idx === ui().currentOppIndex - 1;
            return (
              <line
                x1={seg.from.x}
                y1={seg.from.y}
                x2={seg.to.x}
                y2={seg.to.y}
                stroke={isCleared() ? (isNext() ? "#fbbf24" : "#34d399") : "rgba(148,163,184,0.38)"}
                stroke-width={isCleared() ? 3.5 : 2}
                stroke-dasharray={isCleared() ? undefined : "6 6"}
                filter={isCleared() ? "url(#routeGlow)" : undefined}
              />
            );
          }}
        </For>
      </svg>

      <div id="towerList" class="absolute inset-0">
        <For each={MAP_NODES}>
          {(node) => {
            const oppIndex = () => getOpponentIndexById(node.oppId);
            const opp = () => getOpponentByIndex(oppIndex());
            const meta = SPRITE_META[node.oppId];
            const isCurrent = () => oppIndex() === ui().currentOppIndex;
            const isCleared = () => oppIndex() < ui().currentOppIndex;
            const isInspected = () => oppIndex() === inspectedIdx();

            return (
              <button
                type="button"
                onClick={() => setInspectedIdx(oppIndex())}
                onMouseEnter={() => setInspectedIdx(oppIndex())}
                class="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus:outline-none"
                style={{
                  left: `${(node.x / 960) * 100}%`,
                  top: `${(node.y / 540) * 100}%`,
                }}
              >
                <div class="relative inline-flex items-center justify-center">
                  <Show when={isCurrent()}>
                    <span class="absolute -inset-2.5 rounded-full border-2 border-amber-400/90 animate-ping pointer-events-none" />
                    <span class="absolute -inset-1.5 rounded-full border-2 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.85)] pointer-events-none" />
                    <img
                      src={PEDRO_PORTRAIT_URL}
                      alt="Pedro Ivo"
                      class="absolute -top-8 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full border-2 border-amber-300 shadow-lg object-cover pointer-events-none z-10"
                    />
                  </Show>

                  <div
                    class="relative rounded-full overflow-hidden border-2 flex items-center justify-center transition-transform"
                    classList={{
                      "w-12 h-12 sm:w-14 sm:h-14": Boolean(node.isBoss),
                      "w-10 h-10 sm:w-12 sm:h-12": !node.isBoss,
                      "border-amber-300 bg-amber-950/85 scale-110 shadow-[0_0_18px_rgba(251,191,36,0.65)]":
                        isCurrent(),
                      "border-emerald-400/80 bg-neutral-900/90 opacity-85": isCleared(),
                      "border-white/30 bg-neutral-950/90 opacity-75 group-hover:opacity-100 group-hover:border-amber-200":
                        !isCurrent() && !isCleared(),
                      "ring-2 ring-sky-400": isInspected() && !isCurrent(),
                    }}
                  >
                    <div
                      class="w-full h-full"
                      style={{
                        "background-image": `url('${meta.url}')`,
                        "background-size": `${meta.cols * 100}% ${meta.rows * 100}%`,
                        "background-position": "0 0",
                      }}
                    />
                    <Show when={isCleared()}>
                      <div class="absolute inset-0 bg-emerald-950/65 flex items-center justify-center">
                        <span class="text-[11px] font-black text-emerald-300 tracking-wider">
                          KO
                        </span>
                      </div>
                    </Show>
                  </div>
                </div>

                <div
                  class="mt-1 px-1.5 py-0.5 rounded bg-black/80 border text-[9px] font-black uppercase tracking-wider whitespace-nowrap shadow"
                  classList={{
                    "border-amber-400 text-amber-300": isCurrent(),
                    "border-emerald-500/40 text-emerald-300": isCleared(),
                    "border-white/15 text-neutral-300": !isCurrent() && !isCleared(),
                  }}
                >
                  {node.code} • {opp().shortName}
                </div>
              </button>
            );
          }}
        </For>
      </div>

      <div class="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-1 max-w-sm">
        <div class="inline-flex items-center gap-2">
          <span
            class="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-[0.2em] text-white shadow"
            style={{ background: activeChapter().accent }}
          >
            CAPÍTULO {activeChapter().number} / {ARCADE_CHAPTERS.length}
          </span>
          <span class="text-[10px] font-mono font-bold text-amber-300/90 uppercase tracking-widest">
            BATALHA {ui().currentOppIndex + 1} DE {OPPONENTS.length}
          </span>
        </div>
        <h2 class="text-lg sm:text-2xl font-black tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
          {activeChapter().title.toUpperCase()}
        </h2>
        <div class="text-[11px] text-neutral-300/90 drop-shadow">{activeChapter().subtitle}</div>
      </div>

      <div class="absolute bottom-3 left-3 right-3 z-10 flex items-end justify-between gap-3 pointer-events-none">
        <div class="pointer-events-auto flex items-center gap-3 bg-neutral-950/90 backdrop-blur-md border border-white/15 border-l-4 border-l-amber-400 rounded-xl p-2.5 max-w-md shadow-2xl">
          <div class="w-14 h-14 rounded-lg bg-black/75 border border-white/15 overflow-hidden shrink-0">
            <div
              class="w-full h-full"
              style={{
                "background-image": `url('${inspectedMeta().url}')`,
                "background-size": `${inspectedMeta().cols * 100}% ${inspectedMeta().rows * 100}%`,
                "background-position": "0 0",
              }}
            />
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[10px] font-mono font-bold uppercase text-amber-400">
                CAP. {inspectedChapter().number} • {inspectedNode()?.code}
              </span>
              <span class="text-[10px] font-mono text-neutral-400">
                {inspectedOpp().hp} HP • {inspectedOpp().specialName}
              </span>
            </div>
            <div class="text-xs sm:text-sm font-black text-white truncate">
              {inspectedOpp().name}
            </div>
            <p class="text-[11px] text-neutral-300 leading-snug line-clamp-2 mt-0.5">
              {inspectedNode()?.briefing}
            </p>
          </div>
        </div>

        <div class="pointer-events-auto flex flex-col items-end gap-2 shrink-0">
          <div class="hidden sm:flex items-center gap-2 bg-neutral-950/85 border border-white/15 rounded-lg px-2.5 py-1.5">
            <img
              src={PEDRO_PORTRAIT_URL}
              alt="Pedro Ivo"
              class="w-8 h-8 rounded-full border-2 border-amber-400 object-cover"
            />
            <div class="text-left">
              <div class="text-[11px] font-black text-white leading-tight">PEDRO IVO</div>
              <div class="text-[10px] font-mono text-amber-300">
                Vitórias: {ui().currentOppIndex}/{OPPONENTS.length}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <button
              id="towerMenuBtn"
              type="button"
              onClick={() => props.controller.goMenu()}
              class="px-3.5 py-2 rounded-lg bg-neutral-900/90 hover:bg-neutral-800 border border-white/20 text-neutral-200 font-bold text-xs cursor-pointer"
            >
              Menu
            </button>
            <button
              id="towerFightBtn"
              type="button"
              onClick={() => props.controller.startCurrentTowerFight()}
              class="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-xs sm:text-sm tracking-wide shadow-[0_3px_0_#92400e,0_0_20px_rgba(251,191,36,0.45)] cursor-pointer"
            >
              LUTAR AGORA!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import { PEDRO_PORTRAIT_URL, SPRITE_META } from "../../platform/assets";
import type {
  CampaignMapAction,
  CampaignMapNode,
  CampaignMapTerritory,
} from "../campaign-map-types";

interface CampaignMapOverlayProps {
  id: string;
  visible: boolean;
  backdropImageUrl?: string;
  badgeText: string;
  badgeColor: string;
  progressText: string;
  title: string;
  subtitle: string;
  territories: readonly CampaignMapTerritory[];
  nodes: readonly CampaignMapNode[];
  activeIndex: number;
  fromIndex: number;
  inspectedIndex: number;
  focusedActionIndex: number;
  statusLabel: string;
  navLegend: string;
  actions: readonly CampaignMapAction[];
  onInspectNode: (index: number) => void;
  onFocusAction: (index: number) => void;
}

const TRAVEL_DURATION_MS = 920;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function CampaignMapOverlay(props: CampaignMapOverlayProps) {
  const [travelProgress, setTravelProgress] = createSignal(1);
  const [animFromIdx, setAnimFromIdx] = createSignal(0);

  let rafId = 0;

  createEffect(() => {
    const visible = props.visible;
    const target = props.activeIndex;
    const source = props.fromIndex;

    cancelAnimationFrame(rafId);

    if (!visible || source === target || target < 0 || source < 0) {
      setAnimFromIdx(target);
      setTravelProgress(1);
      return;
    }

    setAnimFromIdx(source);
    setTravelProgress(0);
    const start = performance.now();

    const step = (now: number) => {
      const raw = Math.min(1, (now - start) / TRAVEL_DURATION_MS);
      setTravelProgress(raw);
      if (raw < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
  });

  onCleanup(() => {
    cancelAnimationFrame(rafId);
  });

  const routeSegments = createMemo(() =>
    props.nodes.slice(0, -1).map((from, idx) => ({
      idx,
      from,
      to: props.nodes[idx + 1] ?? from,
    })),
  );

  const pedroPosition = createMemo(() => {
    const fromNode = props.nodes[animFromIdx()] ?? props.nodes[props.activeIndex] ?? props.nodes[0];
    const toNode = props.nodes[props.activeIndex] ?? fromNode;
    if (!fromNode || !toNode) return { x: 480, y: 270, hop: 0, walking: false };

    const raw = travelProgress();
    const eased = easeInOutCubic(raw);
    const x = fromNode.x + (toNode.x - fromNode.x) * eased;
    const y = fromNode.y + (toNode.y - fromNode.y) * eased;
    const walking = raw < 1;
    const hop = walking ? Math.abs(Math.sin(raw * Math.PI * 5)) * 13 : 0;
    return { x, y, hop, walking };
  });

  const inspectedNode = createMemo(
    () => props.nodes[props.inspectedIndex] ?? props.nodes[props.activeIndex] ?? props.nodes[0],
  );
  const inspectedMeta = createMemo(() => {
    const node = inspectedNode();
    return node ? SPRITE_META[node.spriteKey] : SPRITE_META.pedro;
  });

  return (
    <div
      id={props.id}
      class="absolute inset-0 z-20 bg-[#070a10] text-white overflow-hidden select-none"
      classList={{ hidden: !props.visible }}
    >
      <Show when={props.backdropImageUrl}>
        {(url) => (
          <div
            class="absolute inset-0 bg-cover bg-center opacity-28 pointer-events-none"
            style={{ "background-image": `url('${url()}')` }}
          />
        )}
      </Show>

      <div
        class="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(30,41,59,0.48) 0%, rgba(10,14,23,0.9) 70%, rgba(5,7,11,0.97) 100%)",
        }}
      />

      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="xMidYMid slice"
        class="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`${props.id}_grid`} width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke="rgba(148,163,184,0.08)"
              stroke-width="1"
            />
          </pattern>
          <filter id={`${props.id}_glow`}>
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="960" height="540" fill={`url(#${props.id}_grid)`} />

        <g opacity="0.22" stroke="rgba(251,191,36,0.35)" fill="none" stroke-width="1">
          <circle cx="480" cy="270" r="190" stroke-dasharray="6 10" />
          <circle cx="480" cy="270" r="310" stroke-dasharray="3 12" />
          <line x1="0" y1="270" x2="960" y2="270" stroke-dasharray="4 14" />
          <line x1="480" y1="0" x2="480" y2="540" stroke-dasharray="4 14" />
        </g>

        <For each={props.territories}>
          {(territory) => (
            <g>
              <path
                d={territory.path}
                fill={territory.fill}
                stroke={territory.active ? "#fbbf24" : territory.stroke}
                stroke-width={territory.active ? 2.5 : 1.5}
                stroke-dasharray={territory.active ? undefined : "6 4"}
              />
              <text
                x={territory.labelX}
                y={territory.labelY}
                text-anchor="middle"
                fill={territory.active ? "#fde68a" : "rgba(226,232,240,0.52)"}
                font-size="11"
                font-weight="900"
                letter-spacing="2.5"
              >
                {territory.label}
              </text>
            </g>
          )}
        </For>

        <For each={routeSegments()}>
          {(seg) => {
            const isCleared = () => seg.idx < props.activeIndex;
            const isTraveling = () =>
              pedroPosition().walking && seg.idx === Math.min(animFromIdx(), props.activeIndex);
            const eased = () => easeInOutCubic(travelProgress());
            return (
              <g>
                <line
                  x1={seg.from.x}
                  y1={seg.from.y}
                  x2={seg.to.x}
                  y2={seg.to.y}
                  stroke={isCleared() && !isTraveling() ? "#34d399" : "rgba(148,163,184,0.38)"}
                  stroke-width={isCleared() && !isTraveling() ? 3.5 : 2}
                  stroke-dasharray={isCleared() && !isTraveling() ? undefined : "6 6"}
                  filter={isCleared() && !isTraveling() ? `url(#${props.id}_glow)` : undefined}
                />
                <Show when={isTraveling()}>
                  <line
                    x1={seg.from.x}
                    y1={seg.from.y}
                    x2={seg.from.x + (seg.to.x - seg.from.x) * eased()}
                    y2={seg.from.y + (seg.to.y - seg.from.y) * eased()}
                    stroke="#fbbf24"
                    stroke-width="4"
                    filter={`url(#${props.id}_glow)`}
                  />
                </Show>
              </g>
            );
          }}
        </For>
      </svg>

      <div class="absolute inset-0">
        <For each={props.nodes}>
          {(node, idx) => {
            const meta = SPRITE_META[node.spriteKey];
            const isCurrent = () => idx() === props.activeIndex;
            const isCleared = () => idx() < props.activeIndex;
            const isInspected = () => idx() === props.inspectedIndex;

            return (
              <button
                type="button"
                onClick={() => props.onInspectNode(idx())}
                onMouseEnter={() => props.onInspectNode(idx())}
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
                  </Show>

                  <div
                    class="relative overflow-hidden p-[2px] flex items-center justify-center transition-colors"
                    classList={{
                      "w-11 h-11 sm:w-13 sm:h-13": Boolean(node.isBoss),
                      "w-9 h-9 sm:w-11 sm:h-11": !node.isBoss,
                      "bg-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.7)]": isCurrent(),
                      "bg-emerald-400/90": isCleared(),
                      "bg-cyan-400": isInspected() && !isCurrent() && !isCleared(),
                      "bg-slate-500/80 group-hover:bg-amber-300":
                        !isCurrent() && !isCleared() && !isInspected(),
                    }}
                    style={{
                      "clip-path":
                        "polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)",
                    }}
                  >
                    <div
                      class="w-full h-full bg-[#0b0f18] overflow-hidden relative"
                      style={{
                        "clip-path":
                          "polygon(5.2px 0, 100% 0, 100% calc(100% - 5.2px), calc(100% - 5.2px) 100%, 0 100%, 0 5.2px)",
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
                </div>

                <div
                  class="mt-1 px-1.5 py-0.5 rounded bg-black/80 border text-[9px] font-black uppercase tracking-wider whitespace-nowrap shadow"
                  classList={{
                    "border-amber-400 text-amber-300": isCurrent(),
                    "border-emerald-500/40 text-emerald-300": isCleared(),
                    "border-sky-400 text-sky-200": isInspected() && !isCurrent() && !isCleared(),
                    "border-white/15 text-neutral-300":
                      !isCurrent() && !isCleared() && !isInspected(),
                  }}
                >
                  {node.code} • {node.shortName}
                </div>
              </button>
            );
          }}
        </For>

        <div
          class="absolute pointer-events-none z-20 -translate-x-1/2 -translate-y-full flex flex-col items-center"
          style={{
            left: `${(pedroPosition().x / 960) * 100}%`,
            top: `${((pedroPosition().y - 34 - pedroPosition().hop) / 540) * 100}%`,
          }}
        >
          <img
            src={PEDRO_PORTRAIT_URL}
            alt="Pedro Ivo"
            class="w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.9)] object-cover"
          />
          <div class="w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-amber-300 -mt-0.5" />
        </div>
      </div>

      <div class="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-1 max-w-md">
        <div class="inline-flex items-center gap-2">
          <span
            class="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-[0.2em] text-white shadow"
            style={{ background: props.badgeColor }}
          >
            {props.badgeText}
          </span>
          <span class="text-[10px] font-mono font-bold text-amber-300/90 uppercase tracking-widest">
            {props.progressText}
          </span>
        </div>
        <h2 class="text-lg sm:text-2xl font-black tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
          {props.title}
        </h2>
        <div class="text-[11px] text-neutral-300/90 drop-shadow">{props.subtitle}</div>
      </div>

      <div class="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex items-end justify-between gap-2.5 pointer-events-none">
        <Show when={inspectedNode()}>
          {(node) => (
            <div class="arcade-panel arcade-panel-accent pointer-events-auto flex items-center gap-2.5 p-2 sm:p-2.5 max-w-md">
              <div class="w-12 h-12 sm:w-14 sm:h-14 bg-black/80 border border-slate-600 overflow-hidden shrink-0">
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
                  <span class="font-display text-[11px] font-black uppercase text-amber-400">
                    {node().code}
                  </span>
                  <span class="text-[10px] font-mono text-slate-400 truncate">
                    {node().metaLine}
                  </span>
                </div>
                <div class="font-display text-sm sm:text-base font-black uppercase text-white truncate">
                  {node().fullName}
                </div>
                <p class="hidden sm:line-clamp-2 text-[11px] text-slate-300 leading-snug mt-0.5">
                  {node().briefing}
                </p>
              </div>
            </div>
          )}
        </Show>

        <div class="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <div class="hidden sm:flex items-center gap-2 bg-[#0b0e16]/95 border border-slate-700 px-2.5 py-1.5">
            <img
              src={PEDRO_PORTRAIT_URL}
              alt="Pedro Ivo"
              class="w-8 h-8 border-2 border-amber-400 object-cover"
            />
            <div class="text-left">
              <div class="font-display text-xs font-black uppercase text-white leading-tight">
                PEDRO IVO
              </div>
              <div class="text-[10px] font-mono text-amber-300">{props.statusLabel}</div>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <For each={props.actions}>
              {(act, idx) => (
                <button
                  id={act.id}
                  type="button"
                  onMouseEnter={() => props.onFocusAction(idx())}
                  onClick={() => act.onTrigger()}
                  class="arcade-btn-frame text-xs sm:text-sm"
                  classList={{
                    "arcade-btn-primary px-4 sm:px-5 py-2": act.variant === "primary",
                    "arcade-btn-secondary px-3.5 py-2": act.variant === "secondary",
                    "px-3.5 py-2 text-xs": act.variant === "ghost",
                    "is-focused": props.focusedActionIndex === idx(),
                  }}
                >
                  {props.focusedActionIndex === idx() ? "▶ " : ""}
                  {act.label}
                </button>
              )}
            </For>
          </div>
          <div class="hidden sm:block text-[10px] font-mono text-slate-400">{props.navLegend}</div>
        </div>
      </div>
    </div>
  );
}

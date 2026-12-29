import {
  createEffect,
  createMemo,
  createSignal,
  For,
  type JSX,
  onCleanup,
  onMount,
  Show,
} from "solid-js";
import { getPortraitBgStyle } from "../../platform/assets";
import type { PlayerId } from "../../game/types";
import type {
  CampaignMapAction,
  CampaignMapNode,
  CampaignMapTerritory,
} from "../campaign-map-types";

interface CampaignMapOverlayProps {
  id: string;
  visible: boolean;
  playerKey?: PlayerId;
  backdropImageUrl?: string;
  worldWidth?: number;
  worldHeight?: number;
  badgeText: string;
  badgeColor: string;
  progressText?: string;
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
  topRightSlot?: JSX.Element;
  sidePanel?: JSX.Element;
  sideFooter?: JSX.Element;
  defaultChapterZoom?: boolean;
  showKeyHints?: boolean;
  compactLandscape?: boolean;
  actions: readonly CampaignMapAction[];
  onInspectNode: (index: number) => void;
  onFocusAction: (index: number) => void;
}

const TRAVEL_DURATION_MS = 920;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3.2;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function CampaignMapOverlay(props: CampaignMapOverlayProps) {
  const worldW = () => props.worldWidth ?? 960;
  const worldH = () => props.worldHeight ?? 540;

  const [travelProgress, setTravelProgress] = createSignal(1);
  const [animFromIdx, setAnimFromIdx] = createSignal(0);
  const [vpW, setVpW] = createSignal(0);
  const [vpH, setVpH] = createSignal(0);
  const [zoom, setZoom] = createSignal(1);
  const [camX, setCamX] = createSignal(0);
  const [camY, setCamY] = createSignal(0);
  const [dragging, setDragging] = createSignal(false);
  const [initializedZoom, setInitializedZoom] = createSignal(false);
  const [mobileTab, setMobileTab] = createSignal<"map" | "enemy">("map");
  const [isNarrowScreen, setIsNarrowScreen] = createSignal(
    typeof window !== "undefined" ? window.innerWidth < 768 : false,
  );

  let rafId = 0;
  let dragStartX = 0;
  let dragStartY = 0;
  let camStartX = 0;
  let camStartY = 0;
  let lastCenteredIdx = -1;
  let lastViewportSig = "";
  let viewportEl: HTMLDivElement | undefined;
  const activePointers = new Map<number, { x: number; y: number }>();
  let pinchStartDist = 0;
  let pinchStartZoom = 1;

  const fitScale = createMemo(() => {
    const w = vpW();
    const h = vpH();
    if (w <= 0 || h <= 0) return 0.5;
    return Math.min(w / worldW(), h / worldH());
  });

  const maxZoom = createMemo(() => Math.max(MAX_ZOOM, 1.15 / Math.max(0.08, fitScale())));

  const chapterZoomLevel = createMemo(() => {
    const fs = Math.max(0.08, fitScale());
    if (worldW() <= 1100) {
      return Math.round(Math.max(1.35, Math.min(maxZoom(), 0.72 / fs)) * 100) / 100;
    }
    const idealScale = Math.max(vpW() / 640, vpW() < 520 ? 0.72 : 0.45);
    return Math.round(Math.max(1.8, Math.min(maxZoom(), idealScale / fs)) * 100) / 100;
  });

  const actualScale = createMemo(() => fitScale() * zoom());

  const inspectedNode = createMemo(
    () => props.nodes[props.inspectedIndex] ?? props.nodes[props.activeIndex] ?? props.nodes[0],
  );

  function clampCamera(tx: number, ty: number, scale: number): { x: number; y: number } {
    const scaledW = worldW() * scale;
    const scaledH = worldH() * scale;
    const w = vpW();
    const h = vpH();
    const clampedX =
      scaledW <= w ? (w - scaledW) / 2 : Math.max(w - scaledW - 18, Math.min(18, tx));
    const clampedY =
      scaledH <= h ? (h - scaledH) / 2 : Math.max(h - scaledH - 18, Math.min(18, ty));
    return { x: clampedX, y: clampedY };
  }

  function centerOnNode(node: CampaignMapNode | undefined, targetZoom: number): void {
    const scale = fitScale() * targetZoom;
    if (!node) {
      const c = clampCamera(0, 0, scale);
      setCamX(c.x);
      setCamY(c.y);
      return;
    }
    const targetTx = vpW() / 2 - node.x * scale;
    const targetTy = vpH() / 2 - node.y * scale;
    const c = clampCamera(targetTx, targetTy, scale);
    setCamX(c.x);
    setCamY(c.y);
  }

  function applyZoomAt(nextZoom: number, focalX?: number, focalY?: number): void {
    const clamped = Math.round(Math.max(MIN_ZOOM, Math.min(maxZoom(), nextZoom)) * 100) / 100;
    const oldScale = actualScale();
    const newScale = fitScale() * clamped;
    const fx = focalX ?? vpW() / 2;
    const fy = focalY ?? vpH() / 2;
    const worldPtX = (fx - camX()) / oldScale;
    const worldPtY = (fy - camY()) / oldScale;
    const nextCam = clampCamera(fx - worldPtX * newScale, fy - worldPtY * newScale, newScale);
    setZoom(clamped);
    setCamX(nextCam.x);
    setCamY(nextCam.y);
  }

  function recenterOnFocused(): void {
    centerOnNode(inspectedNode(), zoom());
  }

  onMount(() => {
    const measure = () => {
      if (!viewportEl) return;
      const rect = viewportEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setVpW(rect.width);
        setVpH(rect.height);
      }
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && viewportEl) ro.observe(viewportEl);

    const onKeyDown = (e: KeyboardEvent) => {
      if (!props.visible) return;
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "SELECT")) return;
      const k = e.key.toLowerCase();
      if (k === "z") {
        e.preventDefault();
        recenterOnFocused();
      } else if (k === "+" || k === "=") {
        e.preventDefault();
        applyZoomAt(zoom() + 0.35);
      } else if (k === "-" || k === "_") {
        e.preventDefault();
        applyZoomAt(zoom() - 0.35);
      }
    };

    const onResize = () => setIsNarrowScreen(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKeyDown);
    onCleanup(() => {
      ro?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
    });
  });

  createEffect(() => {
    if (!props.visible) {
      setInitializedZoom(false);
      setMobileTab("map");
      lastCenteredIdx = -1;
      lastViewportSig = "";
      return;
    }
    const tab = mobileTab();
    if (tab === "map" && viewportEl) {
      const rect = viewportEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setVpW(rect.width);
        setVpH(rect.height);
      }
    }
    const w = vpW();
    const h = vpH();
    if (w <= 0 || h <= 0) return;
    const idx = props.inspectedIndex;
    const vpSig = `${Math.round(w)}x${Math.round(h)}`;
    if (!initializedZoom() || vpSig !== lastViewportSig) {
      const wantChapterZoom = props.defaultChapterZoom || (w < 520 && worldW() <= 1100);
      const startZ = wantChapterZoom ? chapterZoomLevel() : 1;
      setZoom(startZ);
      setInitializedZoom(true);
      lastCenteredIdx = idx;
      lastViewportSig = vpSig;
      centerOnNode(props.nodes[idx] ?? inspectedNode(), startZ);
      return;
    }
    if (idx !== lastCenteredIdx) {
      lastCenteredIdx = idx;
      centerOnNode(props.nodes[idx] ?? inspectedNode(), zoom());
    }
  });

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

  function onWheel(e: WheelEvent): void {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    if (viewportEl) {
      const rect = viewportEl.getBoundingClientRect();
      applyZoomAt(zoom() + delta, e.clientX - rect.left, e.clientY - rect.top);
    } else {
      applyZoomAt(zoom() + delta);
    }
  }

  function canPan(): boolean {
    const scale = actualScale();
    return worldW() * scale > vpW() + 2 || worldH() * scale > vpH() + 2;
  }

  function onPointerDown(e: PointerEvent): void {
    const target = e.target as HTMLElement | null;
    if (target?.closest("button")) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      const p0 = pts[0];
      const p1 = pts[1];
      if (p0 && p1) {
        pinchStartDist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        pinchStartZoom = zoom();
        setDragging(false);
      }
      return;
    }

    if (!canPan()) return;
    setDragging(true);
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    camStartX = camX();
    camStartY = camY();
  }

  function onPointerMove(e: PointerEvent): void {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activePointers.size === 2 && pinchStartDist > 0) {
      const pts = [...activePointers.values()];
      const p0 = pts[0];
      const p1 = pts[1];
      if (p0 && p1 && viewportEl) {
        const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const rect = viewportEl.getBoundingClientRect();
        const midX = (p0.x + p1.x) / 2 - rect.left;
        const midY = (p0.y + p1.y) / 2 - rect.top;
        applyZoomAt(pinchStartZoom * (dist / pinchStartDist), midX, midY);
      }
      return;
    }
    if (!dragging()) return;
    const c = clampCamera(
      camStartX + (e.clientX - dragStartX),
      camStartY + (e.clientY - dragStartY),
      actualScale(),
    );
    setCamX(c.x);
    setCamY(c.y);
  }

  function onPointerUp(e: PointerEvent): void {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) {
      pinchStartDist = 0;
    }
    if (activePointers.size === 0) {
      setDragging(false);
    }
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      return;
    }
  }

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
    if (!fromNode || !toNode) return { x: worldW() / 2, y: worldH() / 2, hop: 0, walking: false };

    const raw = travelProgress();
    const eased = easeInOutCubic(raw);
    const x = fromNode.x + (toNode.x - fromNode.x) * eased;
    const y = fromNode.y + (toNode.y - fromNode.y) * eased;
    const walking = raw < 1;
    const hop = walking ? Math.abs(Math.sin(raw * Math.PI * 5)) * 16 : 0;
    return { x, y, hop, walking };
  });

  const isCompactLandscape = () => Boolean(props.compactLandscape);
  const useDockedMobileFooter = () => isNarrowScreen() && !isCompactLandscape();
  const showHints = () => props.showKeyHints !== false;

  return (
    <div
      id={props.id}
      class="absolute inset-0 z-20 bg-[#060911] text-white overflow-hidden select-none flex"
      classList={{
        "flex-row": Boolean(props.sidePanel) && isCompactLandscape(),
        "flex-col md:flex-row": Boolean(props.sidePanel) && !isCompactLandscape(),
        "flex-col": !props.sidePanel,
        hidden: !props.visible,
      }}
    >
      <Show when={Boolean(props.sidePanel) && !isCompactLandscape()}>
        <div class="md:hidden shrink-0 bg-[#070a10] border-b border-slate-800 px-2.5 pt-2 pb-1.5 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="inline-flex items-center gap-1.5 flex-wrap">
                <small
                  class="px-1.5 py-0.5 rounded font-black uppercase tracking-[0.14em] text-white leading-none text-xs"
                  style={{ background: props.badgeColor }}
                >
                  {props.badgeText}
                </small>
                <span class="font-display text-sm font-black uppercase text-white truncate">
                  {props.title}
                </span>
              </div>
            </div>
            <Show when={props.progressText}>
              {(pt) => (
                <small class="font-mono font-bold text-amber-300/90 uppercase text-xs shrink-0">
                  {pt()}
                </small>
              )}
            </Show>
          </div>
          <div class="grid grid-cols-2 border border-slate-700/90 bg-[#0c101a]">
            <button
              type="button"
              onClick={() => setMobileTab("map")}
              class="arcade-tab py-1 text-sm"
              classList={{ "is-active": mobileTab() === "map" }}
            >
              MAPA
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("enemy")}
              class="arcade-tab py-1 text-sm truncate px-1"
              classList={{ "is-active": mobileTab() === "enemy" }}
            >
              {inspectedNode()?.shortName ? `INIMIGO · ${inspectedNode()?.shortName}` : "INIMIGO"}
            </button>
          </div>
        </div>
      </Show>

      <Show when={!props.sidePanel}>
        <div
          class="shrink-0 bg-[#070a10] border-b border-slate-800 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5"
          classList={{ "md:hidden": !isCompactLandscape() }}
        >
          <div class="min-w-0 flex items-center gap-1.5 flex-wrap">
            <small
              class="px-1.5 py-0.5 rounded font-black uppercase tracking-[0.12em] text-white leading-none text-xs shrink-0"
              style={{ background: props.badgeColor }}
            >
              {props.badgeText}
            </small>
            <span class="font-display text-sm font-black uppercase text-white truncate">
              {props.title}
            </span>
            <Show when={props.progressText}>
              {(pt) => (
                <small class="font-mono font-bold text-amber-300/90 uppercase text-xs shrink-0">
                  {pt()}
                </small>
              )}
            </Show>
          </div>
          <Show when={props.topRightSlot}>
            <div class="shrink-0">{props.topRightSlot}</div>
          </Show>
        </div>
      </Show>

      <div
        class="flex-1 min-w-0 min-h-0 flex flex-col"
        classList={{
          "hidden md:flex":
            Boolean(props.sidePanel) && !isCompactLandscape() && mobileTab() !== "map",
        }}
      >
        <Show when={Boolean(props.sidePanel) && isCompactLandscape()}>
          <div class="shrink-0 bg-[#070a10] border-b border-slate-800 px-2 py-1 flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 min-w-0">
              <small
                class="px-1.5 py-0.5 rounded font-black uppercase tracking-[0.12em] text-white leading-none text-[11px] shrink-0"
                style={{ background: props.badgeColor }}
              >
                {props.badgeText}
              </small>
              <span class="font-display text-sm font-black uppercase text-white truncate">
                {props.title}
              </span>
            </div>
            <Show when={props.progressText}>
              {(pt) => (
                <small class="font-mono font-bold text-amber-300/90 uppercase text-[11px] shrink-0">
                  {pt()}
                </small>
              )}
            </Show>
          </div>
        </Show>

        <div
          ref={viewportEl}
          onWheel={onWheel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          class="relative flex-1 min-h-0 overflow-hidden touch-none"
          classList={{
            "cursor-grab": canPan() && !dragging(),
            "cursor-grabbing": dragging(),
          }}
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
                "radial-gradient(ellipse at 50% 45%, rgba(24,34,54,0.62) 0%, rgba(9,13,22,0.94) 72%, rgba(5,7,12,0.99) 100%)",
            }}
          />

          <div
            class="absolute top-0 left-0 origin-top-left"
            style={{
              width: `${worldW()}px`,
              height: `${worldH()}px`,
              transform: `translate(${camX()}px, ${camY()}px) scale(${actualScale()})`,
              transition: dragging() ? "none" : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <svg
              viewBox={`0 0 ${worldW()} ${worldH()}`}
              class="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <defs>
                <pattern
                  id={`${props.id}_grid`}
                  width="64"
                  height="64"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 64 0 L 0 0 0 64"
                    fill="none"
                    stroke="rgba(148,163,184,0.08)"
                    stroke-width="1"
                  />
                </pattern>
                <filter id={`${props.id}_glow`}>
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <For each={props.territories}>
                  {(territory) => (
                    <clipPath id={`${props.id}_clip_${territory.id}`}>
                      <path d={territory.path} />
                    </clipPath>
                  )}
                </For>
              </defs>

              <rect width={worldW()} height={worldH()} fill={`url(#${props.id}_grid)`} />

              <g opacity="0.16" stroke="rgba(251,191,36,0.45)" fill="none" stroke-width="1.2">
                <line
                  x1="0"
                  y1={worldH() / 2}
                  x2={worldW()}
                  y2={worldH() / 2}
                  stroke-dasharray="8 16"
                />
                <line
                  x1="0"
                  y1={worldH() * 0.25}
                  x2={worldW()}
                  y2={worldH() * 0.25}
                  stroke-dasharray="4 18"
                />
                <line
                  x1="0"
                  y1={worldH() * 0.75}
                  x2={worldW()}
                  y2={worldH() * 0.75}
                  stroke-dasharray="4 18"
                />
              </g>

              <For each={props.territories}>
                {(territory) => (
                  <g>
                    <Show when={territory.imageUrl}>
                      {(imgUrl) => (
                        <g clip-path={`url(#${props.id}_clip_${territory.id})`}>
                          <image
                            href={imgUrl()}
                            x={territory.labelX - 280}
                            y={80}
                            width="560"
                            height="500"
                            preserveAspectRatio="xMidYMid slice"
                            opacity={territory.active ? "0.52" : "0.3"}
                          />
                        </g>
                      )}
                    </Show>
                    <path
                      d={territory.path}
                      fill={territory.fill}
                      stroke={territory.active ? "#fbbf24" : territory.stroke}
                      stroke-width={territory.active ? 3.5 : 2}
                      stroke-dasharray={territory.active ? undefined : "8 6"}
                    />
                  </g>
                )}
              </For>

              <For each={routeSegments()}>
                {(seg) => {
                  const isCleared = () => seg.idx < props.activeIndex;
                  const isTraveling = () =>
                    pedroPosition().walking &&
                    seg.idx === Math.min(animFromIdx(), props.activeIndex);
                  const eased = () => easeInOutCubic(travelProgress());
                  return (
                    <g>
                      <line
                        x1={seg.from.x}
                        y1={seg.from.y}
                        x2={seg.to.x}
                        y2={seg.to.y}
                        stroke={
                          isCleared() && !isTraveling() ? "#34d399" : "rgba(226,232,240,0.42)"
                        }
                        stroke-width={isCleared() && !isTraveling() ? 5 : 3}
                        stroke-dasharray={isCleared() && !isTraveling() ? undefined : "9 7"}
                        filter={
                          isCleared() && !isTraveling() ? `url(#${props.id}_glow)` : undefined
                        }
                      />
                      <Show when={isTraveling()}>
                        <line
                          x1={seg.from.x}
                          y1={seg.from.y}
                          x2={seg.from.x + (seg.to.x - seg.from.x) * eased()}
                          y2={seg.from.y + (seg.to.y - seg.from.y) * eased()}
                          stroke="#fbbf24"
                          stroke-width="6"
                          filter={`url(#${props.id}_glow)`}
                        />
                      </Show>
                    </g>
                  );
                }}
              </For>
            </svg>

            <div class="absolute inset-0">
              <For each={props.territories}>
                {(territory) => {
                  const parts = () => territory.label.split(" • ");
                  return (
                    <div
                      class="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none px-3 py-1 rounded border text-center leading-tight max-w-[230px]"
                      style={{
                        left: `${territory.labelX}px`,
                        top: `${territory.labelY}px`,
                        "background-color": "rgba(7, 10, 16, 0.88)",
                        "border-color": territory.active ? "#fbbf24" : territory.stroke,
                      }}
                    >
                      <Show
                        when={parts().length > 1}
                        fallback={
                          <div
                            class="text-base font-black tracking-[0.14em] uppercase"
                            style={{ color: territory.active ? "#fde68a" : "#e2e8f0" }}
                          >
                            {territory.label}
                          </div>
                        }
                      >
                        <small
                          class="block font-black tracking-[0.18em] uppercase opacity-75"
                          style={{ color: territory.active ? "#fde68a" : "#cbd5e1" }}
                        >
                          {parts()[0]}
                        </small>
                        <div
                          class="text-base font-black tracking-[0.12em] uppercase"
                          style={{ color: territory.active ? "#fde68a" : "#e2e8f0" }}
                        >
                          {parts().slice(1).join(" • ")}
                        </div>
                      </Show>
                    </div>
                  );
                }}
              </For>
              <For each={props.nodes}>
                {(node, idx) => {
                  const isCurrent = () => idx() === props.activeIndex;
                  const isCleared = () => !node.locked && idx() < props.activeIndex;
                  const isInspected = () => idx() === props.inspectedIndex;

                  return (
                    <button
                      type="button"
                      onClick={() => props.onInspectNode(idx())}
                      class="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus:outline-none"
                      style={{
                        left: `${node.x}px`,
                        top: `${node.y}px`,
                      }}
                    >
                      <div
                        class="relative inline-flex items-center justify-center"
                        style={
                          isCurrent()
                            ? { filter: "drop-shadow(0 0 12px rgba(251, 191, 36, 0.85))" }
                            : undefined
                        }
                      >
                        <Show when={isCurrent()}>
                          <span
                            class="absolute -inset-1.5 bg-amber-300/75 animate-pulse pointer-events-none"
                            style={{
                              "clip-path":
                                "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)",
                            }}
                          />
                        </Show>

                        <div
                          class="relative overflow-hidden p-[2.5px] flex items-center justify-center transition-colors"
                          classList={{
                            "w-16 h-16": Boolean(node.isBoss),
                            "w-14 h-14": !node.isBoss && !node.locked,
                            "w-12 h-12": Boolean(node.locked),
                            "bg-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.8)]": isCurrent(),
                            "bg-emerald-400": isCleared(),
                            "bg-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.7)]":
                              isInspected() && !isCurrent() && !isCleared(),
                            "bg-slate-600/90 group-hover:bg-amber-300":
                              !isCurrent() && !isCleared() && !isInspected(),
                          }}
                          style={{
                            "clip-path":
                              "polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)",
                          }}
                        >
                          <div
                            class="w-full h-full bg-[#0b0f18] overflow-hidden relative flex items-center justify-center"
                            style={{
                              "clip-path":
                                "polygon(6.5px 0, 100% 0, 100% calc(100% - 6.5px), calc(100% - 6.5px) 100%, 0 100%, 0 6.5px)",
                            }}
                          >
                            <Show
                              when={!node.locked && node.spriteKey}
                              fallback={
                                <span class="font-display text-2xl font-black text-amber-400/85">
                                  ?
                                </span>
                              }
                            >
                              {(key) => (
                                <div class="w-full h-full" style={getPortraitBgStyle(key())} />
                              )}
                            </Show>
                            <Show when={isCleared()}>
                              <div class="absolute inset-0 bg-emerald-950/65 flex items-center justify-center">
                                <small class="font-black text-emerald-300 tracking-wider">KO</small>
                              </div>
                            </Show>
                          </div>
                        </div>
                      </div>

                      <small
                        class="block mt-1 px-2 py-0.5 rounded bg-black/90 border font-black uppercase tracking-wider whitespace-nowrap shadow-md"
                        classList={{
                          "border-amber-400 text-amber-300": isCurrent(),
                          "border-emerald-500/50 text-emerald-300": isCleared(),
                          "border-cyan-400 text-cyan-200":
                            isInspected() && !isCurrent() && !isCleared(),
                          "border-slate-600 text-slate-400": Boolean(node.locked) && !isInspected(),
                          "border-white/20 text-slate-200":
                            !node.locked && !isCurrent() && !isCleared() && !isInspected(),
                        }}
                      >
                        {node.code} • {node.shortName}
                      </small>
                    </button>
                  );
                }}
              </For>

              <div
                class="absolute pointer-events-none z-20 -translate-x-1/2 -translate-y-full flex flex-col items-center"
                style={{
                  left: `${pedroPosition().x}px`,
                  top: `${pedroPosition().y - 46 - pedroPosition().hop}px`,
                }}
              >
                <div
                  role="img"
                  aria-label={props.playerKey === "pedro_evil" ? "Pedro Evil Dourado" : "Pedro Ivo"}
                  class="w-10 h-10 rounded-full border-2 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.95)]"
                  style={getPortraitBgStyle(props.playerKey ?? "pedro")}
                />
                <div class="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-amber-300 -mt-0.5" />
              </div>
            </div>
          </div>

          <Show when={!isCompactLandscape()}>
            <div class="hidden md:flex absolute top-2.5 left-2.5 z-10 pointer-events-none flex-col gap-0.5 max-w-xs sm:max-w-md bg-[#070a10]/85 border border-slate-700/70 px-3 py-2 backdrop-blur-xs">
              <div class="inline-flex items-center gap-2 flex-wrap">
                <small
                  class="px-2 py-0.5 rounded font-black uppercase tracking-[0.18em] text-white shadow leading-none"
                  style={{ background: props.badgeColor }}
                >
                  {props.badgeText}
                </small>
                <Show when={props.progressText}>
                  {(pt) => (
                    <small class="font-mono font-bold text-amber-300/90 uppercase tracking-widest">
                      {pt()}
                    </small>
                  )}
                </Show>
              </div>
              <h2 class="text-base sm:text-lg font-black tracking-tight text-white">
                {props.title}
              </h2>
              <small class="text-slate-300/90 leading-snug">{props.subtitle}</small>
            </div>
          </Show>

          <Show when={props.topRightSlot && !isCompactLandscape()}>
            <div class="hidden md:block absolute top-2.5 right-2.5 z-10 pointer-events-auto">
              {props.topRightSlot}
            </div>
          </Show>

          <div class="absolute bottom-2.5 left-2.5 z-10 pointer-events-auto flex items-center gap-1 bg-[#090b10]/92 border border-slate-700/90 px-1.5 py-1">
            <button
              type="button"
              aria-label="Diminuir zoom (-)"
              title="Diminuir zoom (-)"
              onClick={() => applyZoomAt(zoom() - 0.35)}
              class="w-7 h-7 inline-flex items-center justify-center bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-base font-mono font-black text-amber-300 cursor-pointer"
            >
              −
            </button>
            <button
              type="button"
              aria-label="Aumentar zoom (+)"
              title="Aumentar zoom (+)"
              onClick={() => applyZoomAt(zoom() + 0.35)}
              class="w-7 h-7 inline-flex items-center justify-center bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-base font-mono font-black text-amber-300 cursor-pointer"
            >
              +
            </button>
            <button
              type="button"
              aria-label="Centralizar no selecionado"
              title="Centralizar no selecionado"
              onClick={() => recenterOnFocused()}
              class="h-7 px-2 inline-flex items-center justify-center gap-1 bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
            >
              <svg
                viewBox="0 0 16 16"
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="4.2" />
                <line x1="8" y1="1.2" x2="8" y2="3.5" />
                <line x1="8" y1="12.5" x2="8" y2="14.8" />
                <line x1="1.2" y1="8" x2="3.5" y2="8" />
                <line x1="12.5" y1="8" x2="14.8" y2="8" />
              </svg>
              <Show when={showHints()}>
                <small class="font-mono font-black opacity-85 leading-none">Z</small>
              </Show>
            </button>
          </div>

          <Show when={!props.sidePanel && !isCompactLandscape()}>
            <div class="hidden md:flex absolute bottom-2.5 left-2.5 right-2.5 z-10 items-end justify-between gap-2.5 pointer-events-none">
              <Show when={inspectedNode()}>
                {(node) => (
                  <div class="arcade-panel arcade-panel-accent pointer-events-auto flex items-center gap-2.5 p-2.5 max-w-md mb-10 min-w-0">
                    <div class="w-12 h-12 sm:w-14 sm:h-14 bg-black/80 border border-slate-600 overflow-hidden shrink-0 flex items-center justify-center">
                      <Show
                        when={node().spriteKey}
                        fallback={
                          <span class="font-display text-xl font-black text-amber-400">?</span>
                        }
                      >
                        {(key) => <div class="w-full h-full" style={getPortraitBgStyle(key())} />}
                      </Show>
                    </div>
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <small class="font-display font-black uppercase text-amber-400">
                          {node().code}
                        </small>
                        <small class="font-mono text-slate-400 truncate">{node().metaLine}</small>
                      </div>
                      <div class="font-display text-base font-black uppercase text-white truncate">
                        {node().fullName}
                      </div>
                      <small class="hidden sm:line-clamp-2 text-slate-300 leading-snug mt-0.5">
                        {node().briefing}
                      </small>
                    </div>
                  </div>
                )}
              </Show>

              <div class="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
                <div class="hidden sm:flex items-center gap-2 bg-[#0b0e16]/95 border border-slate-700 px-2.5 py-1.5">
                  <div
                    role="img"
                    aria-label={
                      props.playerKey === "pedro_evil" ? "Pedro Evil Dourado" : "Pedro Ivo"
                    }
                    class="w-9 h-9 border-2 border-amber-400"
                    style={getPortraitBgStyle(props.playerKey ?? "pedro")}
                  />
                  <div class="text-left">
                    <div class="font-display text-base font-black uppercase text-white leading-tight">
                      {props.playerKey === "pedro_evil" ? "PEDRO EVIL" : "PEDRO IVO"}
                    </div>
                    <small class="block font-mono text-amber-300">{props.statusLabel}</small>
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
                        class="arcade-btn-frame text-base whitespace-nowrap"
                        classList={{
                          "arcade-btn-primary px-4 sm:px-5 py-2": act.variant === "primary",
                          "arcade-btn-secondary px-3.5 py-2": act.variant === "secondary",
                          "px-3.5 py-2": act.variant === "ghost",
                          "is-focused": props.focusedActionIndex === idx(),
                        }}
                      >
                        {props.focusedActionIndex === idx() ? "▶ " : ""}
                        {act.label}
                      </button>
                    )}
                  </For>
                </div>
                <Show when={showHints() && props.navLegend}>
                  <small class="hidden sm:block font-mono text-slate-400">{props.navLegend}</small>
                </Show>
              </div>
            </div>
          </Show>
        </div>
      </div>

      <Show when={!props.sidePanel}>
        <div
          class="shrink-0 bg-[#070a10] border-t border-slate-800 px-2.5 py-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          classList={{ "md:hidden": !isCompactLandscape() }}
        >
          <Show when={inspectedNode()}>
            {(node) => (
              <div class="flex items-center gap-2 min-w-0 flex-1">
                <div class="w-9 h-9 bg-black/80 border border-slate-600 overflow-hidden shrink-0 flex items-center justify-center">
                  <Show
                    when={node().spriteKey}
                    fallback={
                      <span class="font-display text-base font-black text-amber-400">?</span>
                    }
                  >
                    {(key) => <div class="w-full h-full" style={getPortraitBgStyle(key())} />}
                  </Show>
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5">
                    <small class="font-display font-black uppercase text-amber-400 text-xs shrink-0">
                      {node().code}
                    </small>
                    <span class="font-display text-sm font-black uppercase text-white truncate">
                      {node().fullName}
                    </span>
                  </div>
                  <small class="block font-mono text-slate-400 truncate text-xs">
                    {props.statusLabel} • {node().metaLine}
                  </small>
                </div>
              </div>
            )}
          </Show>

          <div class="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
            <For each={props.actions}>
              {(act, idx) => (
                <button
                  id={act.id ? `${act.id}_mobile` : undefined}
                  type="button"
                  onMouseEnter={() => props.onFocusAction(idx())}
                  onClick={() => act.onTrigger()}
                  class="arcade-btn-frame text-xs sm:text-sm whitespace-nowrap"
                  classList={{
                    "arcade-btn-primary px-3 py-1.5 flex-1 sm:flex-none": act.variant === "primary",
                    "arcade-btn-secondary px-2.5 py-1.5": act.variant === "secondary",
                    "px-2.5 py-1.5": act.variant === "ghost",
                    "is-focused": props.focusedActionIndex === idx(),
                  }}
                >
                  {props.focusedActionIndex === idx() ? "▶ " : ""}
                  {act.compactLabel ?? act.label}
                </button>
              )}
            </For>
          </div>
        </div>
      </Show>

      <Show when={props.sidePanel}>
        <div
          class="shrink-0 bg-[#070a10] border-slate-800/90 flex-col min-h-0"
          classList={{
            "w-[272px] sm:w-[300px] md:w-[324px] h-full p-1.5 gap-1.5 border-l flex":
              isCompactLandscape(),
            "w-full md:w-[38%] lg:w-[36%] md:h-full p-2 sm:p-2.5 gap-2 md:border-l hidden md:flex":
              !isCompactLandscape() && mobileTab() !== "enemy",
            "w-full md:w-[38%] lg:w-[36%] md:h-full p-2 sm:p-2.5 gap-2 md:border-l flex flex-1":
              !isCompactLandscape() && mobileTab() === "enemy",
          }}
        >
          <div class="flex-1 min-h-0 flex flex-col">{props.sidePanel}</div>
          <Show when={props.sideFooter && !useDockedMobileFooter()}>
            <div class="shrink-0">{props.sideFooter}</div>
          </Show>
        </div>
      </Show>

      <Show when={props.sideFooter && useDockedMobileFooter()}>
        <div class="shrink-0 p-2 bg-[#070a10] border-t border-slate-800/90">{props.sideFooter}</div>
      </Show>
    </div>
  );
}

import { createEffect, createSignal, onCleanup } from "solid-js";
import type { GameController } from "../../app/controller";
import { ARENA_HEIGHT, ARENA_WIDTH } from "../../game/constants";
import type { StageId } from "../../game/types";

interface GalleryStageViewerProps {
  controller: GameController;
  stageId: StageId;
  title: string;
  subtitle: string;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 0.25;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function GalleryStageViewer(props: GalleryStageViewerProps) {
  let canvasRef: HTMLCanvasElement | undefined;
  let viewportRef: HTMLDivElement | undefined;

  const [playing, setPlaying] = createSignal(true);
  const [autoPan, setAutoPan] = createSignal(true);
  const [zoom, setZoom] = createSignal(1);
  const [panX, setPanX] = createSignal(0);
  const [panY, setPanY] = createSignal(0);
  const [cameraX, setCameraX] = createSignal(0);
  const [dragging, setDragging] = createSignal(false);

  let dragPointerId: number | null = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let startPanX = 0;
  let startPanY = 0;
  let startCameraX = 0;

  function clampPan(nextX: number, nextY: number, z: number): { x: number; y: number } {
    const maxX = ((z - 1) * ARENA_WIDTH) / 2;
    const maxY = ((z - 1) * ARENA_HEIGHT) / 2;
    return {
      x: clamp(nextX, -maxX, maxX),
      y: clamp(nextY, -maxY, maxY),
    };
  }

  function applyZoom(nextZoom: number): void {
    const clampedZ = clamp(Math.round(nextZoom * 100) / 100, MIN_ZOOM, MAX_ZOOM);
    setZoom(clampedZ);
    const clamped = clampPan(panX(), panY(), clampedZ);
    setPanX(clamped.x);
    setPanY(clamped.y);
  }

  function resetView(): void {
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setCameraX(0);
  }

  createEffect(() => {
    const _stage = props.stageId;
    void _stage;
    resetView();
  });

  createEffect(() => {
    const stageId = props.stageId;
    let tick = 0;
    let rafId = 0;

    const frame = () => {
      const canvas = canvasRef;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          if (playing()) tick++;

          let cx = cameraX();
          if (autoPan() && !dragging() && playing()) {
            cx = Math.sin(tick * 0.015) * 0.92;
            setCameraX(cx);
          }

          ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
          ctx.save();
          const z = zoom();
          ctx.translate(ARENA_WIDTH * 0.5 + panX(), ARENA_HEIGHT * 0.5 + panY());
          ctx.scale(z, z);
          ctx.translate(-ARENA_WIDTH * 0.5, -ARENA_HEIGHT * 0.5);
          props.controller.renderStagePreview(ctx, stageId, tick, cx, true);
          ctx.restore();
        }
      }
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    onCleanup(() => window.cancelAnimationFrame(rafId));
  });

  function handleWheel(e: WheelEvent): void {
    e.preventDefault();
    const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
    applyZoom(zoom() + delta);
  }

  function handlePointerDown(e: PointerEvent): void {
    if (e.button !== 0) return;
    const el = viewportRef;
    if (!el) return;
    el.setPointerCapture(e.pointerId);
    dragPointerId = e.pointerId;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    startPanX = panX();
    startPanY = panY();
    startCameraX = cameraX();
    setDragging(true);
    setAutoPan(false);
  }

  function handlePointerMove(e: PointerEvent): void {
    if (dragPointerId !== e.pointerId) return;
    const el = viewportRef;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    const z = zoom();

    if (z > 1) {
      const scaleX = ARENA_WIDTH / rect.width;
      const scaleY = ARENA_HEIGHT / rect.height;
      const clamped = clampPan(startPanX + dx * scaleX, startPanY + dy * scaleY, z);
      setPanX(clamped.x);
      setPanY(clamped.y);
    }

    const nextCx = clamp(startCameraX - dx / (rect.width * 0.42), -1, 1);
    setCameraX(nextCx);
  }

  function handlePointerUp(e: PointerEvent): void {
    if (dragPointerId !== e.pointerId) return;
    dragPointerId = null;
    setDragging(false);
  }

  return (
    <div class="flex-1 sm:col-span-8 flex flex-col gap-1.5 min-h-0">
      <div class="flex items-center justify-between gap-1 flex-wrap shrink-0">
        <div class="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            class="arcade-btn-frame px-2 py-1 sm:py-0.5 text-xs sm:text-sm"
            classList={{ "is-active": playing() }}
          >
            {playing() ? "⏸ Pausar" : "▶ Tocar"}
          </button>
          <button
            type="button"
            onClick={() => setAutoPan((v) => !v)}
            class="arcade-btn-frame px-2 py-1 sm:py-0.5 text-xs sm:text-sm"
            classList={{ "is-active": autoPan() }}
          >
            Auto Pan
          </button>
        </div>

        <div class="flex items-center gap-1">
          <button
            type="button"
            title="Diminuir zoom"
            onClick={() => applyZoom(zoom() - ZOOM_STEP)}
            class="arcade-btn-frame px-2 py-1 sm:py-0.5 text-xs sm:text-sm"
          >
            −
          </button>
          <small class="font-mono font-bold text-amber-300 w-10 text-center text-xs sm:text-sm">
            {Math.round(zoom() * 100)}%
          </small>
          <button
            type="button"
            title="Aumentar zoom"
            onClick={() => applyZoom(zoom() + ZOOM_STEP)}
            class="arcade-btn-frame px-2 py-1 sm:py-0.5 text-xs sm:text-sm"
          >
            +
          </button>
          <button
            type="button"
            title="Centralizar vista"
            onClick={() => resetView()}
            class="arcade-btn-frame px-2 py-1 sm:py-0.5 text-xs sm:text-sm"
          >
            ↺
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        class="relative flex-1 min-h-0 bg-[#070a12] border border-slate-700 flex items-center justify-center overflow-hidden select-none touch-none"
        classList={{
          "cursor-grabbing": dragging(),
          "cursor-grab": !dragging(),
        }}
      >
        <canvas
          ref={canvasRef}
          width={ARENA_WIDTH}
          height={ARENA_HEIGHT}
          class="w-full h-full object-contain pointer-events-none"
        />
        <small class="pointer-events-none absolute bottom-1.5 left-1.5 right-1.5 truncate bg-[#090b10]/85 border border-slate-700/80 px-2 py-0.5 font-mono text-slate-300 text-xs short-landscape:hidden">
          Arraste p/ mover câmera • +/- p/ zoom • X:{cameraX().toFixed(2)}
        </small>
      </div>

      <div class="bg-[#090b10] border border-slate-800 px-2.5 py-1.5 short-landscape:py-1 shrink-0">
        <div class="font-display text-sm sm:text-base font-black uppercase text-amber-300 truncate">
          {props.title}
        </div>
        <small class="block text-slate-400 text-xs sm:text-sm truncate">{props.subtitle}</small>
      </div>
    </div>
  );
}

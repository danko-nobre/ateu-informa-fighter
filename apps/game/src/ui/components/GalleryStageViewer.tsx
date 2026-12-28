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
  const [autoParallax, setAutoParallax] = createSignal(true);
  const [zoom, setZoom] = createSignal(1);
  const [panX, setPanX] = createSignal(0);
  const [panY, setPanY] = createSignal(0);
  const [parallaxX, setParallaxX] = createSignal(0);
  const [parallaxY, setParallaxY] = createSignal(0);
  const [dragging, setDragging] = createSignal(false);

  let dragPointerId: number | null = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let startPanX = 0;
  let startPanY = 0;
  let startParallaxX = 0;
  let startParallaxY = 0;
  let jumpPulseTicks = 0;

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
    setParallaxX(0);
    setParallaxY(0);
    jumpPulseTicks = 0;
  }

  function triggerJumpPreview(): void {
    jumpPulseTicks = 44;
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

          let px = parallaxX();
          let py = parallaxY();

          if (jumpPulseTicks > 0) {
            const progress = 1 - jumpPulseTicks / 44;
            py = Math.sin(progress * Math.PI);
            jumpPulseTicks--;
            setParallaxY(py);
          } else if (autoParallax() && !dragging() && playing()) {
            px = Math.sin(tick * 0.015) * 0.92;
            const jumpCycle = tick % 240;
            py = jumpCycle < 44 ? Math.sin((jumpCycle / 44) * Math.PI) : 0;
            setParallaxX(px);
            setParallaxY(py);
          }

          ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
          ctx.save();
          const z = zoom();
          ctx.translate(ARENA_WIDTH * 0.5 + panX(), ARENA_HEIGHT * 0.5 + panY());
          ctx.scale(z, z);
          ctx.translate(-ARENA_WIDTH * 0.5, -ARENA_HEIGHT * 0.5);
          props.controller.renderStagePreview(ctx, stageId, tick, { x: px, y: py }, true);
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
    startParallaxX = parallaxX();
    startParallaxY = parallaxY();
    setDragging(true);
    setAutoParallax(false);
    jumpPulseTicks = 0;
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

    const nextPx = clamp(startParallaxX - dx / (rect.width * 0.42), -1, 1);
    const nextPy = clamp(startParallaxY + dy / (rect.height * 0.35), 0, 1);
    setParallaxX(nextPx);
    setParallaxY(nextPy);
  }

  function handlePointerUp(e: PointerEvent): void {
    if (dragPointerId !== e.pointerId) return;
    dragPointerId = null;
    setDragging(false);
  }

  return (
    <div class="col-span-8 flex flex-col gap-1.5 min-h-0">
      <div class="flex items-center justify-between gap-1 flex-wrap shrink-0">
        <div class="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            class="arcade-btn-frame px-2 py-0.5 text-[10px]"
            classList={{ "is-active": playing() }}
          >
            {playing() ? "⏸ Pausar" : "▶ Tocar"}
          </button>
          <button
            type="button"
            onClick={() => setAutoParallax((v) => !v)}
            class="arcade-btn-frame px-2 py-0.5 text-[10px]"
            classList={{ "is-active": autoParallax() }}
          >
            Auto Parallax
          </button>
          <button
            type="button"
            onClick={() => triggerJumpPreview()}
            class="arcade-btn-frame px-2 py-0.5 text-[10px]"
          >
            Testar Pulo
          </button>
        </div>

        <div class="flex items-center gap-1">
          <button
            type="button"
            title="Diminuir zoom"
            onClick={() => applyZoom(zoom() - ZOOM_STEP)}
            class="arcade-btn-frame px-2 py-0.5 text-[10px]"
          >
            −
          </button>
          <span class="font-mono text-[10px] font-bold text-amber-300 w-10 text-center">
            {Math.round(zoom() * 100)}%
          </span>
          <button
            type="button"
            title="Aumentar zoom"
            onClick={() => applyZoom(zoom() + ZOOM_STEP)}
            class="arcade-btn-frame px-2 py-0.5 text-[10px]"
          >
            +
          </button>
          <button
            type="button"
            title="Centralizar vista"
            onClick={() => resetView()}
            class="arcade-btn-frame px-2 py-0.5 text-[10px]"
          >
            Reset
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
        <div class="pointer-events-none absolute bottom-1.5 left-1.5 bg-[#090b10]/85 border border-slate-700/80 px-1.5 py-0.5 text-[9.5px] font-mono text-slate-300">
          Arraste p/ pan & parallax • Scroll p/ zoom • X:{parallaxX().toFixed(2)} Y:
          {parallaxY().toFixed(2)}
        </div>
      </div>

      <div class="bg-[#090b10] border border-slate-800 px-2.5 py-1.5 shrink-0">
        <div class="font-display text-xs font-black uppercase text-amber-300">{props.title}</div>
        <div class="text-[10px] text-slate-400">{props.subtitle}</div>
      </div>
    </div>
  );
}

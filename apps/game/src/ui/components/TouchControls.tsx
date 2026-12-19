import { createSignal } from "solid-js";
import type { GameController } from "../../app/controller";
import { isInMatchPhase, isTouchControlsEnabled } from "../../app/store";
import type { ActionType } from "../../game/types";

interface TouchControlsProps {
  controller: GameController;
}

export function TouchControls(props: TouchControlsProps) {
  const ui = () => props.controller.uiStore.ui;
  const [knobOffset, setKnobOffset] = createSignal({ x: 0, y: 0 });
  let stickBaseRef: HTMLDivElement | undefined;
  let stickPointerId: number | null = null;

  const isVisible = () => isTouchControlsEnabled(ui()) && isInMatchPhase(ui().phase);

  function resetStick(): void {
    stickPointerId = null;
    setKnobOffset({ x: 0, y: 0 });
    props.controller.touchInput.left = false;
    props.controller.touchInput.right = false;
    props.controller.touchInput.up = false;
    props.controller.touchInput.down = false;
  }

  function updateStick(clientX: number, clientY: number): void {
    if (!stickBaseRef) return;
    const rect = stickBaseRef.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.34;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    const dead = maxR * 0.28;
    props.controller.touchInput.left = dx < -dead;
    props.controller.touchInput.right = dx > dead;
    props.controller.touchInput.up = dy < -maxR * 0.45;
    props.controller.touchInput.down = dy > maxR * 0.4;
  }

  function onStickDown(e: PointerEvent): void {
    e.preventDefault();
    stickPointerId = e.pointerId;
    stickBaseRef?.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  }

  function onStickMove(e: PointerEvent): void {
    if (e.pointerId !== stickPointerId) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  }

  function onStickEnd(e: PointerEvent): void {
    if (e.pointerId === stickPointerId) resetStick();
  }

  function onActionDown(action: ActionType, e: PointerEvent): void {
    e.preventDefault();
    props.controller.triggerQteOrAction(action);
  }

  return (
    <div
      id="touchControls"
      class="absolute inset-0 z-10 pointer-events-none select-none"
      classList={{ hidden: !isVisible() }}
    >
      <div class="pointer-events-auto absolute top-2 right-2 flex items-center gap-1.5">
        <button
          id="mobileFullscreenBtn"
          type="button"
          onClick={() => props.controller.toggleFullscreen()}
          class="px-2.5 py-1 rounded-md bg-black/65 border border-white/25 text-[11px] font-bold text-white"
        >
          {ui().fullscreen ? "Sair" : "Tela cheia"}
        </button>
        <button
          id="landscapeMenuBtn"
          type="button"
          onClick={() => props.controller.goMenu()}
          class="hidden px-2.5 py-1 rounded-md bg-black/65 border border-white/25 text-[11px] font-bold text-white"
        >
          Menu
        </button>
      </div>

      <div
        ref={stickBaseRef}
        id="stickBase"
        onPointerDown={onStickDown}
        onPointerMove={onStickMove}
        onPointerUp={onStickEnd}
        onPointerCancel={onStickEnd}
        class="pointer-events-auto absolute bottom-3 left-3 sm:bottom-5 sm:left-5 w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-white/15 border-2 border-white/40 backdrop-blur-[1px] flex items-center justify-center touch-none"
      >
        <div class="absolute top-1.5 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[7px] border-l-transparent border-r-transparent border-b-amber-300/70" />
        <div class="absolute bottom-1.5 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[7px] border-l-transparent border-r-transparent border-t-amber-300/70" />
        <div class="absolute left-1.5 w-0 h-0 border-t-[5px] border-b-[5px] border-r-[7px] border-t-transparent border-b-transparent border-r-amber-300/70" />
        <div class="absolute right-1.5 w-0 h-0 border-t-[5px] border-b-[5px] border-l-[7px] border-t-transparent border-b-transparent border-l-amber-300/70" />
        <div
          id="stickKnob"
          style={{ transform: `translate(${knobOffset().x}px, ${knobOffset().y}px)` }}
          class="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-red-600/75 border-2 border-white/75 shadow-lg transition-transform duration-75"
        />
      </div>

      <div class="pointer-events-auto absolute bottom-3 right-3 sm:bottom-5 sm:right-5 w-32 h-28 sm:w-44 sm:h-36 touch-none">
        <button
          type="button"
          data-maction="punch"
          onPointerDown={(e) => onActionDown("punch", e)}
          class="arcade-btn absolute bottom-12 left-0 sm:bottom-14 sm:left-1 w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-emerald-500/65 active:bg-emerald-400/90 border-2 border-white/80 text-white font-black text-xs sm:text-sm shadow-lg"
        >
          SOCO
        </button>
        <button
          type="button"
          data-maction="kick"
          onPointerDown={(e) => onActionDown("kick", e)}
          class="arcade-btn absolute bottom-0 left-3 w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-blue-500/65 active:bg-blue-400/90 border-2 border-white/80 text-white font-black text-xs sm:text-sm shadow-lg"
        >
          CHUTE
        </button>
        <button
          type="button"
          data-maction="special"
          onPointerDown={(e) => onActionDown("special", e)}
          class="arcade-btn absolute bottom-14 right-0 sm:bottom-16 sm:right-0 w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-amber-400/70 active:bg-amber-300/95 border-2 border-white/80 text-neutral-950 font-black text-xs sm:text-sm shadow-lg"
        >
          SP
        </button>
        <button
          id="mobileSuperBtn"
          type="button"
          data-maction="super"
          onPointerDown={(e) => onActionDown("super", e)}
          class="arcade-btn absolute bottom-1 right-1 w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-red-600/70 active:bg-red-500/95 border-2 border-white/80 text-white font-black text-xs sm:text-sm shadow-lg"
          classList={{
            "ring-4 ring-amber-300 animate-pulse": ui().superReady,
          }}
        >
          BAN
        </button>
      </div>
    </div>
  );
}

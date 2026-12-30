import { createSignal, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { isActiveCombatPhase, isTouchControlsEnabled } from "../../app/store";
import type { ActionType } from "../../game/types";
import { ACTION_ICON_PATHS } from "../action-icons";

interface TouchControlsProps {
  controller: GameController;
}

export function TouchControls(props: TouchControlsProps) {
  const ui = () => props.controller.uiStore.ui;
  const [knobOffset, setKnobOffset] = createSignal({ x: 0, y: 0 });
  let stickBaseRef: HTMLDivElement | undefined;
  let stickPointerId: number | null = null;

  const isVisible = () =>
    !ui().paused &&
    isTouchControlsEnabled(ui()) &&
    isActiveCombatPhase(ui().phase, ui().brawlerPhase);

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
    if (action === "super" && !ui().superReady && ui().exReady) {
      props.controller.triggerQteOrAction("ex");
      return;
    }
    props.controller.triggerQteOrAction(action);
  }

  function onGrabDown(e: PointerEvent): void {
    e.preventDefault();
    props.controller.performGrabAction();
  }

  return (
    <div
      id="touchControls"
      class="touch-controls fixed inset-0 z-20 pointer-events-none select-none"
      classList={{ hidden: !isVisible() }}
    >
      <div class="touch-top-bar pointer-events-none absolute inset-x-0 bottom-2 flex items-center justify-center gap-2">
        <button
          id="mobileFullscreenBtn"
          type="button"
          onClick={() => props.controller.toggleFullscreen()}
          class="pointer-events-auto arcade-btn-frame px-2.5 py-1 text-xs whitespace-nowrap shrink-0"
        >
          {ui().fullscreen ? "SAIR" : "TELA CHEIA"}
        </button>
        <button
          id="landscapeMenuBtn"
          type="button"
          onClick={() => props.controller.togglePause()}
          class="hidden pointer-events-auto arcade-btn-frame px-2.5 py-1 text-xs whitespace-nowrap shrink-0"
        >
          PAUSA
        </button>
      </div>

      <div class="touch-pad-row contents">
        <div
          ref={stickBaseRef}
          id="stickBase"
          onPointerDown={onStickDown}
          onPointerMove={onStickMove}
          onPointerUp={onStickEnd}
          onPointerCancel={onStickEnd}
          class="touch-stick pointer-events-auto absolute bottom-[15%] left-3 sm:left-5 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white/15 border-2 border-white/40 backdrop-blur-[1px] flex items-center justify-center touch-none"
        >
          <div class="absolute top-1.5 w-0 h-0 border-l-[4px] border-r-[4px] border-b-[6px] border-l-transparent border-r-transparent border-b-amber-300/70" />
          <div class="absolute bottom-1.5 w-0 h-0 border-l-[4px] border-r-[4px] border-t-[6px] border-l-transparent border-r-transparent border-t-amber-300/70" />
          <div class="absolute left-1.5 w-0 h-0 border-t-[4px] border-b-[4px] border-r-[6px] border-t-transparent border-b-transparent border-r-amber-300/70" />
          <div class="absolute right-1.5 w-0 h-0 border-t-[4px] border-b-[4px] border-l-[6px] border-t-transparent border-b-transparent border-l-amber-300/70" />
          <div
            id="stickKnob"
            style={{ transform: `translate(${knobOffset().x}px, ${knobOffset().y}px)` }}
            class="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-red-600/75 border-2 border-white/75 shadow-lg transition-transform duration-75"
          />
        </div>

        <div class="touch-actions pointer-events-auto absolute bottom-[15%] right-3 sm:right-5 w-28 h-28 sm:w-36 sm:h-36 touch-none">
          <Show when={ui().phase !== "brawler"}>
            <button
              type="button"
              data-maction="grab"
              aria-label="Agarrar"
              title="Agarrar (J+K)"
              onPointerDown={onGrabDown}
              class="arcade-btn absolute top-1 -left-11 sm:-left-12 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-orange-500/80 active:bg-orange-400 border-2 border-white/80 text-neutral-950 font-display font-black text-[10px] sm:text-xs leading-none shadow-lg flex items-center justify-center"
            >
              AGR
            </button>

            <button
              type="button"
              data-maction="unique"
              aria-label="Ação Única"
              title="Ação Única (U)"
              onPointerDown={(e) => onActionDown("unique", e)}
              class="arcade-btn absolute bottom-1 -left-11 sm:-left-12 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-cyan-400/80 active:bg-cyan-300 border-2 border-white/85 text-neutral-950 shadow-lg flex items-center justify-center"
            >
              <svg
                viewBox="0 0 512 512"
                fill="currentColor"
                class="w-4 h-4 sm:w-5 sm:h-5"
                aria-hidden="true"
              >
                <path d={ACTION_ICON_PATHS.unique} />
              </svg>
            </button>
          </Show>

          <button
            type="button"
            data-maction="taunt"
            aria-label="Provocar"
            title="Provocar"
            onPointerDown={(e) => onActionDown("taunt", e)}
            class="arcade-btn absolute -top-8 right-0 sm:-top-10 sm:right-0.5 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-purple-600/75 active:bg-purple-500/95 border-2 border-white/80 text-white shadow-lg flex items-center justify-center"
          >
            <svg
              viewBox="0 0 512 512"
              fill="currentColor"
              class="w-4 h-4 sm:w-5 sm:h-5"
              aria-hidden="true"
            >
              <path d={ACTION_ICON_PATHS.taunt} />
            </svg>
          </button>

          <button
            type="button"
            data-maction="special"
            aria-label="Especial"
            title="Especial"
            onPointerDown={(e) => onActionDown("special", e)}
            class="arcade-btn absolute top-0 left-1/2 -translate-x-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-amber-400/75 active:bg-amber-300/95 border-2 border-white/85 text-neutral-950 shadow-lg flex items-center justify-center"
          >
            <svg
              viewBox="0 0 512 512"
              fill="currentColor"
              class="w-5 h-5 sm:w-6 sm:h-6"
              aria-hidden="true"
            >
              <path d={ACTION_ICON_PATHS.special} />
            </svg>
          </button>

          <button
            type="button"
            data-maction="punch"
            aria-label="Soco"
            title="Soco"
            onPointerDown={(e) => onActionDown("punch", e)}
            class="arcade-btn absolute top-1/2 left-0 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-emerald-500/70 active:bg-emerald-400/95 border-2 border-white/85 text-white shadow-lg flex items-center justify-center"
          >
            <svg
              viewBox="0 0 512 512"
              fill="currentColor"
              class="w-5 h-5 sm:w-6 sm:h-6"
              aria-hidden="true"
            >
              <path d={ACTION_ICON_PATHS.punch} />
            </svg>
          </button>

          <button
            type="button"
            data-maction="kick"
            aria-label="Chute"
            title="Chute"
            onPointerDown={(e) => onActionDown("kick", e)}
            class="arcade-btn absolute bottom-0 left-1/2 -translate-x-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-blue-500/70 active:bg-blue-400/95 border-2 border-white/85 text-white shadow-lg flex items-center justify-center"
          >
            <svg
              viewBox="0 0 512 512"
              fill="currentColor"
              class="w-5 h-5 sm:w-6 sm:h-6"
              aria-hidden="true"
            >
              <path d={ACTION_ICON_PATHS.kick} />
            </svg>
          </button>

          <button
            id="mobileSuperBtn"
            type="button"
            data-maction="super"
            aria-label={!ui().superReady && ui().exReady ? "EX 50%" : "Ultimate"}
            title={!ui().superReady && ui().exReady ? "EX 50%" : "Ultimate"}
            onPointerDown={(e) => onActionDown("super", e)}
            class="arcade-btn absolute top-1/2 right-0 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-white/85 shadow-lg flex items-center justify-center"
            classList={{
              "bg-red-600/80 active:bg-red-500/95 text-white": ui().superReady || !ui().exReady,
              "bg-amber-400/90 active:bg-amber-300 text-neutral-950 ring-2 ring-amber-200":
                !ui().superReady && ui().exReady,
              "ring-4 ring-amber-300 animate-pulse": ui().superReady,
            }}
          >
            <svg
              viewBox="0 0 512 512"
              fill="currentColor"
              class="w-5 h-5 sm:w-6 sm:h-6"
              aria-hidden="true"
            >
              <path
                d={
                  !ui().superReady && ui().exReady ? ACTION_ICON_PATHS.ex : ACTION_ICON_PATHS.super
                }
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

import { onCleanup, onMount, Show } from "solid-js";
import type { GameController } from "../app/controller";
import { startGameLoop } from "../app/loop";
import { ARENA_HEIGHT, ARENA_WIDTH } from "../game/constants";
import { BrawlerOverlay } from "./components/BrawlerOverlay";
import { ChannelBar } from "./components/ChannelBar";
import { KeycastOverlay } from "./components/KeycastOverlay";
import { LiveChat } from "./components/LiveChat";
import { MenuOverlay } from "./components/MenuOverlay";
import { MoveListPanel } from "./components/MoveListPanel";
import { PauseOverlay } from "./components/PauseOverlay";
import { PerfProfilerOverlay } from "./components/PerfProfilerOverlay";
import { ResultOverlay } from "./components/ResultOverlay";
import { TouchControls } from "./components/TouchControls";
import { TowerOverlay } from "./components/TowerOverlay";

interface AppProps {
  controller: GameController;
}

export function App(props: AppProps) {
  let canvasRef: HTMLCanvasElement | undefined;
  let appShellRef: HTMLDivElement | undefined;

  onMount(() => {
    if (appShellRef) {
      props.controller.setFullscreenTarget(appShellRef);
    }
    if (!canvasRef) return;
    const stopLoop = startGameLoop(canvasRef, props.controller);
    onCleanup(() => {
      props.controller.setFullscreenTarget(null);
      stopLoop();
    });
  });

  return (
    <div
      ref={appShellRef}
      id="appShell"
      class="w-full max-w-[1920px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px] gap-3 items-stretch lg:h-[calc(100dvh-1.5rem)]"
    >
      <div id="playerColumn" class="flex flex-col gap-2 min-w-0 lg:h-full">
        <div
          id="playerWrap"
          class="player-wrap relative bg-black overflow-hidden border-2 border-[var(--border)] shadow-2xl aspect-video w-full lg:flex-1 lg:min-h-0 lg:aspect-auto flex items-center justify-center"
        >
          <div id="stageFrame" class="stage-frame relative overflow-hidden">
            <canvas
              ref={canvasRef}
              id="gameCanvas"
              width={ARENA_WIDTH}
              height={ARENA_HEIGHT}
              class="w-full h-full block"
            />
            <KeycastOverlay controller={props.controller} />
            <MenuOverlay controller={props.controller} />
            <TowerOverlay controller={props.controller} />
            <BrawlerOverlay controller={props.controller} />
            <ResultOverlay controller={props.controller} />
            <PauseOverlay controller={props.controller} />
            <Show when={props.controller.uiStore.ui.moveListOpen}>
              <div class="absolute inset-0 z-40 bg-[#07090f]/[0.92] flex flex-col items-center justify-center p-2 sm:p-4 short-landscape:p-1.5 text-white overflow-hidden">
                <MoveListPanel
                  controller={props.controller}
                  onClose={() => props.controller.closeMoveList()}
                />
              </div>
            </Show>
            <PerfProfilerOverlay controller={props.controller} />
          </div>
        </div>

        <ChannelBar controller={props.controller} />
      </div>

      <LiveChat controller={props.controller} />
      <TouchControls controller={props.controller} />
    </div>
  );
}

import { onCleanup, onMount } from "solid-js";
import type { GameController } from "../app/controller";
import { startGameLoop } from "../app/loop";
import { ARENA_HEIGHT, ARENA_WIDTH } from "../game/constants";
import { ChannelBar } from "./components/ChannelBar";
import { LiveChat } from "./components/LiveChat";
import { MenuOverlay } from "./components/MenuOverlay";
import { ResultOverlay } from "./components/ResultOverlay";
import { TouchControls } from "./components/TouchControls";
import { TowerOverlay } from "./components/TowerOverlay";

interface AppProps {
  controller: GameController;
}

export function App(props: AppProps) {
  let canvasRef: HTMLCanvasElement | undefined;

  onMount(() => {
    if (!canvasRef) return;
    const stopLoop = startGameLoop(canvasRef, props.controller);
    onCleanup(stopLoop);
  });

  return (
    <div
      id="appShell"
      class="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch"
    >
      <div class="lg:col-span-9 flex flex-col gap-2 min-w-0">
        <div
          id="playerWrap"
          class="relative bg-black rounded-xl overflow-hidden border border-[var(--border)] shadow-2xl aspect-video w-full"
        >
          <canvas
            ref={canvasRef}
            id="gameCanvas"
            width={ARENA_WIDTH}
            height={ARENA_HEIGHT}
            class="w-full h-full block"
          />
          <TouchControls controller={props.controller} />
          <MenuOverlay controller={props.controller} />
          <TowerOverlay controller={props.controller} />
          <ResultOverlay controller={props.controller} />
        </div>

        <ChannelBar controller={props.controller} />
      </div>

      <LiveChat controller={props.controller} />
    </div>
  );
}

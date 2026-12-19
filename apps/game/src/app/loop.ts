import { MAX_STEPS_PER_FRAME, STEP_MS } from "../game/constants";
import { stepGame } from "../game/step";
import { detectIsMobileDevice } from "../platform/input/device";
import { renderGame } from "../render/renderer";
import type { GameController } from "./controller";

const AMBIENT_CHAT_INTERVAL_MS = 5000;

export function startGameLoop(canvas: HTMLCanvasElement, controller: GameController): () => void {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Could not initialize 2D canvas context");
  }
  const ctx: CanvasRenderingContext2D = context;

  let rafId = 0;
  let lastFrameTime: number | null = null;
  let stepAccumulator = 0;
  let wasGamepadConnected = controller.gamepad.hasConnectedPad();

  function pollGamepadIntoController(): void {
    const res = controller.gamepad.poll(controller.state.phase === "menu");

    if (res.connected !== wasGamepadConnected) {
      wasGamepadConnected = res.connected;
      if (res.connected) {
        controller.setInputMode("gamepad");
      } else if (controller.uiStore.ui.activeInputMode === "gamepad") {
        controller.setInputMode(detectIsMobileDevice() ? "mobile" : "desktop");
      }
    }

    if (!res.connected) {
      controller.gamepadInput.left = false;
      controller.gamepadInput.right = false;
      controller.gamepadInput.up = false;
      controller.gamepadInput.down = false;
      return;
    }

    controller.gamepadInput.left = res.directions.left;
    controller.gamepadInput.right = res.directions.right;
    controller.gamepadInput.up = res.directions.up;
    controller.gamepadInput.down = res.directions.down;

    if (res.activeInput) {
      controller.setInputMode("gamepad");
    }

    const { phase } = controller.state;
    if (phase === "menu") {
      if (res.menuDelta !== 0) {
        controller.selectOpponent(controller.state.selectedOppIndex + res.menuDelta);
      }
      if (res.confirmPressed) controller.openArcadeTower(0);
      else if (res.quickStartPressed) controller.startQuickMatch();
      return;
    }

    if (phase === "tower") {
      if (res.confirmPressed || res.quickStartPressed) controller.startCurrentTowerFight();
      else if (res.cancelPressed) controller.goMenu();
      return;
    }

    if (phase === "match_end") {
      if (res.confirmPressed) {
        if (controller.state.lastResult?.canAdvanceTower) controller.advanceTower();
        else controller.rematch();
      } else if (res.cancelPressed) {
        controller.goMenu();
      }
      return;
    }

    if (phase === "fight") {
      if (res.pausePressed) {
        controller.goMenu();
        return;
      }
      if (
        res.qtePressed &&
        controller.state.screenCrack &&
        !controller.state.screenCrack.resolved
      ) {
        controller.triggerQteOrAction("punch");
        return;
      }
      if (res.fightAction) {
        controller.performPlayerAction(res.fightAction);
      }
    }
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;

    if (controller.uiStore.ui.activeInputMode !== "desktop" && !detectIsMobileDevice()) {
      controller.setInputMode("desktop");
    }

    const { phase } = controller.state;
    if (phase === "tower" && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      controller.startCurrentTowerFight();
      return;
    }

    if (e.key === "Escape" && phase !== "menu") {
      controller.goMenu();
      return;
    }

    if (phase !== "fight") return;

    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
      e.preventDefault();
    }

    if (k === "a" || k === "arrowleft") controller.keyboardInput.left = true;
    if (k === "d" || k === "arrowright") controller.keyboardInput.right = true;
    if (k === "w" || k === "arrowup") controller.keyboardInput.up = true;
    if (k === "s" || k === "arrowdown") controller.keyboardInput.down = true;

    if (k === "j" || k === "z") controller.triggerQteOrAction("punch");
    else if (k === "k" || k === "x") controller.performPlayerAction("kick");
    else if (k === "l" || k === "c") controller.performPlayerAction("special");
    else if (k === "u" || k === "v" || k === " ") controller.triggerQteOrAction("super");
    else if (k === "t") controller.performPlayerAction("taunt");
  }

  function onKeyUp(e: KeyboardEvent): void {
    const k = e.key.toLowerCase();
    if (k === "a" || k === "arrowleft") controller.keyboardInput.left = false;
    if (k === "d" || k === "arrowright") controller.keyboardInput.right = false;
    if (k === "w" || k === "arrowup") controller.keyboardInput.up = false;
    if (k === "s" || k === "arrowdown") controller.keyboardInput.down = false;
  }

  function onTouchStart(): void {
    controller.setInputMode("mobile");
  }

  function onGamepadConnected(): void {
    wasGamepadConnected = true;
    controller.setInputMode("gamepad");
    controller.pushSystemChat(
      "🎮 Controle conectado! (D-Pad/Stick + X/A Soco, B Chute, Y Xingar, R1/R2 BAN)",
      { name: "SISTEMA", color: "#34d399" },
    );
  }

  function onGamepadDisconnected(): void {
    wasGamepadConnected = false;
    controller.gamepadInput.left = false;
    controller.gamepadInput.right = false;
    controller.gamepadInput.up = false;
    controller.gamepadInput.down = false;
    controller.gamepad.reset();
    if (controller.uiStore.ui.activeInputMode === "gamepad") {
      controller.setInputMode(detectIsMobileDevice() ? "mobile" : "desktop");
    }
  }

  function onResize(): void {
    controller.setShortViewport(window.innerHeight < 520);
  }

  function onOrientationChange(): void {
    setTimeout(onResize, 120);
  }

  function frame(now: number): void {
    if (lastFrameTime === null) lastFrameTime = now;
    stepAccumulator += now - lastFrameTime;
    lastFrameTime = now;

    let steps = 0;
    while (stepAccumulator >= STEP_MS && steps < MAX_STEPS_PER_FRAME) {
      pollGamepadIntoController();
      stepGame(controller.state, controller.getCombinedInput(), controller.rng);
      controller.flushEvents();
      stepAccumulator -= STEP_MS;
      steps++;
    }
    if (steps === MAX_STEPS_PER_FRAME) stepAccumulator = 0;

    renderGame(ctx, controller.state, controller.assets, controller.rng);
    rafId = requestAnimationFrame(frame);
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("gamepadconnected", onGamepadConnected);
  window.addEventListener("gamepaddisconnected", onGamepadDisconnected);
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", onOrientationChange);

  const chatTimer = window.setInterval(
    () => controller.pushAmbientChat(),
    AMBIENT_CHAT_INTERVAL_MS,
  );
  rafId = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(rafId);
    window.clearInterval(chatTimer);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("gamepadconnected", onGamepadConnected);
    window.removeEventListener("gamepaddisconnected", onGamepadDisconnected);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("orientationchange", onOrientationChange);
  };
}

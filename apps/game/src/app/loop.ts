import { stepBrawler } from "../game/brawler/step";
import { ARENA_HEIGHT, ARENA_WIDTH, MAX_STEPS_PER_FRAME, STEP_MS } from "../game/constants";
import { stepGame } from "../game/step";
import { subscribeFullscreenChange } from "../platform/fullscreen";
import { detectIsMobileDevice } from "../platform/input/device";
import { bindKeyboardInput } from "../platform/input/keyboard";
import { renderBrawler } from "../render/brawler-renderer";
import { renderGame } from "../render/renderer";
import type { GameController } from "./controller";

const AMBIENT_CHAT_INTERVAL_MS = 2800;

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
  let prevHeldPadIds = new Set<string>();

  function pollGamepadIntoController(): void {
    const overlayActive = controller.isOverlayActive();
    const res = controller.gamepad.poll(overlayActive);

    if (res.connected !== wasGamepadConnected) {
      wasGamepadConnected = res.connected;
      if (res.connected) {
        controller.setDetectedInputMode("gamepad");
      } else if (controller.uiStore.ui.detectedInputMode === "gamepad") {
        controller.setDetectedInputMode(detectIsMobileDevice() ? "mobile" : "desktop");
      }
    }

    const nextHeldPadIds = new Set<string>();
    for (const btn of res.heldButtons) {
      nextHeldPadIds.add(btn.id);
      if (!prevHeldPadIds.has(btn.id)) {
        controller.recordKeycastPress("pad", btn.id, btn.label);
      }
    }
    for (const prevId of prevHeldPadIds) {
      if (!nextHeldPadIds.has(prevId)) {
        controller.recordKeycastRelease("pad", prevId);
      }
    }
    prevHeldPadIds = nextHeldPadIds;

    if (!res.connected) {
      controller.gamepadInput.left = false;
      controller.gamepadInput.right = false;
      controller.gamepadInput.up = false;
      controller.gamepadInput.down = false;
      return;
    }

    if (res.activeInput) {
      controller.setDetectedInputMode("gamepad");
    }

    if (overlayActive) {
      controller.gamepadInput.left = false;
      controller.gamepadInput.right = false;
      controller.gamepadInput.up = false;
      controller.gamepadInput.down = false;

      if (res.shoulderDelta !== 0) {
        controller.cycleSettingsTab(res.shoulderDelta);
      }
      if (res.navX !== 0 || res.navY !== 0) {
        controller.navigateActiveOverlay(res.navX, res.navY);
      }
      if (res.pausePressed && controller.uiStore.ui.paused) {
        controller.resumeFromPause();
      } else if (res.confirmPressed || res.quickStartPressed) {
        controller.confirmActiveOverlay();
      } else if (res.cancelPressed) {
        controller.backActiveOverlay();
      }
      return;
    }

    const { phase } = controller.state;

    if (res.pausePressed && controller.isPausable()) {
      controller.togglePause();
      return;
    }

    controller.gamepadInput.left = res.directions.left;
    controller.gamepadInput.right = res.directions.right;
    controller.gamepadInput.up =
      phase === "fight" ? res.directions.up || res.jumpHeld : res.directions.up;
    controller.gamepadInput.down = res.directions.down;

    if (phase === "brawler") {
      if (res.jumpPressed) {
        controller.triggerBrawlerJumpAction();
      }
      if (controller.brawler.phase === "fight" && res.fightAction) {
        controller.performPlayerAction(res.fightAction);
      }
      return;
    }

    if (phase === "fight") {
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

  const unbindKeyboard = bindKeyboardInput(controller.keyboardInput, {
    getPhase: () => controller.state.phase,
    isOverlayActive: () => controller.isOverlayActive(),
    onDesktopActivity: () => controller.setDetectedInputMode("desktop"),
    onKeyCastDown: (key) => controller.recordKeycastPress("key", key.toLowerCase(), key),
    onKeyCastUp: (key) => controller.recordKeycastRelease("key", key.toLowerCase()),
    onKeyCastClear: () => controller.clearKeycast(),
    onOverlayNavigate: (dx, dy) => controller.navigateActiveOverlay(dx, dy),
    onOverlayCycleTab: (delta) => controller.cycleSettingsTab(delta),
    onOverlayConfirm: () => controller.confirmActiveOverlay(),
    onOverlayBack: () => controller.backActiveOverlay(),
    onPauseToggle: () => controller.togglePause(),
    onBrawlerJump: () => controller.triggerBrawlerJumpAction(),
    onFightAction: (action) => controller.performPlayerAction(action),
    onQteOrAction: (action) => controller.triggerQteOrAction(action),
  });

  function onTouchStart(): void {
    controller.setDetectedInputMode("mobile");
  }

  function onGamepadConnected(): void {
    wasGamepadConnected = true;
    controller.setDetectedInputMode("gamepad");
    controller.pushSystemChat(
      "🎮 Controle conectado! (D-Pad/Stick Mover • A Pular • X Soco • B Chute • Y Xingar • R1/R2 Ultimate • Start Pausa)",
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
    if (controller.uiStore.ui.detectedInputMode === "gamepad") {
      controller.setDetectedInputMode(detectIsMobileDevice() ? "mobile" : "desktop");
    }
  }

  function onResize(): void {
    controller.setShortViewport(window.innerHeight < 520);
  }

  function onOrientationChange(): void {
    setTimeout(onResize, 120);
  }

  const MAX_DPR = 2;

  function syncCanvasResolution(): void {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const targetW = Math.max(ARENA_WIDTH, Math.round(rect.width * dpr));
    const targetH = Math.max(ARENA_HEIGHT, Math.round(rect.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }

  function frame(now: number): void {
    if (lastFrameTime === null) lastFrameTime = now;
    stepAccumulator += now - lastFrameTime;
    lastFrameTime = now;

    let steps = 0;
    while (stepAccumulator >= STEP_MS && steps < MAX_STEPS_PER_FRAME) {
      pollGamepadIntoController();
      if (!controller.uiStore.ui.paused) {
        if (controller.state.phase === "brawler") {
          stepBrawler(controller.brawler, controller.getCombinedInput(), controller.rng);
        } else {
          stepGame(controller.state, controller.getCombinedInput(), controller.rng);
        }
        controller.flushEvents();
      }
      stepAccumulator -= STEP_MS;
      steps++;
    }
    if (steps === MAX_STEPS_PER_FRAME) stepAccumulator = 0;

    controller.syncKeycast();
    syncCanvasResolution();
    ctx.setTransform(canvas.width / ARENA_WIDTH, 0, 0, canvas.height / ARENA_HEIGHT, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (controller.state.phase === "brawler") {
      renderBrawler(ctx, controller.brawler, controller.assets, controller.rng);
    } else {
      renderGame(ctx, controller.state, controller.assets, controller.rng);
    }
    rafId = requestAnimationFrame(frame);
  }

  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("gamepadconnected", onGamepadConnected);
  window.addEventListener("gamepaddisconnected", onGamepadDisconnected);
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", onOrientationChange);

  const unsubscribeFullscreen = subscribeFullscreenChange((active) => {
    controller.setFullscreenState(active);
  });

  const chatTimer = window.setInterval(
    () => controller.pushAmbientChat(),
    AMBIENT_CHAT_INTERVAL_MS,
  );
  rafId = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(rafId);
    window.clearInterval(chatTimer);
    unbindKeyboard();
    unsubscribeFullscreen();
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("gamepadconnected", onGamepadConnected);
    window.removeEventListener("gamepaddisconnected", onGamepadDisconnected);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("orientationchange", onOrientationChange);
  };
}

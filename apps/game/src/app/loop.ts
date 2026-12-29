import { stepBrawler } from "../game/brawler/step";
import { ARENA_HEIGHT, ARENA_WIDTH, MAX_STEPS_PER_FRAME, STEP_MS } from "../game/constants";
import { stepGame } from "../game/step";
import { subscribeFullscreenChange } from "../platform/fullscreen";
import { detectIsMobileDevice } from "../platform/input/device";
import { bindKeyboardInput } from "../platform/input/keyboard";
import { renderBrawler } from "../render/brawler-renderer";
import { renderGame } from "../render/renderer";
import type { RenderPhaseTimings } from "../render/assets-types";
import type { GameController } from "./controller";
import { isTouchControlsEnabled } from "./store";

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

  function onDebugKeyDown(e: KeyboardEvent): void {
    if (e.key === "F3") {
      e.preventDefault();
      controller.profiler.toggle();
    }
  }

  const isMobileDevice = detectIsMobileDevice();
  const MAX_DPR = 2;
  let cachedRectW = ARENA_WIDTH;
  let cachedRectH = ARENA_HEIGHT;
  let activeDpr = 1;
  let activeViewportPadX = 0;
  let lastDprMode = controller.profiler.getDprMode();
  const phaseTimings: RenderPhaseTimings = {
    stageMs: 0,
    fightersMs: 0,
    entitiesMs: 0,
    hudMs: 0,
  };

  function measureCanvasRect(): void {
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      cachedRectW = rect.width;
      cachedRectH = rect.height;
    }
  }

  function syncCanvasResolution(): void {
    const mode = controller.profiler.getDprMode();
    const rawDpr = window.devicePixelRatio || 1;
    const dpr = mode === "1x" ? 1 : Math.min(rawDpr, MAX_DPR);
    activeDpr = dpr;
    const baseAspect = ARENA_WIDTH / ARENA_HEIGHT;
    const rawAspect = cachedRectH > 0 ? cachedRectW / cachedRectH : baseAspect;
    const effectiveAspect = Math.max(baseAspect, Math.min(2.333, rawAspect));
    const logicalW = ARENA_HEIGHT * effectiveAspect;
    activeViewportPadX = Math.max(0, (logicalW - ARENA_WIDTH) * 0.5);
    const targetH =
      mode === "1x" ? ARENA_HEIGHT : Math.max(ARENA_HEIGHT, Math.round(cachedRectH * dpr));
    const targetW = Math.round(targetH * effectiveAspect);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    lastDprMode = mode;
  }

  measureCanvasRect();
  syncCanvasResolution();

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      measureCanvasRect();
      syncCanvasResolution();
    });
    resizeObserver.observe(canvas);
  }

  function isCanvasCoveredByOpaqueOverlay(): boolean {
    if (controller.state.phase === "tower") return true;
    if (controller.state.phase === "brawler" && controller.brawler.phase === "intro") return true;
    return false;
  }

  function frame(now: number): void {
    if (lastFrameTime === null) lastFrameTime = now;
    const frameDeltaMs = now - lastFrameTime;
    stepAccumulator += frameDeltaMs;
    lastFrameTime = now;

    const profEnabled = controller.profiler.isEnabled();
    const simStart = profEnabled ? performance.now() : 0;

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
    const simEnd = profEnabled ? performance.now() : 0;

    if (controller.profiler.getDprMode() !== lastDprMode) {
      measureCanvasRect();
      syncCanvasResolution();
    }

    const smoothing: ImageSmoothingQuality = isMobileDevice ? "low" : "medium";
    const skippedRender = isCanvasCoveredByOpaqueOverlay();

    phaseTimings.stageMs = 0;
    phaseTimings.fightersMs = 0;
    phaseTimings.entitiesMs = 0;
    phaseTimings.hudMs = 0;

    const renderStart = profEnabled ? performance.now() : 0;
    if (!skippedRender) {
      const scale = canvas.height / ARENA_HEIGHT;
      ctx.setTransform(scale, 0, 0, scale, activeViewportPadX * scale, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = smoothing;
      if (controller.state.phase === "brawler") {
        renderBrawler(
          ctx,
          controller.brawler,
          controller.assets,
          controller.rng,
          activeViewportPadX,
          !isTouchControlsEnabled(controller.uiStore.ui),
        );
      } else {
        renderGame(ctx, controller.state, controller.assets, controller.rng, {
          ambientFx: controller.profiler.isAmbientFxEnabled(),
          timings: profEnabled ? phaseTimings : undefined,
          viewportPadX: activeViewportPadX,
        });
      }
    }
    const renderEnd = profEnabled ? performance.now() : 0;

    if (profEnabled) {
      const isBrawler = controller.state.phase === "brawler";
      controller.profiler.recordFrame(now, {
        frameMs: frameDeltaMs,
        simMs: simEnd - simStart,
        renderMs: renderEnd - renderStart,
        timings: phaseTimings,
        canvasW: canvas.width,
        canvasH: canvas.height,
        dpr: activeDpr,
        smoothing,
        particles: isBrawler
          ? controller.brawler.particles.length
          : controller.state.particles.length,
        projectiles: isBrawler
          ? controller.brawler.projectiles.length
          : controller.state.projectiles.length,
        afterimages: isBrawler
          ? controller.brawler.afterimages.length
          : controller.state.afterimages.length,
        chatCount: controller.uiStore.ui.chatMessages.length,
        skippedRender,
      });
    }

    rafId = requestAnimationFrame(frame);
  }

  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("gamepadconnected", onGamepadConnected);
  window.addEventListener("gamepaddisconnected", onGamepadDisconnected);
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", onOrientationChange);
  window.addEventListener("keydown", onDebugKeyDown);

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
    resizeObserver?.disconnect();
    unbindKeyboard();
    unsubscribeFullscreen();
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("gamepadconnected", onGamepadConnected);
    window.removeEventListener("gamepaddisconnected", onGamepadDisconnected);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("orientationchange", onOrientationChange);
    window.removeEventListener("keydown", onDebugKeyDown);
  };
}

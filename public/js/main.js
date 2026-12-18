// ============================================================================
// GAME LOOP & STARTUP (loaded last: every other script must already be defined)
// ============================================================================
// Fixed 60 Hz simulation, decoupled from the display refresh rate, so the
// game runs at the same speed on 60, 120 and 144 Hz screens.
const STEP_MS = 1000 / 60;
const MAX_STEPS_PER_FRAME = 5; // after a stall (tab hidden, GC), don't fast-forward
let lastFrameTime = null, stepAccumulator = 0;
function loop(now) {
  if (lastFrameTime === null) lastFrameTime = now;
  stepAccumulator += now - lastFrameTime;
  lastFrameTime = now;
  let steps = 0;
  while (stepAccumulator >= STEP_MS && steps < MAX_STEPS_PER_FRAME) {
    pollGamepad(); update();
    stepAccumulator -= STEP_MS;
    steps++;
  }
  if (steps === MAX_STEPS_PER_FRAME) stepAccumulator = 0;
  render();
  requestAnimationFrame(loop);
}

updateGamepadStatus();

buildOpponentGrid();
p1 = makeFighter(true, null);
p2 = makeFighter(false, OPPONENTS[0]);
pushChat('Live iniciada! Segure PRA TRÁS para defender, ABAIXE + J/K para golpe baixo/rasteira!', { name: 'mod_do_canal', color: '#facc15' });
requestAnimationFrame(loop);

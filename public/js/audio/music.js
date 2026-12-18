// ============================================================================
// BACKGROUND MUSIC ("Pixelated Pursuit")
// ============================================================================
// Streamed by an <audio> element instead of decoded into an AudioBuffer: a
// 3-minute stereo track would take ~70 MB of memory decoded.
// Browsers only allow audio after the player interacts with the page, so the
// music starts on the first click, tap or key press. It shares the mute button
// with the sound effects, has its own on/off button (remembered between
// visits), gets quieter while a voice line plays, and pauses while the tab is
// hidden.
const MUSIC = (() => {
  const VOLUME = 0.35, DUCKED_VOLUME = 0.12;
  const el = typeof Audio !== 'undefined' ? new Audio('/audio/music/pixelated_pursuit.mp3?v=1') : null;
  const STORAGE_KEY = 'aif.music';
  let unlocked = false, ducked = false;
  let enabled = true;
  try { enabled = localStorage.getItem(STORAGE_KEY) !== 'off'; } catch (_) {} // storage can be blocked
  if (el) {
    el.loop = true;
    el.preload = 'auto';
    el.volume = VOLUME;
  }

  function shouldPlay() { return el && unlocked && enabled && !SFX.muted && !document.hidden; }
  function sync() {
    if (!el) return;
    if (shouldPlay()) { if (el.paused) el.play().catch(() => {}); }
    else if (!el.paused) el.pause();
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    ['pointerdown', 'keydown', 'touchstart'].forEach(t => window.removeEventListener(t, unlock, true));
    sync();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(t => window.addEventListener(t, unlock, true));
  document.addEventListener('visibilitychange', sync);

  return {
    sync,
    // Turns the music on or off; returns whether it is now on
    toggle() {
      enabled = !enabled;
      try { localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off'); } catch (_) {}
      sync();
      return enabled;
    },
    get enabled() { return enabled; },
    // Lowers the music while a voice line plays
    duck(on) {
      ducked = on;
      if (el) el.volume = on ? DUCKED_VOLUME : VOLUME;
    },
    get playing() { return !!el && !el.paused; },
    get looping() { return !!el && el.loop; },
    get ducked() { return ducked; }
  };
})();

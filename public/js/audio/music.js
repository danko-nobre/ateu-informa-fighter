// ============================================================================
// BACKGROUND MUSIC ("Pixelated Pursuit")
// ============================================================================
// Streamed by an <audio> element instead of decoded into an AudioBuffer: a
// 3-minute stereo track would take ~70 MB of memory decoded.
// Browsers only allow audio after the player interacts with the page, so the
// music starts on the first click, tap or key press. It shares the mute button
// with the sound effects, gets quieter while a voice line plays, and pauses
// while the tab is hidden.
const MUSIC = (() => {
  const VOLUME = 0.35, DUCKED_VOLUME = 0.12;
  const el = typeof Audio !== 'undefined' ? new Audio('/audio/music/pixelated_pursuit.mp3?v=1') : null;
  let unlocked = false, ducked = false;
  if (el) {
    el.loop = true;
    el.preload = 'auto';
    el.volume = VOLUME;
  }

  function shouldPlay() { return el && unlocked && !SFX.muted && !document.hidden; }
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

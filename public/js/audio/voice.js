// ============================================================================
// ANNOUNCER VOICE CLIPS
// ============================================================================
const VOICE_SRCS = {"intro_grande_lider": "/audio/grande_lider/intro.mp3?v=19", "intro_tijolo": "/audio/tijolo/intro.mp3?v=19", "round_um": "/audio/announcer/round_um.mp3?v=19", "f50": "/audio/f50/intro.mp3?v=19", "burnout": "/audio/capitao_burnout/intro.mp3?v=19", "wo_sectario": "/audio/grande_lider/wo_sectario.mp3?v=19", "taunt_camisa": "/audio/grande_lider/taunt_camisa.mp3?v=19", "super_pedro": "/audio/pedro/super.mp3?v=19", "ko_pedro": "/audio/announcer/ko_pedro.mp3?v=19", "ko_derrota": "/audio/announcer/ko_derrota.mp3?v=19", "pedro_calma": "/audio/pedro/rants/calma.mp3?v=19", "pedro_vtnc": "/audio/pedro/rants/vtnc.mp3?v=19", "pedro_seu_cretino": "/audio/pedro/rants/seu_cretino.mp3?v=19", "pedro_anime": "/audio/pedro/rants/anime.mp3?v=19", "pedro_dce": "/audio/pedro/rants/dce.mp3?v=19", "pedro_livro": "/audio/pedro/rants/livro.mp3?v=19", "pedro_merda": "/audio/pedro/rants/merda.mp3?v=19", "pedro_taunt": "/audio/pedro/taunt.mp3?v=19", "pedro_banido": "/audio/pedro/banido.mp3?v=19"};
const VOICE = (() => {
  const buffers = {};
  let currentSrc = null, currentEl = null;
  let vctx = null, dryGain = null, wetGain = null, delayNode = null, fbGain = null;

  // Classic Street Fighter II / CPS-2 Arcade Announcer Echo presets!
  const HEAVY_ECHO = new Set(['round_um', 'wo_sectario', 'super_pedro', 'ko_pedro', 'ko_derrota', 'intro_grande_lider', 'pedro_banido']);

  function ensureEchoBus() {
    if (vctx) {
      if (vctx.state === 'suspended') vctx.resume().catch(() => {});
      return vctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      vctx = new AC();
      dryGain = vctx.createGain();
      dryGain.gain.value = 1.0;
      dryGain.connect(vctx.destination);

      delayNode = vctx.createDelay(1.0);
      delayNode.delayTime.value = 0.19;

      fbGain = vctx.createGain();
      fbGain.gain.value = 0.44;

      const lp = vctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600; // Warm 90s arcade cabinet echo tail

      wetGain = vctx.createGain();
      wetGain.gain.value = 0.48;

      delayNode.connect(lp);
      lp.connect(fbGain);
      fbGain.connect(delayNode);
      lp.connect(wetGain);
      wetGain.connect(vctx.destination);
      return vctx;
    } catch (_) {
      vctx = null;
      return null;
    }
  }

  // Clips are fetched and decoded into AudioBuffers up front, so playback starts
  // instantly instead of waiting on an <audio> element. Decoding uses an
  // OfflineAudioContext because a live AudioContext can only start after a user
  // gesture; AudioBuffers work in any context.
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const decoder = OAC ? new OAC(1, 1, 44100) : null;
  Object.entries(VOICE_SRCS).forEach(([k, src]) => {
    if (!decoder) return;
    fetch(src)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(data => new Promise((resolve, reject) => {
        const p = decoder.decodeAudioData(data, resolve, reject);
        if (p && p.then) p.then(resolve, reject);
      }))
      .then(buf => { buffers[k] = buf; })
      .catch(() => {});
  });

  // Background music (music.js, loaded after this file) gets quieter while a
  // voice line plays, and back to normal once none is playing.
  function duckMusic(on) { if (typeof MUSIC !== 'undefined') MUSIC.duck(on); }
  function voiceEnded() { if (!currentSrc && !currentEl) duckMusic(false); }

  // Fallback while a clip is still loading or if Web Audio is unavailable.
  function playFallback(key) {
    if (typeof Audio === 'undefined' || !VOICE_SRCS[key]) return;
    const a = new Audio(VOICE_SRCS[key]);
    a.volume = 0.95;
    a.onended = () => { if (currentEl === a) currentEl = null; voiceEnded(); };
    currentEl = a;
    duckMusic(true);
    a.play().catch(() => {});
  }

  return {
    play(key) {
      if (SFX.muted || !VOICE_SRCS[key]) return;
      this.stop();
      const c = ensureEchoBus();
      const buf = buffers[key];
      if (!c || !buf) { playFallback(key); return; }
      const isHeavy = HEAVY_ECHO.has(key);
      delayNode.delayTime.setValueAtTime(isHeavy ? 0.19 : 0.15, c.currentTime);
      fbGain.gain.setValueAtTime(isHeavy ? 0.44 : 0.25, c.currentTime);
      wetGain.gain.setValueAtTime(isHeavy ? 0.50 : 0.22, c.currentTime);
      const src = c.createBufferSource();
      src.buffer = buf;
      const vol = c.createGain();
      vol.gain.value = 0.95;
      src.connect(vol);
      vol.connect(dryGain);
      vol.connect(delayNode);
      src.onended = () => { if (currentSrc === src) currentSrc = null; voiceEnded(); };
      src.start();
      currentSrc = src;
      duckMusic(true);
    },
    stop() {
      if (currentSrc) {
        try { currentSrc.stop(); } catch (_) {}
        currentSrc = null;
      }
      if (currentEl) {
        try { currentEl.pause(); } catch (_) {}
        currentEl = null;
      }
      duckMusic(false);
    }
  };
})();

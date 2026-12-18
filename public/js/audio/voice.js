// ============================================================================
// ANNOUNCER VOICE CLIPS
// ============================================================================
const VOICE_SRCS = {"intro_grande_lider": "/audio/announcer/intro_grande_lider.mp3?v=19", "intro_tijolo": "/audio/announcer/intro_tijolo.mp3?v=19", "round_um": "/audio/announcer/round_um.mp3?v=19", "intro_f50": "/audio/announcer/intro_f50.mp3?v=19", "intro_capitao_burnout": "/audio/announcer/intro_capitao_burnout.mp3?v=19", "wo_sectario": "/audio/grande_lider/wo_sectario.mp3?v=19", "taunt_camisa": "/audio/grande_lider/taunt_camisa.mp3?v=19", "super_pedro": "/audio/pedro/super.mp3?v=19", "ko_pedro": "/audio/announcer/ko_pedro.mp3?v=19", "ko_derrota": "/audio/announcer/ko_derrota.mp3?v=19", "pedro_calma": "/audio/pedro/rants/calma.mp3?v=19", "pedro_vtnc": "/audio/pedro/rants/vtnc.mp3?v=19", "pedro_seu_cretino": "/audio/pedro/rants/seu_cretino.mp3?v=19", "pedro_anime": "/audio/pedro/rants/anime.mp3?v=19", "pedro_dce": "/audio/pedro/rants/dce.mp3?v=19", "pedro_livro": "/audio/pedro/rants/livro.mp3?v=19", "pedro_merda": "/audio/pedro/rants/merda.mp3?v=19", "pedro_taunt": "/audio/pedro/taunt.mp3?v=19", "pedro_banido": "/audio/pedro/banido.mp3?v=19"};
const VOICE = (() => {
  const buffers = {};
  let currentSrc = null, currentEl = null;
  let vctx = null, dryGain = null, wetGain = null, delayNode = null, fbGain = null;

  // Only the announcer gets the classic arcade echo; character lines play dry.
  const ANNOUNCER = new Set([
    'round_um', 'ko_pedro', 'ko_derrota',
    'intro_tijolo', 'intro_f50', 'intro_capitao_burnout', 'intro_grande_lider'
  ]);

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

  // Fallback while a clip is still loading or if Web Audio is unavailable.
  function playFallback(key) {
    if (typeof Audio === 'undefined' || !VOICE_SRCS[key]) return;
    const a = new Audio(VOICE_SRCS[key]);
    a.volume = 0.95;
    a.onended = () => { if (currentEl === a) currentEl = null; };
    currentEl = a;
    a.play().catch(() => {});
  }

  return {
    play(key) {
      if (SFX.muted || !VOICE_SRCS[key]) return;
      this.stop();
      const c = ensureEchoBus();
      const buf = buffers[key];
      if (!c || !buf) { playFallback(key); return; }
      const src = c.createBufferSource();
      src.buffer = buf;
      const vol = c.createGain();
      vol.gain.value = 0.95;
      src.connect(vol);
      vol.connect(dryGain);
      if (ANNOUNCER.has(key)) vol.connect(delayNode);
      src.onended = () => { if (currentSrc === src) currentSrc = null; };
      src.start();
      currentSrc = src;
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
    }
  };
})();

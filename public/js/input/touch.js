// ============================================================================
// MOBILE VIRTUAL STICK & MULTI-TOUCH CONTROLS (SF4 MOBILE STYLE)
// ============================================================================
const touchControlsEl = document.getElementById('touchControls');
const stickBase = document.getElementById('stickBase');
const stickKnob = document.getElementById('stickKnob');
const mobileSuperBtn = document.getElementById('mobileSuperBtn');
const menuTouchBtn = document.getElementById('menuTouchBtn');


// ============================================================================
// AUTO DEVICE & INPUT MODE DETECTION (Desktop Keyboard / Mobile Touch / Gamepad)
// ============================================================================
const deviceBadgeEl = document.getElementById('deviceBadge');
const landscapeMenuBtn = document.getElementById('landscapeMenuBtn');
if (landscapeMenuBtn) landscapeMenuBtn.onclick = goMenu;

function detectIsMobileDevice() {
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const maxTouch = (navigator.maxTouchPoints || 0) > 0;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  return coarse || uaMobile || (maxTouch && window.innerWidth < 1024);
}

let manualTouchOverride = null; // null = auto, true/false = user forced in menu
let activeInputMode = detectIsMobileDevice() ? 'mobile' : 'desktop'; // 'desktop' | 'mobile' | 'gamepad'

function syncResponsiveMode() {
  const isInMatch = (phase === 'fight' || phase === 'intro' || phase === 'round_end' || phase === 'wo_cutscene');
  document.body.classList.toggle('in-fight', isInMatch);

  // Determine whether virtual touch stick should be visible:
  // - If user manually toggled Touch in menu, respect it.
  // - Otherwise: show on mobile/touch ONLY when no gamepad is actively taking over!
  const showTouch = (manualTouchOverride !== null)
    ? manualTouchOverride
    : (activeInputMode === 'mobile');

  if (menuTouchBtn) menuTouchBtn.textContent = showTouch ? 'Touch: ON' : 'Touch: OFF';
  touchControlsEl.classList.toggle('hidden', !(showTouch && isInMatch));
  const kbRow = document.getElementById('kbGuideRow');
  if (kbRow) kbRow.classList.toggle('hidden', activeInputMode === 'mobile' && window.innerHeight < 520);

  if (deviceBadgeEl) {
    const label = activeInputMode === 'gamepad'
      ? 'Modo: Controle'
      : activeInputMode === 'mobile'
        ? 'Modo: Celular Touch'
        : 'Modo: Teclado PC';
    deviceBadgeEl.textContent = label;
    deviceBadgeEl.className = `px-2 py-1 rounded-md border text-[11px] font-bold ${
      activeInputMode === 'gamepad'
        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
        : activeInputMode === 'mobile'
          ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
          : 'bg-neutral-900 border-neutral-700 text-neutral-300'
    }`;
  }
}

// Switch input mode automatically based on live interaction!
window.addEventListener('touchstart', () => {
  if (activeInputMode !== 'mobile') {
    activeInputMode = 'mobile';
    syncResponsiveMode();
  }
}, { passive: true });

window.addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (activeInputMode !== 'desktop' && !detectIsMobileDevice()) {
    activeInputMode = 'desktop';
    syncResponsiveMode();
  }
});

window.addEventListener('resize', syncResponsiveMode);
window.addEventListener('orientationchange', () => setTimeout(syncResponsiveMode, 120));

function syncTouchUI() { syncResponsiveMode(); }
if (menuTouchBtn) {
  menuTouchBtn.onclick = () => {
    const currentlyShowing = (manualTouchOverride !== null) ? manualTouchOverride : (activeInputMode === 'mobile');
    manualTouchOverride = !currentlyShowing;
    syncResponsiveMode();
  };
}

let stickPointerId = null;
function resetStick() {
  stickPointerId = null;
  stickKnob.style.transform = 'translate(0px, 0px)';
  keys.left = false; keys.right = false; keys.up = false; keys.down = false;
}
function updateStick(clientX, clientY) {
  const rect = stickBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.34;
  let dx = clientX - cx, dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
  stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  const dead = maxR * 0.28;
  keys.left = dx < -dead;
  keys.right = dx > dead;
  keys.up = dy < -maxR * 0.45;
  keys.down = dy > maxR * 0.40;
}

stickBase.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  stickPointerId = e.pointerId;
  stickBase.setPointerCapture(e.pointerId);
  updateStick(e.clientX, e.clientY);
});
stickBase.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stickPointerId) return;
  e.preventDefault();
  updateStick(e.clientX, e.clientY);
});
stickBase.addEventListener('pointerup', (e) => { if (e.pointerId === stickPointerId) resetStick(); });
stickBase.addEventListener('pointercancel', (e) => { if (e.pointerId === stickPointerId) resetStick(); });

document.querySelectorAll('[data-maction]').forEach(btn => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const act = btn.dataset.maction;
    if (screenCrack && !screenCrack.resolved && screenCrack.qteTimer > 0 && (act === 'punch' || act === 'super')) {
      screenCrack.qteHits++;
      shake = 6;
      SFX.block();
      if (screenCrack.qteHits >= screenCrack.qteNeeded) {
        screenCrack.resolved = true;
        screenCrack.timer = 20;
        addFloatingText(W / 2, 195, 'RACHA ANULADO! CONTRA-ATAQUE!', '#34d399', 24);
        pushChat(`🔥 PEDRO REAGIU A TEMPO E ANULOU O RACHA DO PARTIDO!!`, { name: 'mod_do_canal', color: '#facc15' });
        applyDamage(p1, p2, 12, 8, -5, true, false);
      }
      return;
    }
    if (p1) triggerAction(p1, act);
  });
});
syncTouchUI();

// ============================================================================
// GAMEPAD / CONTROLLER SUPPORT (Xbox, PlayStation, Arcade Stick)
// ============================================================================
const gpKeys = { left: false, right: false, up: false, down: false };
let gpPrevBtns = [];
let gpNavCooldown = 0;
let gpConnected = false;
const gpStatusEl = document.getElementById('gpStatus');

function updateGamepadStatus() {
  const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
  gpConnected = pads.length > 0;
  if (gpConnected) {
    activeInputMode = 'gamepad';
  } else if (activeInputMode === 'gamepad') {
    activeInputMode = detectIsMobileDevice() ? 'mobile' : 'desktop';
  }
  syncResponsiveMode();
}
window.addEventListener('gamepadconnected', () => {
  updateGamepadStatus();
  pushChat('🎮 Controle conectado! (D-Pad/Stick + X/A Soco, B Chute, Y Xingar, R1/R2 BAN)', { name: 'SISTEMA', color: '#34d399' });
});
window.addEventListener('gamepaddisconnected', () => {
  gpKeys.left = gpKeys.right = gpKeys.up = gpKeys.down = false;
  updateGamepadStatus();
});

function pollGamepad() {
  if (!navigator.getGamepads) return;
  const pads = navigator.getGamepads();
  let pad = null;
  for (let i = 0; i < pads.length; i++) { if (pads[i] && pads[i].connected) { pad = pads[i]; break; } }
  if (!pad) {
    if (gpConnected) updateGamepadStatus();
    return;
  }
  if (!gpConnected) updateGamepadStatus();

  const b = (idx) => !!(pad.buttons[idx] && (pad.buttons[idx].pressed || pad.buttons[idx].value > 0.5));
  const justPressed = (idx) => b(idx) && !gpPrevBtns[idx];

  const axX = pad.axes[0] || 0;
  const axY = pad.axes[1] || 0;
  const left = b(14) || axX < -0.35;
  const right = b(15) || axX > 0.35;
  const up = b(12) || axY < -0.48;
  const down = b(13) || axY > 0.42;

  gpKeys.left = left; gpKeys.right = right; gpKeys.up = up; gpKeys.down = down;
  const anyGpInput = left || right || up || down || pad.buttons.some(btn => btn && (btn.pressed || btn.value > 0.5));
  if (anyGpInput && activeInputMode !== 'gamepad') {
    activeInputMode = 'gamepad';
    syncResponsiveMode();
  }

  if (gpNavCooldown > 0) gpNavCooldown--;

  if (phase === 'menu') {
    if (gpNavCooldown === 0 && (left || right)) {
      selectedOppIndex = (selectedOppIndex + (right ? 1 : -1) + OPPONENTS.length) % OPPONENTS.length;
      buildOpponentGrid();
      gpNavCooldown = 12;
    }
    if (justPressed(0) || justPressed(9)) { gameMode = 'arcade'; showTower(0); }
    else if (justPressed(2)) { startMatch('quick', selectedOppIndex); }
  } else if (phase === 'tower') {
    if (justPressed(0) || justPressed(9) || justPressed(2)) startMatch('arcade', currentOppIndex);
    else if (justPressed(1) || justPressed(8)) goMenu();
  } else if (phase === 'match_end') {
    const nextBtn = document.getElementById('nextFightBtn');
    if (justPressed(0) || justPressed(9)) {
      if (!nextBtn.classList.contains('hidden')) showTower(currentOppIndex + 1);
      else startMatch(gameMode, currentOppIndex);
    } else if (justPressed(1) || justPressed(8)) goMenu();
  } else if (phase === 'fight') {
    if (justPressed(9) || justPressed(8)) { goMenu(); }
    else {
      const punchPress = justPressed(2) || justPressed(0); // X/Square or A/Cross
      const kickPress = justPressed(1);                    // B/Circle
      const specPress = justPressed(3);                    // Y/Triangle
      const superPress = justPressed(5) || justPressed(7); // RB/R1 or RT/R2
      const tauntPress = justPressed(4) || justPressed(6); // LB/L1 or LT/L2

      if ((punchPress || superPress) && screenCrack && !screenCrack.resolved && screenCrack.qteTimer > 0) {
        screenCrack.qteHits++;
        shake = 6; SFX.block();
        if (screenCrack.qteHits >= screenCrack.qteNeeded) {
          screenCrack.resolved = true; screenCrack.timer = 20;
          addFloatingText(W / 2, 195, 'RACHA ANULADO! CONTRA-ATAQUE!', '#34d399', 24);
          pushChat(`🔥 PEDRO REAGIU A TEMPO E ANULOU O RACHA DO PARTIDO!!`, { name: 'mod_do_canal', color: '#facc15' });
          applyDamage(p1, p2, 12, 8, -5, true, false);
        }
      } else {
        if (superPress) triggerAction(p1, 'super');
        else if (specPress) triggerAction(p1, 'special');
        else if (kickPress) triggerAction(p1, 'kick');
        else if (punchPress) triggerAction(p1, 'punch');
        else if (tauntPress) triggerAction(p1, 'taunt');
      }
    }
  }

  gpPrevBtns = pad.buttons.map(btn => !!(btn && (btn.pressed || btn.value > 0.5)));
}

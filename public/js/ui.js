// ============================================================================
// UI SETUP & INPUTS
// ============================================================================
function buildOpponentGrid() {
  opponentGrid.innerHTML = '';
  OPPONENTS.forEach((opp, idx) => {
    const btn = document.createElement('button');
    const isSel = idx === selectedOppIndex;
    btn.className = `p-1.5 rounded-lg border text-center transition cursor-pointer ${
      isSel ? 'border-amber-400 bg-amber-500/20 ring-1 ring-amber-400' : 'border-neutral-700/80 bg-neutral-900/75 hover:border-neutral-500'
    }`;
    btn.innerHTML = `
      <div class="w-11 h-11 mx-auto mb-1 rounded bg-black/55 border border-neutral-700/80 overflow-hidden flex items-center justify-center">
        <div style="width:44px;height:44px;background-image:url('${SPRITE_META[opp.id].url}');background-size:400% 200%;background-position:0 0;image-rendering:pixelated;"></div>
      </div>
      <div class="text-[10px] font-black text-white truncate">${opp.shortName}</div>
    `;
    btn.onclick = () => { selectedOppIndex = idx; 
buildOpponentGrid(); };
    opponentGrid.appendChild(btn);
  });
}

function syncMuteUI() {
  const m = SFX.muted;
  menuMuteBtn.textContent = m ? 'Som: OFF' : 'Som: ON';
  barMuteBtn.textContent = m ? 'Mudo' : 'Som';
}

const menuMusicBtn = document.getElementById('menuMusicBtn');
const barMusicBtn = document.getElementById('barMusicBtn');
function syncMusicUI() {
  const on = MUSIC.enabled;
  menuMusicBtn.textContent = on ? 'Música: ON' : 'Música: OFF';
  barMusicBtn.textContent = on ? 'Música' : 'Sem música';
}
menuMusicBtn.onclick = () => { MUSIC.toggle(); syncMusicUI(); };
barMusicBtn.onclick = () => { MUSIC.toggle(); syncMusicUI(); };
syncMusicUI();

function goMenu() {
  VOICE.stop();
  phase = 'menu';
  resultOverlay.classList.add('hidden');
  towerOverlay.classList.add('hidden');
  menuOverlay.classList.remove('hidden'); if (typeof syncTouchUI === 'function') syncTouchUI();
}

document.getElementById('startArcadeBtn').onclick = () => { gameMode = 'arcade'; showTower(0); };
document.getElementById('startQuickBtn').onclick = () => startMatch('quick', selectedOppIndex);
document.getElementById('towerFightBtn').onclick = () => startMatch('arcade', currentOppIndex);
document.getElementById('towerMenuBtn').onclick = goMenu;
document.getElementById('nextFightBtn').onclick = () => showTower(currentOppIndex + 1);
document.getElementById('rematchBtn').onclick = () => startMatch(gameMode, currentOppIndex);
document.getElementById('backMenuBtn').onclick = goMenu;
document.getElementById('barMenuBtn').onclick = goMenu;
menuMuteBtn.onclick = () => { const mutedNow = SFX.toggleMute(); if (mutedNow) VOICE.stop(); MUSIC.sync(); syncMuteUI(); };
barMuteBtn.onclick = () => { const mutedNow = SFX.toggleMute(); if (mutedNow) VOICE.stop(); MUSIC.sync(); syncMuteUI(); };

window.addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (phase === 'tower' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault(); startMatch('arcade', currentOppIndex); return;
  }
  if (e.key === 'Escape' && phase !== 'menu') { goMenu(); return; }
  if (phase !== 'fight') return;
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'a' || k === 'arrowleft') keys.left = true;
  if (k === 'd' || k === 'arrowright') keys.right = true;
  if (k === 'w' || k === 'arrowup') keys.up = true;
  if (k === 's' || k === 'arrowdown') keys.down = true;
  if ((k === 'j' || k === 'z' || k === ' ') && screenCrack && !screenCrack.resolved && screenCrack.qteTimer > 0) {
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
  if (k === 'j' || k === 'z') triggerAction(p1, 'punch');
  if (k === 'k' || k === 'x') triggerAction(p1, 'kick');
  if (k === 'l' || k === 'c') triggerAction(p1, 'special');
  if (k === 'u' || k === 'v' || k === ' ') triggerAction(p1, 'super');
  if (k === 't') triggerAction(p1, 'taunt');
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'a' || k === 'arrowleft') keys.left = false;
  if (k === 'd' || k === 'arrowright') keys.right = false;
  if (k === 'w' || k === 'arrowup') keys.up = false;
  if (k === 's' || k === 'arrowdown') keys.down = false;
});

document.querySelectorAll('[data-key]').forEach(btn => {
  const k = btn.dataset.key;
  const down = (e) => { e.preventDefault(); keys[k] = true; };
  const up = (e) => { e.preventDefault(); keys[k] = false; };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointerleave', up);
  btn.addEventListener('pointercancel', up);
});
document.querySelectorAll('[data-action]').forEach(btn => {
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (p1) triggerAction(p1, btn.dataset.action); });
});

setInterval(() => {
  if (phase !== 'fight') return;
  const lines = [
    'KKKKKKK O PEDRO NÃO AGUENTA MAIS',
    'MANDA ELE LER A FONTE PEDRO!!',
    'isso aí é revisionismo histórico',
    'foto de anime = opinião anulada',
    'BAN HAMMER NELE!! 🔨',
    'cadê o Grande Líder pra chamar de sectário??',
    '3h da manhã e o chat pegando fogo'
  ];
  pushChat(lines[Math.floor(Math.random() * lines.length)]);
}, 5000);

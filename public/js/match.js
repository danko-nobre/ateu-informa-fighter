// ============================================================================
// TOWER & MATCH FLOW
// ============================================================================
function showTower(stageIdx) {
  currentOppIndex = stageIdx;
  phase = 'tower';
  menuOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  towerOverlay.classList.remove('hidden'); if (typeof syncTouchUI === 'function') syncTouchUI();
  SFX.towerStep();

  towerList.innerHTML = '';
  for (let i = OPPONENTS.length - 1; i >= 0; i--) {
    const opp = OPPONENTS[i];
    const isCurrent = i === currentOppIndex, isCleared = i < currentOppIndex;
    const row = document.createElement('div');
    row.className = `flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg border transition ${
      isCurrent ? 'bg-neutral-900 border-amber-400 mk-active scale-[1.03]'
        : isCleared ? 'bg-neutral-900/50 border-neutral-800 opacity-50'
        : 'bg-neutral-900/85 border-neutral-700/80'
    }`;
    const badge = i === OPPONENTS.length - 1 ? 'CHEFE FINAL' : i === OPPONENTS.length - 2 ? 'SUB-CHEFE' : `FASE ${i + 1}`;
    row.innerHTML = `
      <div class="flex items-center gap-2.5 min-w-0">
        <div class="w-9 h-9 rounded bg-black/60 border ${isCurrent ? 'border-amber-400' : 'border-neutral-700'} overflow-hidden shrink-0">
          <div style="width:36px;height:36px;background-image:url('${SPRITE_META[opp.id].url}');background-size:400% 200%;background-position:0 0;image-rendering:pixelated;"></div>
        </div>
        <div class="min-w-0">
          <div class="text-xs font-black tracking-wide truncate ${isCurrent ? 'text-amber-300' : 'text-white'}">${opp.name}</div>
          <div class="text-[10px] font-bold uppercase tracking-wider text-neutral-400">${badge}</div>
        </div>
      </div>
      <div class="shrink-0">
        ${isCurrent ? `<img src="${PEDRO_PORTRAIT_SRC}" class="w-8 h-8 rounded-full border-2 border-amber-400 object-cover" />`
          : isCleared ? `<span class="text-xs font-black text-emerald-400">KO</span>`
          : `<span class="text-[11px] font-mono text-neutral-500">#${i + 1}</span>`}
      </div>
    `;
    towerList.appendChild(row);
  }
}

function startMatch(mode, oppIdx) {
  gameMode = mode; currentOppIndex = oppIdx;
  p1Wins = 0; p2Wins = 0; roundNum = 1; lastWinWasWO = false;
  menuOverlay.classList.add('hidden');
  towerOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  pushChat(`🔥 COMEÇOU: PEDRO IVO vs ${OPPONENTS[currentOppIndex].name}!`, { name: 'SISTEMA', color: '#facc15' });
  syncTouchUI(); startRound();
}

function startRound() {
  const opp = OPPONENTS[currentOppIndex];
  p1 = makeFighter(true, null);
  p2 = makeFighter(false, opp);
  projectiles = []; particles = []; afterimages = []; jets = []; floatingTexts = []; speechBubbles = [];
  cameoLider = null; burnoutWOTriggered = false; fightElapsed = 0; superCutin = null; cockatoos = []; stampede = []; screenCrack = null; vortex = null; shockwaves = []; tanks = [];
  roundTime = 99; roundTimeAcc = 0; hitstop = 0; shake = 0; superFlash = 0;
  phase = 'intro'; phaseTimer = 74; if (typeof syncTouchUI === 'function') syncTouchUI(); announcerText = `ROUND ${roundNum}`; announcerTimer = 74;
  SFX.roundStart();
  if (roundNum === 1) {
    if (opp.id === 'grande_lider') VOICE.play('intro_grande_lider');
    else if (opp.id === 'tijolo') VOICE.play('intro_tijolo');
    else if (opp.id === 'f50') VOICE.play('intro_f50');
    else if (opp.id === 'capitao_burnout') VOICE.play('intro_capitao_burnout');
    else VOICE.play('round_um');
  }
  if (roundNum === 1) {
    addSpeech(p2, opp.taunts[0], '#fff', opp.color);
    setTimeout(() => { if (phase === 'fight' || phase === 'intro') addSpeech(p1, 'LÁ VEM ESSE MOLEQUE DE NOVO!', '#111', '#facc15'); }, 650);
  }
}

function triggerBurnoutWO() {
  burnoutWOTriggered = true; lastWinWasWO = true;
  phase = 'wo_cutscene'; phaseTimer = 215;
  projectiles = []; p1.vx = 0; p2.vx = 0; p1.state = 'idle'; p2.state = 'hurt';
  superFlash = 26; shake = 18; SFX.thunder(); VOICE.play('wo_sectario');
  const dropX = Math.max(180, Math.min(W - 180, (p1.x + p2.x) / 2));
  cameoLider = { x: dropX, y: -60, targetY: GROUND_Y, facing: p2.x >= dropX ? 1 : -1, yelled: false };
  pushChat(`🚨 O GRANDE LÍDER ENTROU NA CALL!!`, { name: 'mod_do_canal', color: '#facc15' });
}

function showMatchResult(playerWon) {
  phase = 'match_end';
  const opp = OPPONENTS[currentOppIndex];
  const badge = document.getElementById('resultBadge');
  const title = document.getElementById('resultTitle');
  const portrait = document.getElementById('resultPortrait');
  const speaker = document.getElementById('resultSpeaker');
  const quote = document.getElementById('resultQuote');
  const nextBtn = document.getElementById('nextFightBtn');

  portrait.src = PEDRO_PORTRAIT_SRC;
  if (playerWon) {
    SFX.win();
    if (!lastWinWasWO) VOICE.play('ko_pedro');
    const isFinalArcade = gameMode === 'arcade' && currentOppIndex >= OPPONENTS.length - 1;
    badge.textContent = lastWinWasWO ? 'VITÓRIA POR W.O. (SECTÁRIO!)' : isFinalArcade ? 'CAMPEÃO DA TORRE!' : `VITÓRIA • ${p1Wins} - ${p2Wins}`;
    title.textContent = isFinalArcade ? 'STALIN-VARGAS DERROTADO!' : lastWinWasWO ? 'CAPITÃO BURNOUT SE RENDEU!' : 'PEDRO IVO VENCEU!';
    title.className = 'text-2xl sm:text-4xl font-black tracking-tight text-amber-400';
    speaker.textContent = 'PEDRO IVO';
    quote.textContent = `"${opp.pedroWinQuote}"`;
    nextBtn.classList.toggle('hidden', !(gameMode === 'arcade' && currentOppIndex < OPPONENTS.length - 1));
    pushChat(lastWinWasWO ? `KKKKKKK PERDEU DE W.O. PRO "SECTÁRIO!!" 🏳️` : `KKKKKKK ${opp.shortName} FOI DE BASE!`, { name: 'viewer_das_3h', color: '#34d399' });
  } else {
    VOICE.play('ko_derrota');
    badge.textContent = `DERROTA • ${p1Wins} - ${p2Wins}`;
    title.textContent = `${opp.shortName} VENCEU!`;
    title.className = 'text-2xl sm:text-4xl font-black tracking-tight text-red-500';
    speaker.textContent = opp.name;
    quote.textContent = `"${opp.winQuote}"`;
    nextBtn.classList.add('hidden');
    pushChat(`CANCELEI A LIVE! RATIO + L!`, { name: opp.handle.replace('@', ''), color: '#f87171' });
  }
  resultOverlay.classList.remove('hidden'); if (typeof syncTouchUI === 'function') syncTouchUI();
}

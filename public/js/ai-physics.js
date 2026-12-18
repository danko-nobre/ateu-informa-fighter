// ============================================================================
// AI & PHYSICS
// ============================================================================
function updateAI(ai, target) {
  if (phase !== 'fight' || !canAct(ai)) return;
  const diff = difficultySelect.value;
  const reactRate = diff === 'easy' ? 0.55 : diff === 'hard' ? 1.35 : 1.0;
  const dist = Math.abs(ai.x - target.x);
  const dir = target.x > ai.x ? 1 : -1;

  if (ai.opp.id === 'stalin_vargas' && ai.tauntCooldown <= 0 && ai.furyTimer <= 0 && dist > 220 && Math.random() < 0.05) {
    triggerAction(ai, 'taunt'); ai.aiTimer = 34; return;
  }
  if (ai.opp.id === 'grande_lider' && ai.tauntCooldown <= 0 && dist > 250 && Math.random() < 0.045) {
    triggerAction(ai, 'taunt'); ai.aiTimer = 30; return;
  }

  ai.aiTimer--;
  if (ai.aiTimer > 0) {
    if (ai.state === 'walk') ai.vx = dir * ai.opp.speed * 0.85;
    return;
  }

  const threat = projectiles.find(pr => pr.owner === target && Math.abs(pr.x - ai.x) < 175);
  if (threat && Math.random() < 0.45 * reactRate) {
    if (ai.y >= GROUND_Y && Math.random() < 0.55) { ai.vy = -15.5; ai.state = 'jump'; SFX.jump(); }
    else { ai.state = 'crouch'; ai.vx = -dir * 0.8; }
    ai.aiTimer = 16; return;
  }

  if (ai.meter >= 100 && dist < 500 && Math.random() < 0.35 * reactRate) {
    triggerAction(ai, 'super'); ai.aiTimer = 30; return;
  }

  const r = Math.random();
  if (dist < 120) {
    if (r < 0.38 * ai.opp.aggr * reactRate) triggerAction(ai, 'punch');
    else if (r < 0.68 * ai.opp.aggr * reactRate) triggerAction(ai, 'kick');
    else if (r < 0.82) { ai.state = 'crouch'; ai.vx = -dir * 0.8; }
    else { ai.state = 'walk'; ai.vx = -dir * ai.opp.speed; }
    ai.aiTimer = Math.max(10, Math.round(22 / reactRate));
  } else if (dist < 370) {
    if (r < 0.24 * reactRate && ai.specialCooldown <= 0) triggerAction(ai, 'special');
    else if (r < 0.72) { ai.state = 'walk'; ai.vx = dir * ai.opp.speed; }
    else if (r < 0.85 && ai.y >= GROUND_Y) { ai.vy = -15.5; ai.vx = dir * (ai.opp.speed + 1.2); ai.state = 'jump'; SFX.jump(); }
    else { ai.state = 'idle'; ai.vx = 0; }
    ai.aiTimer = Math.max(12, Math.round(24 / reactRate));
  } else {
    if (r < 0.36 * reactRate && ai.specialCooldown <= 0) triggerAction(ai, 'special');
    else if (r < 0.84) { ai.state = 'walk'; ai.vx = dir * ai.opp.speed * 1.05; }
    else if (ai.tauntCooldown <= 0) triggerAction(ai, 'taunt'); else { ai.state = 'walk'; ai.vx = dir * ai.opp.speed; }
    ai.aiTimer = Math.max(14, Math.round(28 / reactRate));
  }
}

function updateFighter(f, other) {
  if (f.invuln > 0) f.invuln--;
  if (f.furyTimer > 0) f.furyTimer--;
  if (f.frozenTimer > 0) { f.frozenTimer--; f.vx *= 0.8; return; }
  if (f.specialCooldown > 0) f.specialCooldown--;
  if (f.tauntCooldown > 0) f.tauntCooldown--;
  if (f.comboTimer > 0) { f.comboTimer--; if (f.comboTimer === 0) f.comboCount = 0; }
  f.displayHp += (f.hp - f.displayHp) * 0.14;

  if (f.isPlayer && canAct(f)) {
    const speed = 4.9;
    const inv = screenCrack && screenCrack.invertedTimer > 0;
    const kL = keys.left || gpKeys.left, kR = keys.right || gpKeys.right, kU = keys.up || gpKeys.up, kD = keys.down || gpKeys.down;
    const goLeft = inv ? kR : kL;
    const goRight = inv ? kL : kR;
    if (kD && f.y >= GROUND_Y) { f.state = 'crouch'; f.vx = 0; }
    else if (goLeft) { f.vx = -speed; if (f.y >= GROUND_Y) f.state = 'walk'; }
    else if (goRight) { f.vx = speed; if (f.y >= GROUND_Y) f.state = 'walk'; }
    else if (f.y >= GROUND_Y) { f.vx *= 0.6; f.state = 'idle'; }

    if (kU && f.y >= GROUND_Y) {
      f.vy = -16.5; f.state = 'jump'; SFX.jump();
      spawnParticles(f.x, GROUND_Y, '#d6d3d1', 7, 3.2);
    }
  }

  const timedStates = ['punch', 'crouch_punch', 'kick', 'crouch_kick', 'jump_kick', 'special', 'super', 'taunt', 'hurt', 'block', 'crouch_block'];
  if (timedStates.includes(f.state)) {
    f.stateTimer++;
    if (f.y >= GROUND_Y && f.state !== 'hurt' && f.state !== 'block' && f.state !== 'crouch_block') f.vx *= 0.78;
    if ((f.state === 'kick' || f.state === 'jump_kick' || f.state === 'super') && f.stateTimer % 4 === 0) spawnAfterimage(f);

    const meleeStates = ['punch', 'crouch_punch', 'kick', 'crouch_kick', 'jump_kick'];
    if (meleeStates.includes(f.state) && !f.hasHit) {
      const isKick = f.state.includes('kick');
      const isLow = f.state === 'crouch_kick' || f.state === 'crouch_punch';
      const activeStart = isKick ? 6 : 4;
      const activeEnd = isKick ? 16 : 11;
      if (f.stateTimer >= activeStart && f.stateTimer <= activeEnd) {
        const reach = f.state === 'crouch_kick' ? 128 : isKick ? 122 : 102;
        const dx = (other.x - f.x) * f.facing;
        const dy = Math.abs(other.y - f.y);
        if (dx > -16 && dx < reach && dy < 115) {
          f.hasHit = true;
          const baseDmg = f.state === 'crouch_kick' ? 10 : isKick ? 11 : 7;
          const dmg = f.furyTimer > 0 ? Math.round(baseDmg * 1.35) : baseDmg;
          const kx = f.state === 'crouch_kick' ? 8.5 : isKick ? 9.5 : 5.5;
          const ky = f.state === 'crouch_kick' ? -7.5 : isKick ? -4.5 : 0;
          applyDamage(f, other, dmg, kx, ky, isKick, isLow);
        }
      }
    }
    if (f.stateTimer >= f.stateDur) {
      f.state = f.y < GROUND_Y ? 'jump' : (f.isPlayer && (keys.down || gpKeys.down) ? 'crouch' : 'idle');
    }
  }

  f.x += f.vx; f.y += f.vy;
  if (f.y < GROUND_Y) f.vy += 0.84;
  else {
    if (f.vy > 3 && f.state !== 'ko') spawnParticles(f.x, GROUND_Y, '#d6d3d1', 7, 3);
    f.y = GROUND_Y; f.vy = 0;
    if (f.state === 'jump' || f.state === 'jump_kick') f.state = 'idle';
    if (f.state === 'ko') f.vx *= 0.85;
  }

  f.x = Math.max(58, Math.min(W - 58, f.x));
  if (['idle', 'walk', 'crouch'].includes(f.state) && other.state !== 'ko') {
    f.facing = other.x >= f.x ? 1 : -1;
  }
}

function update() {
  tick++;
  if (superFlash > 0) superFlash--;
  if (shake > 0) shake *= 0.82;
  if (shake < 0.3) shake = 0;
  if (announcerTimer > 0) announcerTimer--;

  if (phase === 'menu' || phase === 'tower' || phase === 'match_end') return;
  if (superCutin) {
    superCutin.timer--;
    if (superCutin.timer <= 0) {
      const cb = superCutin.onDone;
      superCutin = null;
      if (cb) cb();
    }
    return;
  }
  if (hitstop > 0) { hitstop--; return; }

  if (phase === 'intro') {
    phaseTimer--;
    if (phaseTimer === 24) { announcerText = 'FIGHT!!'; announcerTimer = 32; }
    if (phaseTimer <= 0) phase = 'fight';
  } else if (phase === 'wo_cutscene') {
    phaseTimer--;
    if (cameoLider) {
      if (cameoLider.y < cameoLider.targetY) {
        cameoLider.y = Math.min(cameoLider.targetY, cameoLider.y + 26);
        if (cameoLider.y >= cameoLider.targetY) { shake = 18; spawnParticles(cameoLider.x, GROUND_Y, '#ef4444', 26, 8); }
      } else if (!cameoLider.yelled && phaseTimer <= 178) {
        cameoLider.yelled = true; SFX.superFlash(); shake = 16;
        addSpeech(cameoLider, 'SECTÁRIO!!', '#fff', '#dc2626', 140);
        addFloatingText(W / 2, 170, '"SECTÁRIO!!"', '#ef4444', 36);
        pushChat(`GRANDE LÍDER: "SECTÁRIO!!" 😱😱😱`, { name: 'grande_lider_oficial', color: '#ef4444' });
      }
    }
    if (phaseTimer === 130) {
      p2.state = 'ko'; p2.hp = 0; SFX.ko();
      addSpeech(p2, 'PERDÃO! EU ME RENDO!!', '#111', '#f8fafc', 120);
      announcerText = 'W.O.!!'; announcerTimer = 115;
      p1.state = 'win'; p1Wins = 2;
      pushChat(`🏳️ CAPITÃO BURNOUT LEVANTOU BANDEIRA BRANCA! DERROTA POR W.O.!`, { name: 'mod_do_canal', color: '#facc15' });
    }
    if (phaseTimer <= 0) showMatchResult(true);
  } else if (phase === 'fight') {
    fightElapsed++;
    roundTimeAcc++;
    if (roundTimeAcc >= 60) {
      roundTimeAcc = 0; roundTime--;
      if (roundTime <= 0) {
        phase = 'round_end'; phaseTimer = 100; announcerText = 'TIME OVER!'; announcerTimer = 90;
        if (p1.hp >= p2.hp) { p1Wins++; p1.state = 'win'; } else { p2Wins++; p2.state = 'win'; }
      }
    }
    if (p2.opp.id === 'capitao_burnout' && !burnoutWOTriggered && fightElapsed >= 450) { triggerBurnoutWO(); return; }

    updateAI(p2, p1);
    updateFighter(p1, p2);
    updateFighter(p2, p1);

    const minDist = 62;
    const dx = p2.x - p1.x;
    if (Math.abs(dx) < minDist && Math.abs(p2.y - p1.y) < 92) {
      const push = (minDist - Math.abs(dx)) / 2;
      const sgn = dx >= 0 ? 1 : -1;
      p1.x = Math.max(58, p1.x - sgn * push);
      p2.x = Math.min(W - 58, p2.x + sgn * push);
    }
  } else if (phase === 'round_end') {
    updateFighter(p1, p2); updateFighter(p2, p1);
    phaseTimer--;
    if (phaseTimer <= 0) {
      if (p1Wins >= 2 || p2Wins >= 2) showMatchResult(p1Wins >= 2);
      else { roundNum++; startRound(); }
    }
  }

  for (let i = jets.length - 1; i >= 0; i--) {
    const j = jets[i]; j.x += j.vx;
    spawnParticles(j.x - Math.sign(j.vx) * 40, j.y + 6, '#f97316', 1, 2);
    if (!j.dropped && Math.abs(j.x - p1.x) < 60) {
      j.dropped = true;
      projectiles.push({ owner: j.owner, x: j.x, y: j.y + 24, vx: Math.sign(j.vx) * 2.2, vy: 7.2, w: 26, h: 38, dmg: 13, text: 'F-50', kind: 'missile', life: 80 });
    }
    if (j.x < -160 || j.x > W + 160) jets.splice(i, 1);
  }

  // Update Giant Cockatoos (Tijolo's TCHHHHIIIIIO!)
  for (let i = cockatoos.length - 1; i >= 0; i--) {
    const ck = cockatoos[i];
    ck.x += ck.vx;
    ck.y = GROUND_Y - 115 + Math.sin(tick * 0.25) * 28;
    if (tick % 3 === 0) spawnParticles(ck.x, ck.y, '#fef08a', 2, 3.5);
    const target = ck.owner === p1 ? p2 : p1;
    if (!ck.hasHit && phase === 'fight' && Math.abs(ck.x - target.x) < 92 && Math.abs(ck.y - (target.y - 80)) < 105) {
      ck.hasHit = true;
      applyDamage(ck.owner, target, 22, 11, -8, true, false);
      addFloatingText(target.x, target.y - 180, 'BICADA DA CACATUA!', '#facc15', 22);
    }
    if (ck.x < -180 || ck.x > W + 180) cockatoos.splice(i, 1);
  }

  // Update Stampede (Grande Líder's JOGAR O GADO!)
  for (let i = stampede.length - 1; i >= 0; i--) {
    const st = stampede[i];
    st.x += st.vx;
    const target = st.owner === p1 ? p2 : p1;
    if (!st.hasHit && phase === 'fight' && Math.abs(st.x - target.x) < 48 && target.y > GROUND_Y - 68) {
      st.hasHit = true;
      applyDamage(st.owner, target, 7, 5.5, -4, false, true);
    }
    if (st.x < -120 || st.x > W + 120) stampede.splice(i, 1);
  }

  // Update Coletivização Total Vortex (Stalin-Vargas)
  if (vortex) {
    vortex.timer--;
    const target = vortex.owner === p1 ? p2 : p1;
    if (phase === 'fight' && target.state !== 'ko') {
      const pullDir = Math.sign(vortex.x - target.x);
      target.x += pullDir * 3.8;
      vortex.hitTick++;
      if (vortex.hitTick % 20 === 0 && Math.abs(target.x - vortex.x) < 110) {
        applyDamage(vortex.owner, target, 6, 3, -2, false, false);
      }
    }
    if (vortex.timer === 1 && phase === 'fight') {
      SFX.crack(); shake = 14;
      spawnParticles(vortex.x, vortex.y, '#ef4444', 28, 8);
      spawnParticles(vortex.x, vortex.y, '#facc15', 16, 6);
      if (Math.abs(target.x - vortex.x) < 150) applyDamage(vortex.owner, target, 12, 9, -7, true, false);
    }
    if (vortex.timer <= 0) vortex = null;
  }

  // Update Golpe Devastador Shockwaves
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.r += 14;
    const target = sw.owner === p1 ? p2 : p1;
    if (!sw.hasHit && phase === 'fight' && Math.abs(target.x - sw.x) < sw.r && target.y >= GROUND_Y - 40) {
      sw.hasHit = true;
      applyDamage(sw.owner, target, sw.owner.furyTimer > 0 ? 19 : 14, 10, -8.5, true, true);
    }
    if (sw.r >= sw.maxR) shockwaves.splice(i, 1);
  }

  // Update Plano Quinquenal Soviet Tanks
  for (let i = tanks.length - 1; i >= 0; i--) {
    const tk = tanks[i];
    tk.x += tk.vx;
    if (tick % 4 === 0) spawnParticles(tk.x - Math.sign(tk.vx) * 44, GROUND_Y - 6, '#78716c', 2, 2.5);
    const target = tk.owner === p1 ? p2 : p1;
    if (!tk.hasHit && phase === 'fight' && Math.abs(tk.x - target.x) < 62 && target.y > GROUND_Y - 64) {
      tk.hasHit = true;
      applyDamage(tk.owner, target, 12, 8, -6.5, true, true);
    }
    if (tk.x < -140 || tk.x > W + 140) tanks.splice(i, 1);
  }

  // Update Screen Crack QTE (Grande Líder's RACHAR TUDO!)
  if (screenCrack) {
    screenCrack.timer--;
    if (!screenCrack.resolved && screenCrack.qteTimer > 0) {
      screenCrack.qteTimer--;
      if (screenCrack.qteTimer === 0) {
        // Player failed to react in time -> lose control (inverted controls!) + shockwave damage
        screenCrack.resolved = true;
        screenCrack.invertedTimer = 240;
        applyDamage(p2, p1, 14, 6, -5, true, false);
        addFloatingText(W / 2, 195, 'PARTIDO RACHADO! CONTROLES INVERTIDOS!', '#ef4444', 22);
        pushChat(`💀 PEDRO NÃO REAGIU AO RACHA E PERDEU O CONTROLE!!`, { name: 'viewer_das_3h', color: '#34d399' });
      }
    }
    if (screenCrack.invertedTimer > 0) screenCrack.invertedTimer--;
    if (screenCrack.timer <= 0 && screenCrack.invertedTimer <= 0) screenCrack = null; vortex = null; shockwaves = []; tanks = [];
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i]; pr.x += pr.vx; pr.y += pr.vy;
    if (pr.gravity) pr.vy += pr.gravity;
    pr.life--;
    const target = pr.owner === p1 ? p2 : p1;
    if (phase === 'fight' && Math.abs(pr.x - target.x) < (pr.w / 2 + 30) && pr.y > target.y - target.h && pr.y < target.y + 10) {
      applyDamage(pr.owner, target, pr.dmg, 7.8, pr.kind === 'ban' ? -5.2 : 0, ['ban', 'missile', 'sectario', 'ice'].includes(pr.kind), false);
      if (pr.kind === 'ice' && target.state === 'hurt') { target.frozenTimer = 85; addFloatingText(target.x, target.y - 175, 'CONGELADO NA SIBERIA!', '#38bdf8', 18); }
      projectiles.splice(i, 1); continue;
    }
    if (pr.y >= GROUND_Y + 6) { spawnParticles(pr.x, GROUND_Y, '#f97316', 12, 5.5); projectiles.splice(i, 1); continue; }
    if (pr.life <= 0 || pr.x < -130 || pr.x > W + 130) projectiles.splice(i, 1);
  }

  for (let i = particles.length - 1; i >= 0; i--) { const pt = particles[i]; pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.24; pt.life--; if (pt.life <= 0) particles.splice(i, 1); }
  for (let i = afterimages.length - 1; i >= 0; i--) { afterimages[i].life--; if (afterimages[i].life <= 0) afterimages.splice(i, 1); }
  for (let i = floatingTexts.length - 1; i >= 0; i--) { floatingTexts[i].y -= 1.0; floatingTexts[i].life--; if (floatingTexts[i].life <= 0) floatingTexts.splice(i, 1); }
  for (let i = speechBubbles.length - 1; i >= 0; i--) { speechBubbles[i].life--; if (speechBubbles[i].life <= 0) speechBubbles.splice(i, 1); }

  if (mobileSuperBtn && p1) { mobileSuperBtn.classList.toggle('ring-4', p1.meter >= 100); mobileSuperBtn.classList.toggle('ring-amber-300', p1.meter >= 100); mobileSuperBtn.classList.toggle('animate-pulse', p1.meter >= 100); }
}

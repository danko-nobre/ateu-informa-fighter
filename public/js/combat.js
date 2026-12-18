// ============================================================================
// COMBAT & HOLD-BACK-TO-BLOCK
// ============================================================================
function canAct(f) {
  return phase === 'fight' && ['idle', 'walk', 'crouch', 'jump'].includes(f.state);
}

function isHoldingBack(f) {
  if (!f.isPlayer) return f.state === 'crouch' || (f.state === 'walk' && f.vx * f.facing < -0.5);
  const l = keys.left || gpKeys.left, r = keys.right || gpKeys.right; return (f.facing === 1 && l) || (f.facing === -1 && r);
}

function triggerHyperCutin(fighter, title, subtitle, color, onDone) {
  SFX.hyperCutin();
  superFlash = 34;
  shake = 18;
  superCutin = { fighter, title, subtitle, color, timer: 58, maxTimer: 58, onDone };
}

function triggerAction(f, action) {
  if (!f || !canAct(f)) return;
  const crouched = (f.state === 'crouch') || (f.isPlayer && (keys.down || gpKeys.down) && f.y >= GROUND_Y);
  const airborne = f.y < GROUND_Y - 4;

  if (action === 'punch') {
    f.state = crouched ? 'crouch_punch' : 'punch';
    f.stateTimer = 0; f.stateDur = crouched ? 15 : 17; f.hasHit = false;
    SFX.whiff();
  } else if (action === 'kick') {
    if (airborne) {
      f.state = 'jump_kick'; f.stateTimer = 0; f.stateDur = 24; f.hasHit = false;
      f.vx = f.facing * 6.4;
    } else if (crouched) {
      f.state = 'crouch_kick'; f.stateTimer = 0; f.stateDur = 24; f.hasHit = false;
    } else {
      f.state = 'kick'; f.stateTimer = 0; f.stateDur = (f.opp && f.opp.id === 'stalin_vargas') ? 32 : 24; f.hasHit = false;
      if (f.opp && f.opp.id === 'stalin_vargas') {
        addSpeech(f, 'GOLPE DEVASTADOR!!', '#facc15', '#7f1d1d', 75);
        setTimeout(() => {
          if (phase !== 'fight' || f.state !== 'kick') return;
          SFX.crack();
          shake = 18;
          shockwaves.push({ owner: f, x: f.x + f.facing * 48, y: GROUND_Y, r: 24, maxR: 220, hasHit: false });
          spawnParticles(f.x + f.facing * 48, GROUND_Y - 8, '#f97316', 20, 8);
          spawnParticles(f.x + f.facing * 48, GROUND_Y - 8, '#78716c', 14, 7);
        }, 180);
      }
    }
    spawnAfterimage(f);
    SFX.whiff();
  } else if (action === 'special') {
    if (f.specialCooldown > 0) return;
    f.state = 'special'; f.stateTimer = 0; f.stateDur = 28; f.hasHit = false; f.specialCooldown = 46;
    spawnAfterimage(f);
    if (f.isPlayer) {
      const rant = PEDRO_RANTS[Math.floor(Math.random() * PEDRO_RANTS.length)];
      addSpeech(f, rant.text, '#111', '#facc15');
      SFX.special();
      VOICE.play(rant.voice);
      projectiles.push({
        owner: f, x: f.x + f.facing * 52, y: f.y - 84, vx: f.facing * 9.8, vy: 0,
        w: 96, h: 36, dmg: 11, text: rant.orb, kind: 'rant', life: 95
      });
      if (Math.random() < 0.5) pushChat(`"CALA A BOCA MOLEQUE" KKKKKKK O PEDRO CORINGOU`);
    } else {
      const opp = f.opp;
      addSpeech(f, opp.specialName, '#fff', opp.color);
      if (opp.specialType === 'jet') {
        SFX.jet();
        jets.push({ owner: f, x: f.facing < 0 ? W + 100 : -100, y: 120, vx: f.facing * 12.5, dropped: false });
        projectiles.push({
          owner: f, x: f.x + f.facing * 42, y: f.y - 72, vx: f.facing * 7.5, vy: -2.2, gravity: 0.12,
          w: 52, h: 34, dmg: 10, text: 'MARX', kind: 'book', life: 100
        });
      } else if (opp.specialType === 'f50_missiles') {
        SFX.jet();
        [0, 1].forEach((mi) => {
          setTimeout(() => {
  if (phase !== 'fight') return;
            projectiles.push({
              owner: f, x: f.x + f.facing * 54, y: f.y - 68 - mi * 34, vx: f.facing * (10.2 + mi * 1.2), vy: 0,
              w: 64, h: 22, dmg: 9, text: 'F-50', kind: 'hmissile', life: 95
            });
          }, mi * 140);
        });
      } else if (opp.specialType === 'sectario_wave') {
        const accs = ['SECTÁRIO!!', 'OLAVISTA!!', 'NEOLIBERAL!!', 'FALTOU VONTADE!!', 'RACISMO!!'];
        const acc = accs[Math.floor(Math.random() * accs.length)];
        addSpeech(f, acc, '#fff', '#991b1b');
        SFX.thunder();
        projectiles.push({
          owner: f, x: f.x + f.facing * 54, y: f.y - 86, vx: f.facing * 10.2, vy: 0,
          w: 128, h: 42, dmg: 13, text: acc, kind: 'sectario', life: 100
        });
        pushChat(`GRANDE LÍDER ACUSOU DE: "${acc}"`, { name: 'grande_lider_oficial', color: '#ef4444' });
      } else if (opp.specialType === 'siberia') {
        if (Math.random() < 0.62) {
          // BANIMENTO PARA SIBÉRIA (Freezing Ice Blast!)
          addSpeech(f, 'BANIMENTO PARA SIBÉRIA!!', '#e0f2fe', '#0284c7', 100);
          SFX.special();
          projectiles.push({
            owner: f, x: f.x + f.facing * 64, y: f.y - 94, vx: f.facing * 9.8, vy: 0,
            w: 96, h: 42, dmg: 10, text: 'SIBÉRIA!', kind: 'ice', life: 105
          });
          pushChat(`❄️ STALIN-VARGAS MANDOU BANIMENTO PARA SIBÉRIA!!`, { name: 'estado_novo_urss', color: '#38bdf8' });
        } else {
          // COLETIVIZAÇÃO TOTAL (Red Propaganda Vortex pulling Pedro inward!)
          addSpeech(f, 'COLETIVIZAÇÃO TOTAL!!', '#fff', '#991b1b', 100);
          SFX.thunder();
          vortex = { owner: f, x: f.x + f.facing * 120, y: GROUND_Y - 80, timer: 62, maxTimer: 62, hitTick: 0 };
          pushChat(`☭ COLETIVIZAÇÃO TOTAL!! PUXANDO TODO MUNDO PRO CENTRO!!`, { name: 'estado_novo_urss', color: '#ef4444' });
        }
      } else {
        SFX.special();
        projectiles.push({
          owner: f, x: f.x + f.facing * 46, y: f.y - 80, vx: f.facing * 8.4, vy: 0,
          w: 96, h: 36, dmg: 11, text: opp.projText, kind: opp.specialType, life: 100
        });
      }
    }
  } else if (action === 'super') {
    if (f.meter < 100) {
      if (f.isPlayer) addFloatingText(f.x, f.y - 172, 'ENCHA A BARRA PISTOLA!', '#f87171', 16);
      return;
    }
    // Capitão Burnout doesn't use a super (his fight ends early by W.O.)
    if (!f.isPlayer && f.opp.id === 'capitao_burnout') return;

    f.meter = 0; f.state = 'super'; f.stateTimer = 0; f.stateDur = 48; f.invuln = 44;

    if (f.isPlayer) {
      VOICE.play('pedro_banido');
      triggerHyperCutin(
        f,
        'CALMA É O CARALHO!!',
        'QUE COISA CHATA!! BANE ESSE IMBECIL DA LIVE!!!',
        '#2563eb',
        () => {
          addSpeech(f, 'BANIDO DA LIVE!!!!', '#fff', '#dc2626', 110);
          pushChat(`🔨 PEDRO ATIVOU: "CALMA É O CARALHO!! QUE COISA CHATA!!"`, { name: 'mod_do_canal', color: '#facc15' });
          [0, 1, 2].forEach((i) => {
            setTimeout(() => {
              if (phase !== 'fight') return;
              projectiles.push({
                owner: f, x: f.x + f.facing * (54 + i * 24), y: f.y - 72 - i * 24, vx: f.facing * (11.8 + i * 0.9), vy: 0,
                w: 112, h: 46, dmg: 14, text: i === 0 ? 'CALMA É O CARALHO!' : i === 1 ? 'VAI TOMAR NO CU!' : 'BANIDO!', kind: 'ban', life: 95
              });
              SFX.bleep();
            }, i * 115);
          });
        }
      );
    } else if (f.opp.id === 'tijolo') {
      // TIJOLO: TCHHHHIIIIIO!! -> GIANT COCKATOO!
      triggerHyperCutin(
        f,
        'TCHHHHIIIIIO!!',
        'INVOCAÇÃO DA CACATUA GIGANTE!!',
        '#dc2626',
        () => {
          addSpeech(f, 'TCHHHHIIIIIO!!', '#fff', '#dc2626', 110);
          SFX.squawk();
          const ckLines = ['PAREM DE BRIGAR IMEDIATAMENTE!!!!', 'VESTE A CAMISADE!!!!', 'PAREM DE BRIGAR!! VESTE A CAMISADE!!'];
          const ckShout = ckLines[Math.floor(Math.random() * ckLines.length)];
          cockatoos.push({
            owner: f,
            x: f.facing < 0 ? W + 110 : -110,
            y: GROUND_Y - 125,
            vx: f.facing * 9.2,
            shout: ckShout,
            hasHit: false
          });
          pushChat(`🦜 CACATUA GIGANTE: "${ckShout}"`, { name: 'cacatua_do_tio', color: '#facc15' });
        }
      );
    } else if (f.opp.id === 'f50') {
      // CAÇA F-50: BOMBARDEIO BASED + SPAM NO CHAT!
      triggerHyperCutin(
        f,
        'BOMBARDEIO BASED!!',
        'CHUVA DE MÍSSEIS + FLOOD NO CHAT!!',
        '#0284c7',
        () => {
          addSpeech(f, 'BASED BASED BASED!!', '#fff', '#0284c7', 110);
          SFX.jet();
          // Flood live chat with BASED BASED!
          for (let b = 0; b < 7; b++) {
            setTimeout(() => pushChat('BASED BASED BASED BASED 🚀🚀🚀', { name: 'caca_f50_proletario', color: '#38bdf8' }), b * 140);
          }
          // Rain 5 bombs from the sky across the arena!
          for (let m = 0; m < 5; m++) {
            setTimeout(() => {
              if (phase !== 'fight') return;
              const dropX = 110 + m * 175 + (Math.random() * 40 - 20);
              projectiles.push({
                owner: f, x: dropX, y: -20, vx: 0, vy: 8.5,
                w: 36, h: 48, dmg: 11, text: 'BASED', kind: 'missile', life: 90
              });
              SFX.whiff();
            }, m * 160);
          }
        }
      );
    } else if (f.opp.id === 'grande_lider') {
      // GRANDE LÍDER: TWO HYPERS — 1) JOGAR O GADO (stampede) | 2) RACHAR TUDO (screen crack + control hijack!)
      const pickRacha = Math.random() < 0.5;
      if (!pickRacha) {
        triggerHyperCutin(
          f,
          'JOGAR O GADO!!',
          'MANADA DE TIJOLOS, F-50s E WAIFUS!!',
          '#991b1b',
          () => {
            addSpeech(f, 'AVANÇAR, MILITÂNCIA!!', '#fff', '#991b1b', 110);
            pushChat(`🐂 GRANDE LÍDER JOGOU O GADO NA ARENA!! CORRE PEDRO!!`, { name: 'grande_lider_oficial', color: '#ef4444' });
            const herdTypes = ['tijolo', 'f50', 'krupskaia', 'stalin_kawaii', 'tijolo', 'krupskaia'];
            herdTypes.forEach((hk, idx) => {
              setTimeout(() => {
                if (phase !== 'fight') return;
                stampede.push({
                  owner: f,
                  sheetKey: hk,
                  x: f.facing < 0 ? W + 60 : -60,
                  y: GROUND_Y,
                  vx: f.facing * (7.2 + (idx % 3) * 1.1),
                  hasHit: false
                });
              }, idx * 170);
            });
          }
        );
      } else {
        triggerHyperCutin(
          f,
          'RACHAR TUDO!!',
          'NOVO PARTIDO CRIADO! APERTE [J] PRA REAGIR!',
          '#b91c1c',
          () => {
            addSpeech(f, 'VOU RACHAR ESSE PARTIDO!!', '#fff', '#b91c1c', 120);
            SFX.crack();
            shake = 26;
            screenCrack = { timer: 300, qteTimer: 95, qteHits: 0, qteNeeded: 4, resolved: false, invertedTimer: 0 };
            pushChat(`⚡ GRANDE LÍDER RACHOU A TELA E CRIOU OUTRO PARTIDO!!`, { name: 'mod_do_canal', color: '#facc15' });
          }
        );
      }
    } else if (f.opp.id === 'stalin_vargas') {
      triggerHyperCutin(
        f,
        'PLANO QUINQUENAL!!',
        'CHUVA DE ARTILHARIA E BOMBARDEIO DO ESTADO NOVO!!',
        '#4d5d2b',
        () => {
          addSpeech(f, 'PLANO QUINQUENAL EM MARCHA!!', '#facc15', '#7f1d1d', 120);
          SFX.thunder();
          pushChat(`🚀 STALIN-VARGAS ATIVOU O PLANO QUINQUENAL!! CHUVA DE ARTILHARIA!!`, { name: 'estado_novo_urss', color: '#ef4444' });
          // Spawn 3 rolling Soviet Tanks across the ground!
          for (let t = 0; t < 3; t++) {
            setTimeout(() => {
              if (phase !== 'fight') return;
              tanks.push({
                owner: f,
                x: f.facing < 0 ? W + 90 : -90,
                y: GROUND_Y,
                vx: f.facing * 5.8,
                hasHit: false
              });
            }, t * 320);
          }
          // Diagonal artillery shell barrage!
          for (let m = 0; m < 7; m++) {
            setTimeout(() => {
              if (phase !== 'fight') return;
              const dropX = 110 + m * 125;
              projectiles.push({
                owner: f, x: dropX - f.facing * 120, y: -25, vx: f.facing * 3.4, vy: 9.6,
                w: 44, h: 52, dmg: 11, text: 'ARTILHARIA', kind: 'missile', life: 95
              });
              SFX.jet();
            }, m * 140);
          }
        }
      );
    } else {
      // Krupskaia & Stalin_Kawaii Hyper Cut-in
      triggerHyperCutin(
        f,
        'CANCELAMENTO EM MASSA!!',
        'THREAD DE 99 TWEETS ATIVADA!!',
        f.opp.color,
        () => {
          addSpeech(f, 'CANCELAMENTO EM MASSA!!', '#fff', f.opp.color, 100);
          [0, 1].forEach((i) => {
            setTimeout(() => {
              if (phase !== 'fight') return;
              projectiles.push({
                owner: f, x: f.x + f.facing * 48, y: f.y - 68 - i * 36, vx: f.facing * 10.5, vy: 0,
                w: 112, h: 42, dmg: 13, text: 'THREAD 99/99', kind: 'walltext', life: 95
              });
            }, i * 150);
          });
        }
      );
    }
  } else if (action === 'taunt') {
    if (!f.isPlayer && f.tauntCooldown > 0) return;
    f.state = 'taunt'; f.stateTimer = 0; f.stateDur = f.opp && (f.opp.id === 'grande_lider' || f.opp.id === 'stalin_vargas') ? 54 : 32;
    f.tauntCooldown = (f.opp && f.opp.id === 'grande_lider') ? 660 : (f.opp && f.opp.id === 'stalin_vargas') ? 480 : 240;
    if (f.isPlayer) {
      f.meter = Math.min(100, f.meter + 14); VOICE.play('pedro_taunt');
      addSpeech(f, 'SUA MÃE AQUELA VAGABUNDA DO CARALHO!', '#111', '#fde047', 105);
      addFloatingText(f.x, f.y - 166, '+PISTOLA!', '#facc15', 16);
    } else if (f.opp.id === 'grande_lider') {
      f.meter = Math.min(100, f.meter + 28); SFX.flex(); VOICE.play('taunt_camisa');
      spawnParticles(f.x, f.y - 110, '#facc15', 18, 6);
      const flexLines = ['OLHA O SHAPE DO GRANDE LÍDER!', 'TREINO E TEORIA, CAMARADA!', 'TIROU A CAMISA NO DEBATE!'];
      addSpeech(f, flexLines[Math.floor(Math.random() * flexLines.length)], '#111', '#facc15', 105);
      addFloatingText(f.x, f.y - 178, 'SHAPE +28% SUPER!', '#facc15', 17);
      pushChat(`💪 O GRANDE LÍDER TIROU A CAMISA PRA DAR TAUNT!! KKKKKKK`, { name: 'viewer_das_3h', color: '#34d399' });
    } else if (f.opp.id === 'stalin_vargas') {
      f.meter = Math.min(100, f.meter + 30);
      f.furyTimer = 260;
      SFX.flex();
      superFlash = 16; shake = 12;
      spawnParticles(f.x + f.facing * 18, f.y - 185, '#fef08a', 26, 7.5);
      spawnParticles(f.x, f.y - 120, '#ef4444', 22, 6.5);
      addSpeech(f, 'SAIO DA VIDA PRA ENTRAR NA HISTÓRIA!!', '#facc15', '#7f1d1d', 110);
      addFloatingText(f.x, f.y - 190, 'FURIA +35% DANO!', '#ef4444', 18);
      pushChat(`🔥 STALIN-VARGAS ENTROU EM MODO FÚRIA HISTÓRICA!!`, { name: 'estado_novo_urss', color: '#ef4444' });
    } else {
      f.meter = Math.min(100, f.meter + 12);
      addSpeech(f, f.opp.taunts[Math.floor(Math.random() * f.opp.taunts.length)], '#fff', f.opp.color);
    }
  }
}

function applyDamage(attacker, defender, dmg, knockX, knockY, isHeavy, isLow = false) {
  if (defender.invuln > 0 || defender.state === 'ko') return;

  // Classic Street Fighter Hold-Back-to-Block!
  // Standing Back blocks High/Mid; Down+Back blocks Low/Mid.
  const holdingBack = isHoldingBack(defender);
  const crouched = defender.state === 'crouch' || (defender.isPlayer && (keys.down || gpKeys.down) && defender.y >= GROUND_Y);
  const canGuard = ['idle', 'walk', 'crouch', 'block', 'crouch_block'].includes(defender.state) && defender.y >= GROUND_Y;
  const blocked = canGuard && holdingBack && (!isLow || crouched);

  const hitX = (attacker.x + defender.x) / 2;
  const hitY = isLow ? defender.y - 34 : defender.y - 84;

  if (blocked) {
    const chip = Math.max(1, Math.round(dmg * 0.18));
    defender.hp = Math.max(1, defender.hp - chip);
    defender.vx = (attacker.x < defender.x ? 1 : -1) * (knockX * 0.45);
    defender.state = crouched ? 'crouch_block' : 'block';
    defender.stateTimer = 0;
    defender.stateDur = 14;
    defender.meter = Math.min(100, defender.meter + 6);
    attacker.meter = Math.min(100, attacker.meter + 4);
    SFX.block();
    spawnParticles(hitX, hitY, '#38bdf8', 10, 5);
    addFloatingText(hitX, hitY - 22, 'DEFENDEU!', '#38bdf8', 16);
    return;
  }

  defender.hp = Math.max(0, defender.hp - dmg);
  defender.vx = (attacker.x < defender.x ? 1 : -1) * knockX;
  if (knockY) defender.vy = knockY;
  defender.state = 'hurt'; defender.stateTimer = 0; defender.stateDur = isHeavy ? 18 : 12;

  attacker.meter = Math.min(100, attacker.meter + (isHeavy ? 14 : 9));
  defender.meter = Math.min(100, defender.meter + 10);
  attacker.comboCount++; attacker.comboTimer = 70;

  hitstop = isHeavy ? 5 : 3; shake = isHeavy ? 12 : 6;
  if (isHeavy) SFX.hitHeavy(); else SFX.hitLight();
  spawnParticles(hitX, hitY, isHeavy ? '#facc15' : '#fb923c', isHeavy ? 18 : 10, isHeavy ? 7 : 4.5);

  if (attacker.comboCount >= 2) {
    const labels = ['', '', '2 HITS!', '3 HITS! REFUTADO!', '4 HITS! HUMILHADO!', 'COMBO MONSTRO!'];
    addFloatingText(defender.x, defender.y - 166, labels[Math.min(attacker.comboCount, labels.length - 1)], '#facc15', 19);
  }

  if (!defender.isPlayer && defender.opp.id === 'capitao_burnout' && !burnoutWOTriggered && defender.hp <= defender.maxHp * 0.65 && defender.hp > 0) {
    triggerBurnoutWO();
    return;
  }

  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.vx = (attacker.x < defender.x ? 1 : -1) * 10.5;
    defender.vy = -10.5;
    hitstop = 14; shake = 22; SFX.ko();
    announcerText = 'K.O.!!'; announcerTimer = 95;
    phase = 'round_end'; phaseTimer = 110;
    if (attacker.isPlayer) { p1Wins++; p1.state = 'win'; } else { p2Wins++; p2.state = 'win'; }
  }
}

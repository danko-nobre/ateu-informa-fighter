// ============================================================================
// HUD & FULL RENDER (960x540 CRISP)
// ============================================================================
function drawHUD() {
  // P1 Portrait
  ctx.fillStyle = '#1d4ed8'; ctx.fillRect(16, 12, 68, 68);
  if (pedroImg.complete && pedroImg.naturalWidth > 0) ctx.drawImage(pedroImg, 19, 15, 62, 62);
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4; ctx.strokeRect(16, 12, 68, 68);

  // P2 Portrait
  const opp = p2.opp;
  ctx.fillStyle = opp.color; ctx.fillRect(W - 84, 12, 68, 68);
  const oppImg = SPRITES[opp.id];
  if (oppImg && oppImg.complete && oppImg.naturalWidth > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.beginPath(); ctx.rect(W - 81, 15, 62, 62); ctx.clip();
    ctx.translate(W - 19, 15); ctx.scale(-1, 1);
    ctx.drawImage(oppImg, 28, 8, 200, 200, 0, 0, 62, 62);
    ctx.restore();
  }
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4; ctx.strokeRect(W - 84, 12, 68, 68);

  // Names
  ctx.font = '900 18px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#000'; ctx.fillText('PEDRO IVO', 95, 32);
  ctx.fillStyle = '#fff'; ctx.fillText('PEDRO IVO', 93, 30);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#000'; ctx.fillText(p2.name, W - 92, 32);
  ctx.fillStyle = '#fff'; ctx.fillText(p2.name, W - 94, 30);

  // Health Bars
  const barW = 336, barH = 22;
  ctx.fillStyle = '#7f1d1d'; ctx.fillRect(93, 38, barW, barH);
  const p1Disp = Math.max(0, p1.displayHp / p1.maxHp) * barW;
  const p1Curr = Math.max(0, p1.hp / p1.maxHp) * barW;
  ctx.fillStyle = '#ef4444'; ctx.fillRect(93 + (barW - p1Disp), 38, p1Disp, barH);
  ctx.fillStyle = '#facc15'; ctx.fillRect(93 + (barW - p1Curr), 38, p1Curr, barH);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(93, 38, barW, barH);

  ctx.fillStyle = '#7f1d1d'; ctx.fillRect(W - 93 - barW, 38, barW, barH);
  const p2Disp = Math.max(0, p2.displayHp / p2.maxHp) * barW;
  const p2Curr = Math.max(0, p2.hp / p2.maxHp) * barW;
  ctx.fillStyle = '#ef4444'; ctx.fillRect(W - 93 - barW, 38, p2Disp, barH);
  ctx.fillStyle = '#facc15'; ctx.fillRect(W - 93 - barW, 38, p2Curr, barH);
  ctx.strokeStyle = '#fff'; ctx.strokeRect(W - 93 - barW, 38, barW, barH);

  // Super / Pistola Meters
  const mW = 220, mH = 10;
  ctx.fillStyle = '#18181b'; ctx.fillRect(93, 66, mW, mH);
  ctx.fillStyle = p1.meter >= 100 ? (tick % 10 < 5 ? '#ef4444' : '#facc15') : '#38bdf8';
  ctx.fillRect(93, 66, (p1.meter / 100) * mW, mH);
  ctx.strokeStyle = '#a1a1aa'; ctx.lineWidth = 1.5; ctx.strokeRect(93, 66, mW, mH);
  if (p1.meter >= 100) {
    ctx.fillStyle = '#000'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
    ctx.fillText('PISTOLA MAX! [ESPAÇO]', 94, 92);
    ctx.fillStyle = '#facc15'; ctx.fillText('PISTOLA MAX! [ESPAÇO]', 93, 91);
  }

  ctx.fillStyle = '#18181b'; ctx.fillRect(W - 93 - mW, 66, mW, mH);
  ctx.fillStyle = p2.meter >= 100 ? '#ef4444' : '#c084fc';
  ctx.fillRect(W - 93 - (p2.meter / 100) * mW, 66, (p2.meter / 100) * mW, mH);
  ctx.strokeStyle = '#a1a1aa'; ctx.strokeRect(W - 93 - mW, 66, mW, mH);

  // Round Stars
  ctx.font = 'bold 18px sans-serif'; ctx.fillStyle = '#facc15';
  ctx.textAlign = 'right'; ctx.fillText('★'.repeat(p1Wins) + '☆'.repeat(Math.max(0, 2 - p1Wins)), 426, 82);
  ctx.textAlign = 'left'; ctx.fillText('★'.repeat(p2Wins) + '☆'.repeat(Math.max(0, 2 - p2Wins)), W - 426, 82);

  // Center VS + Timer (clean, zero overlap!)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#000'; ctx.font = '900 34px monospace';
  ctx.fillText(String(roundTime).padStart(2, '0'), W / 2 + 2, 62);
  ctx.fillStyle = roundTime <= 15 ? '#ef4444' : '#facc15';
  ctx.fillText(String(roundTime).padStart(2, '0'), W / 2, 60);
  ctx.fillStyle = '#000'; ctx.font = '900 15px monospace';
  ctx.fillText('VS', W / 2 + 1, 29);
  ctx.fillStyle = '#f97316';
  ctx.fillText('VS', W / 2, 28);
}

function render() {
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

  drawStage(resolveStage());

  if (superFlash > 0) {
    ctx.fillStyle = `rgba(10, 5, 25, ${Math.min(0.76, superFlash / 26)})`;
    ctx.fillRect(0, 0, W, H);
  }

  afterimages.forEach(ai => {
    const img = SPRITES[ai.sheetKey], meta = SPRITE_META[ai.sheetKey];
    if (!img || !img.complete || !img.naturalWidth) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = (ai.life / ai.maxLife) * 0.32;
    ctx.translate(Math.round(ai.x), Math.round(ai.y));
    ctx.scale(ai.facing, 1);
    const col = ai.frameIdx % meta.cols, row = Math.floor(ai.frameIdx / meta.cols);
    ctx.drawImage(img, col * meta.cell, row * meta.cell, meta.cell, meta.cell, -106, -202, 212, 212);
    ctx.restore();
  });

  jets.forEach(j => {
    if (!fxAtlasImg.complete || !fxAtlasImg.naturalWidth) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(j.x), Math.round(j.y));
    ctx.scale(Math.sign(j.vx) || 1, 1);
    ctx.drawImage(fxAtlasImg, 2 * 256, 0, 256, 256, -86, -86, 172, 172);
    ctx.restore();
  });

  if (p1 && p2) {
    drawFighterSprite(p2);
    drawFighterSprite(p1);
  }

  if (cameoLider) {
    const glImg = SPRITES['grande_lider'];
    if (glImg && glImg.complete && glImg.naturalWidth) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(cameoLider.x), Math.round(cameoLider.y));
      ctx.fillStyle = 'rgba(220,38,38,0.35)';
      ctx.beginPath(); ctx.ellipse(0, -96, 68, 96, 0, 0, Math.PI * 2); ctx.fill();
      ctx.scale(cameoLider.facing, 1);
      ctx.drawImage(glImg, 0, 256, 256, 256, -114, -218, 228, 228);
      ctx.restore();
    }
  }

  projectiles.forEach(pr => {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(pr.x), Math.round(pr.y));
    const dir = Math.sign(pr.vx) || 1;

    if (fxAtlasImg.complete && fxAtlasImg.naturalWidth) {
      if (pr.kind === 'missile') {
        // Falling pixel-art missile pointing downward!
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(fxAtlasImg, 3 * 256, 0, 256, 256, -42, -42, 84, 84);
      } else if (pr.kind === 'hmissile') {
        ctx.scale(dir, 1);
        ctx.drawImage(fxAtlasImg, 3 * 256, 0, 256, 256, -44, -44, 88, 88);
      } else if (pr.kind === 'book') {
        ctx.rotate(tick * 0.22 * dir);
        ctx.drawImage(fxAtlasImg, 3 * 256, 256, 256, 256, -38, -38, 76, 76);
      } else {
        // Energy Fireball orbs! (4=Cyan Hadouken, 5=Red-Gold Super, 6=Purple Plasma)
        const fxCol = (pr.kind === 'rant' || pr.kind === 'ice') ? 0 : (pr.kind === 'ban' || pr.kind === 'sectario') ? 1 : 2;
        const orbSize = (pr.kind === 'ban' || pr.kind === 'sectario') ? 116 : 92;
        ctx.save();
        ctx.scale(dir, 1);
        const pulse = 1 + Math.sin(tick * 0.5) * 0.05;
        ctx.scale(pulse, pulse);
        ctx.drawImage(fxAtlasImg, fxCol * 256, 256, 256, 256, -orbSize / 2, -orbSize / 2, orbSize, orbSize);
        ctx.restore();

        // Integrated arcade outlined text right over the glowing energy orb (no boxy rectangle!)
        if (pr.text) {
          ctx.font = (pr.kind === 'ban' || pr.kind === 'sectario') ? '900 16px monospace' : '900 13px monospace';
          ctx.textAlign = 'center';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#09090b';
          ctx.strokeText(pr.text, 0, 5);
          ctx.fillStyle = (pr.kind === 'rant') ? '#fef08a' : '#ffffff';
          ctx.fillText(pr.text, 0, 5);
        }
      }
    }
    ctx.restore();
  });

  particles.forEach(pt => {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  });
  ctx.globalAlpha = 1;

  speechBubbles.forEach(b => {
    const f = b.fighter;
    ctx.save();
    ctx.font = 'bold 15px monospace';
    const tw = ctx.measureText(b.text).width + 22;
    const bx = Math.max(tw / 2 + 10, Math.min(W - tw / 2 - 10, f.x));
    const by = f.y - 208;
    ctx.fillStyle = b.bg; ctx.fillRect(bx - tw / 2, by - 22, tw, 30);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.strokeRect(bx - tw / 2, by - 22, tw, 30);
    ctx.fillStyle = b.color; ctx.textAlign = 'center';
    ctx.fillText(b.text, bx, by - 2);
    ctx.restore();
  });

  floatingTexts.forEach(ft => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, ft.life / 18);
    ctx.font = `900 ${ft.size}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000'; ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
    ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });

  if (p1 && p2 && phase !== 'menu' && phase !== 'tower') drawHUD();

  // Render Coletivização Total Vortex (Stalin-Vargas)
  if (vortex) {
    ctx.save();
    ctx.translate(vortex.x, vortex.y);
    const rad = 45 + Math.sin(tick * 0.4) * 14;
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, rad + 36, tick * 0.15, tick * 0.15 + Math.PI * 1.5); ctx.stroke();
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, rad, -tick * 0.2, -tick * 0.2 + Math.PI * 1.4); ctx.stroke();
    ctx.fillStyle = 'rgba(220,38,38,0.24)';
    ctx.beginPath(); ctx.arc(0, 0, rad + 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('★', 0, 12);
    ctx.restore();
  }

  // Render Golpe Devastador Shockwaves
  shockwaves.forEach(sw => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - sw.r / sw.maxR);
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.ellipse(sw.x, sw.y - 6, sw.r, sw.r * 0.28, 0, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(sw.x, sw.y - 6, sw.r * 0.85, sw.r * 0.22, 0, Math.PI, 0); ctx.stroke();
    ctx.restore();
  });

  // Render Plano Quinquenal Pixel-Art Soviet Tanks
  tanks.forEach(tk => {
    ctx.save();
    ctx.translate(Math.round(tk.x), Math.round(tk.y));
    ctx.scale(Math.sign(tk.vx) || 1, 1);
    // Treads
    ctx.fillStyle = '#1c1917'; ctx.fillRect(-48, -22, 96, 22);
    ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeRect(-48, -22, 96, 22);
    ctx.fillStyle = '#57534e';
    for (let wx = -36; wx <= 36; wx += 18) { ctx.fillRect(wx - 5, -16, 10, 10); }
    // Olive Hull
    ctx.fillStyle = '#3f4f26'; ctx.fillRect(-42, -42, 84, 22); ctx.strokeRect(-42, -42, 84, 22);
    // Turret + Cannon Barrel
    ctx.fillStyle = '#4d5d2b'; ctx.fillRect(-24, -64, 46, 24); ctx.strokeRect(-24, -64, 46, 24);
    ctx.fillStyle = '#364420'; ctx.fillRect(20, -58, 42, 10); ctx.strokeRect(20, -58, 42, 10);
    // Red Star emblem on turret
    ctx.fillStyle = '#ef4444'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('★', -2, -46);
    ctx.restore();
  });

  // Render Giant 16-bit Pixel-Art Cockatoo (2-frame flapping from fxAtlasImg!)
  cockatoos.forEach(ck => {
    if (!fxAtlasImg.complete || !fxAtlasImg.naturalWidth) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(ck.x), Math.round(ck.y));
    ctx.scale(Math.sign(ck.vx) || 1, 1);
    const wingFrame = (Math.floor(tick / 6) % 2); // 0 = wings UP, 1 = wings DOWN
    ctx.drawImage(fxAtlasImg, wingFrame * 256, 0, 256, 256, -108, -108, 216, 216);
    ctx.restore();
    if (ck.shout) {
      ctx.save();
      ctx.font = '900 15px monospace';
      const tw = ctx.measureText(ck.shout).width + 24;
      const bx = Math.max(tw / 2 + 10, Math.min(W - tw / 2 - 10, ck.x));
      const by = Math.max(106, ck.y - 112);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(bx - tw / 2, by - 22, tw, 30);
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx - tw / 2, by - 22, tw, 30);
      ctx.fillStyle = '#b91c1c';
      ctx.textAlign = 'center';
      ctx.fillText(ck.shout, bx, by - 2);
      ctx.restore();
    }
  });

  // Render Stampede (Grande Líder's JOGAR O GADO!)
  stampede.forEach(st => {
    const img = SPRITES[st.sheetKey], meta = SPRITE_META[st.sheetKey];
    if (!img || !img.complete || !img.naturalWidth) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(st.x), Math.round(st.y - Math.abs(Math.sin(tick * 0.4 + st.x * 0.05)) * 18));
    ctx.scale(Math.sign(st.vx) || 1, 1);
    const frame = (Math.floor(tick / 5) % 2);
    ctx.drawImage(img, frame * meta.cell, 0, meta.cell, meta.cell, -54, -104, 108, 108);
    ctx.restore();
  });

  // Render Screen Crack (Grande Líder's RACHAR TUDO!)
  if (screenCrack) {
    ctx.save();
    // Split screen red/blue faction tint!
    ctx.fillStyle = 'rgba(220,38,38,0.16)'; ctx.fillRect(0, 0, W / 2, H);
    ctx.fillStyle = 'rgba(37,99,235,0.14)'; ctx.fillRect(W / 2, 0, W / 2, H);
    // Jagged glowing fissure down center of screen!
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2 - 22, 110); ctx.lineTo(W / 2 + 28, 220);
    ctx.lineTo(W / 2 - 26, 350); ctx.lineTo(W / 2 + 18, 450); ctx.lineTo(W / 2 - 8, H);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3; ctx.stroke();

    if (!screenCrack.resolved && screenCrack.qteTimer > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.84)';
      ctx.fillRect(W / 2 - 250, H / 2 - 46, 500, 86);
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
      ctx.strokeRect(W / 2 - 250, H / 2 - 46, 500, 86);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ef4444'; ctx.font = '900 22px monospace';
      ctx.fillText('PARTIDO RACHANDO!!', W / 2, H / 2 - 14);
      ctx.fillStyle = '#facc15'; ctx.font = '900 18px monospace';
      ctx.fillText(`APERTE [J] OU [ESPAÇO] RÁPIDO! (${screenCrack.qteHits}/${screenCrack.qteNeeded})`, W / 2, H / 2 + 20);
    } else if (screenCrack.invertedTimer > 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.font = '900 16px monospace';
      ctx.fillText('CONTROLES INVERTIDOS PELO RACHA!', W / 2 + 1, 117);
      ctx.fillStyle = '#ef4444';
      ctx.fillText('CONTROLES INVERTIDOS PELO RACHA!', W / 2, 116);
    }
    ctx.restore();
  }

  // Render MARVEL VS CAPCOM HYPER COMBO CUT-IN!
  if (superCutin) {
    const sc = superCutin;
    const prog = 1 - (sc.timer / sc.maxTimer);
    ctx.save();
    // Dark dramatic band across middle-full screen
    ctx.fillStyle = 'rgba(5, 5, 18, 0.90)';
    ctx.fillRect(0, 0, W, H);

    // Iconic MvC Horizontal Rainbow/Neon Speed-Lines!
    const lineColors = ['#38bdf8', '#facc15', '#ef4444', '#ffffff', sc.color, '#22c55e'];
    for (let i = 0; i < 36; i++) {
      const ly = (i * 17 + tick * 7) % H;
      const lw = 180 + ((i * 97) % 480);
      const lx = ((i * 193 + tick * 42) % (W + lw)) - lw;
      ctx.fillStyle = lineColors[i % lineColors.length];
      ctx.globalAlpha = 0.72;
      ctx.fillRect(lx, ly, lw, 4 + (i % 4) * 3);
    }
    ctx.globalAlpha = 1;

    // Giant MvC Radial Energy Burst Ring behind portrait!
    const cx = sc.fighter.isPlayer ? 310 : W - 310;
    const cy = H / 2;
    const rad = 110 + prog * 130;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();

    // Giant Zoomed Character Sprite sliding in!
    const sk = sc.fighter.isPlayer ? 'pedro' : sc.fighter.opp.id;
    const img = SPRITES[sk], meta = SPRITE_META[sk];
    if (img && img.complete && img.naturalWidth) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const slide = Math.min(1, prog * 3.5);
      const px = sc.fighter.isPlayer ? (-120 + slide * 420) : (W + 120 - slide * 420);
      ctx.translate(px, cy + 165);
      if (!sc.fighter.isPlayer) ctx.scale(-1, 1);
      // Use dramatic special/super pose frame!
      const fIdx = sc.fighter.isPlayer ? 12 : 4;
      const col = fIdx % meta.cols, row = Math.floor(fIdx / meta.cols);
      ctx.drawImage(img, col * meta.cell, row * meta.cell, meta.cell, meta.cell, -210, -390, 420, 420);
      ctx.restore();
    }

    // Bold Arcade Title & Quote Banner
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(0, H - 118, W, 94);
    ctx.fillStyle = sc.color;
    ctx.fillRect(0, H - 122, W, 5);
    ctx.fillRect(0, H - 24, W, 5);

    ctx.textAlign = 'center';
    ctx.font = '900 38px monospace';
    ctx.fillStyle = '#000'; ctx.fillText(sc.title, W / 2 + 3, H - 68);
    ctx.fillStyle = '#facc15'; ctx.fillText(sc.title, W / 2, H - 71);

    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sc.subtitle, W / 2, H - 38);
    ctx.restore();
  }

  if (announcerTimer > 0 && announcerText) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '900 68px monospace';
    ctx.fillStyle = '#000'; ctx.fillText(announcerText, W / 2 + 4, H / 2 + 4);
    ctx.fillStyle = (announcerText === 'K.O.!!' || announcerText === 'W.O.!!') ? '#ef4444' : '#facc15';
    ctx.fillText(announcerText, W / 2, H / 2);
    ctx.restore();
  }

  ctx.restore();
}

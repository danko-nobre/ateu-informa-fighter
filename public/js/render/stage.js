// ============================================================================
// STAGES: 16-BIT PRAÇA VERMELHA + CLEAN WHITE TRAINING ROOM
// ============================================================================
function resolveStage() {
  const mode = stageSelect.value;
  if (mode === 'kremlin') return 'kremlin';
  if (mode === 'training') return 'training';
  return p2 ? p2.opp.stage : 'kremlin';
}

function drawStage(stage) {
  if (stage === 'kremlin' && pracaStageImg.complete && pracaStageImg.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pracaStageImg, 0, 0, W, H);
    // Subtle dark gradient at very top so HUD pops cleanly
    const tg = ctx.createLinearGradient(0, 0, 0, 96);
    tg.addColorStop(0, 'rgba(0,0,0,0.45)');
    tg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tg;
    ctx.fillRect(0, 0, W, 96);
  } else {
    // Clean Street Fighter Training Room (Sala Branca minimalista!)
    ctx.fillStyle = '#f4f4f5';
    ctx.fillRect(0, 0, W, 385);
    // Crisp architectural grid
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 385); ctx.stroke(); }
    for (let y = 0; y <= 385; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // Subtle horizon band
    ctx.fillStyle = '#d4d4d8';
    ctx.fillRect(0, 383, W, 4);
    // Perspective floor
    ctx.fillStyle = '#e4e4e7';
    ctx.fillRect(0, 387, W, H - 387);
    ctx.strokeStyle = '#d4d4d8';
    for (let x = -240; x <= W + 240; x += 64) {
      ctx.beginPath(); ctx.moveTo(W / 2 + (x - W / 2) * 0.55, 387); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 415; y < H; y += 34) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // Subtle dark top scrim for HUD contrast
    const tg = ctx.createLinearGradient(0, 0, 0, 94);
    tg.addColorStop(0, 'rgba(15,23,42,0.55)');
    tg.addColorStop(1, 'rgba(15,23,42,0)');
    ctx.fillStyle = tg;
    ctx.fillRect(0, 0, W, 94);
  }
}

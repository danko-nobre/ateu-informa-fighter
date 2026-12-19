// ============================================================================
// CRISP LOSSLESS SPRITESHEET RENDERER
// ============================================================================
function getSpriteFrame(f) {
  if (f.isPlayer) {
    // 4x4 (16 frames) Pedro Ivo!
    switch (f.state) {
      case 'idle': return 0;
      case 'walk': { const seq = [1, 2, 3, 2]; return seq[Math.floor(tick / 6) % 4]; }
      case 'block': return 4;
      case 'crouch':
      case 'crouch_block': return 5;
      case 'crouch_punch': return 6;
      case 'crouch_kick': return 7;
      case 'punch': return 8;
      case 'kick': return 9;
      case 'jump': return 1;
      case 'jump_kick': return 10;
      case 'special': return 11;
      case 'super': return 12;
      case 'hurt': return 13;
      case 'ko': return 14;
      case 'win':
      case 'taunt': return 15;
      default: return 0;
    }
  } else {
    if (f.opp.id === 'grande_lider' || f.opp.id === 'stalin_vargas') {
      switch (f.state) {
        case 'idle': return 0;
        case 'walk': return (Math.floor(tick / 7) % 2);
        case 'jump': case 'jump_kick': return 3;
        case 'crouch': case 'block': case 'crouch_block': return 0;
        case 'punch': case 'crouch_punch': return 2;
        case 'kick': case 'crouch_kick': return 3;
        case 'special': case 'super': return 4;
        case 'taunt': case 'win': return 5; // Shirtless flex!
        case 'hurt': return 6;
        case 'ko': return 7;
        default: return 0;
      }
    }
    switch (f.state) {
      case 'idle': return 0;
      case 'walk': return (Math.floor(tick / 7) % 2);
      case 'jump': case 'jump_kick': return 3;
      case 'crouch': case 'block': case 'crouch_block': return 5;
      case 'punch': case 'crouch_punch': return 2;
      case 'kick': case 'crouch_kick': return 3;
      case 'special': case 'super': return 4;
      case 'hurt': return 6;
      case 'ko': return 7;
      case 'win': case 'taunt': return 4;
      default: return 0;
    }
  }
}

function drawFighterSprite(f) {
  const sheetKey = f.isPlayer ? 'pedro' : f.opp.id;
  const img = SPRITES[sheetKey];
  const meta = SPRITE_META[sheetKey];
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(f.x), Math.round(f.y));

  const shadowScale = Math.max(0.45, 1 - (GROUND_Y - f.y) / 260);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath(); ctx.ellipse(0, 2, 52 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();

  if (f.meter >= 100 || f.state === 'super' || (f.opp && f.opp.id === 'grande_lider' && f.state === 'taunt')) {
    ctx.fillStyle = f.state === 'super' ? 'rgba(239,68,68,0.38)' : 'rgba(250,204,21,0.20)';
    ctx.beginPath(); ctx.ellipse(0, -90, 58 + Math.sin(tick * 0.4) * 7, 88, 0, 0, Math.PI * 2); ctx.fill();
  }

  ctx.scale(f.facing, 1);

  const frameIdx = getSpriteFrame(f);
  const col = frameIdx % meta.cols;
  const row = Math.floor(frameIdx / meta.cols);

  let scaleX = 1, scaleY = 1, offY = 0;
  if (f.state === 'idle') {
    const breath = Math.sin(tick * 0.16 + (f.isPlayer ? 0 : 1.5));
    scaleY = 1 + breath * 0.02;
    scaleX = 1 - breath * 0.012;
  } else if (f.state === 'hurt') {
    offY = -4;
    if (tick % 4 < 2) ctx.filter = 'brightness(1.75)';
  } else if (f.state === 'block' || f.state === 'crouch_block') {
    ctx.filter = 'brightness(1.25)';
  }

  ctx.translate(0, offY);
  ctx.scale(scaleX, scaleY);

  const drawSize = (f.opp && f.opp.id === 'stalin_vargas') ? 244 : (f.opp && f.opp.id === 'grande_lider') ? 228 : 212;
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, col * meta.cell, row * meta.cell, meta.cell, meta.cell, -drawSize / 2, -drawSize + 10, drawSize, drawSize);
  }
  ctx.restore();
}

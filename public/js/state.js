// ============================================================================
// GAME STATE
// ============================================================================
let gameMode = 'arcade', selectedOppIndex = 0, currentOppIndex = 0;
let phase = 'menu';
let phaseTimer = 0, roundNum = 1, roundTime = 99, roundTimeAcc = 0;
let p1Wins = 0, p2Wins = 0, hitstop = 0, shake = 0, superFlash = 0, tick = 0;
let announcerText = '', announcerTimer = 0, fightElapsed = 0;
let burnoutWOTriggered = false, cameoLider = null, lastWinWasWO = false;
let superCutin = null; // { fighter, title, subtitle, color, timer, maxTimer, onDone }
let cockatoos = []; // Giant cockatoo entities for Tijolo's TCHHHHIIIIIO super!
let stampede = []; // Grande Líder's JOGAR O GADO stampede entities!
let screenCrack = null, vortex = null; let shockwaves = [], tanks = []; // Grande Líder's RACHAR TUDO { timer, qteTimer, qteHits, invertedTimer }

let p1 = null, p2 = null;
let projectiles = [], particles = [], afterimages = [], jets = [], floatingTexts = [], speechBubbles = [];
const keys = { left: false, right: false, up: false, down: false };

function makeFighter(isPlayer, oppData = null) {
  const diff = difficultySelect.value;
  const hpMult = isPlayer ? 1 : (diff === 'easy' ? 0.85 : diff === 'hard' ? 1.18 : 1.0);
  const maxHp = isPlayer ? 115 : Math.round(oppData.hp * hpMult);
  return {
    isPlayer, opp: oppData,
    name: isPlayer ? 'PEDRO IVO' : oppData.shortName,
    x: isPlayer ? 250 : 710, y: GROUND_Y, vx: 0, vy: 0,
    facing: isPlayer ? 1 : -1,
    w: 66, h: 145,
    hp: maxHp, displayHp: maxHp, maxHp, meter: 0,
    state: 'idle', // idle, walk, jump, crouch, block, crouch_block, punch, crouch_punch, kick, crouch_kick, jump_kick, special, super, taunt, hurt, ko, win
    stateTimer: 0, stateDur: 0, hasHit: false,
    specialCooldown: 0, tauntCooldown: 90,
    comboCount: 0, comboTimer: 0, invuln: 0, aiTimer: 22, frozenTimer: 0, furyTimer: 0
  };
}

function addSpeech(fighter, text, color = '#fff', bg = '#111', life = 95) {
  speechBubbles = speechBubbles.filter(b => b.fighter !== fighter);
  speechBubbles.push({ fighter, text, color, bg, life, maxLife: life });
}
function spawnParticles(x, y, color, count = 12, speed = 5.5) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * speed;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, size: 3 + Math.random() * 5, color, life: 16 + Math.random() * 14, maxLife: 30 });
  }
}
function addFloatingText(x, y, text, color = '#facc15', size = 20) {
  floatingTexts.push({ x, y, text, color, size, life: 54, maxLife: 54 });
}
function spawnAfterimage(f) {
  afterimages.push({
    sheetKey: f.isPlayer ? 'pedro' : f.opp.id,
    frameIdx: getSpriteFrame(f),
    x: f.x, y: f.y, facing: f.facing, life: 10, maxLife: 10
  });
}

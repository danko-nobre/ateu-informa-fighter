// ============================================================================
// DOM & LIVE CHAT
// ============================================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W = 960, H = 540, GROUND_Y = 480;

const menuOverlay = document.getElementById('menuOverlay');
const towerOverlay = document.getElementById('towerOverlay');
const resultOverlay = document.getElementById('resultOverlay');
const opponentGrid = document.getElementById('opponentGrid');
const towerList = document.getElementById('towerList');
const liveChatEl = document.getElementById('liveChat');
const viewerCountEl = document.getElementById('viewerCount');
const difficultySelect = document.getElementById('difficultySelect');
const stageSelect = document.getElementById('stageSelect');
const superBtn = null;
document.getElementById('channelAvatar').src = PEDRO_PORTRAIT_SRC;
const menuMuteBtn = document.getElementById('menuMuteBtn');
const barMuteBtn = document.getElementById('barMuteBtn');

let viewers = 4812;
function pushChat(text, forcedNick = null) {
  const user = forcedNick || CHAT_NICKS[Math.floor(Math.random() * CHAT_NICKS.length)];
  const div = document.createElement('div');
  div.className = 'leading-snug break-words';
  div.innerHTML = `<span class="font-bold" style="color:${user.color}">${user.name}</span> <span class="text-[var(--foreground)]/90">${text}</span>`;
  liveChatEl.appendChild(div);
  while (liveChatEl.children.length > 50) liveChatEl.removeChild(liveChatEl.firstChild);
  liveChatEl.scrollTop = liveChatEl.scrollHeight;
  viewers += Math.floor(Math.random() * 21) - 4;
  if (viewers < 1200) viewers = 1200;
  viewerCountEl.textContent = viewers.toLocaleString('pt-BR');
}

document.getElementById('chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const inp = document.getElementById('chatInput');
  const txt = inp.value.trim();
  if (!txt) return;
  pushChat(txt.replace(/</g, '&lt;'), { name: 'você', color: '#38bdf8' });
  inp.value = '';
});

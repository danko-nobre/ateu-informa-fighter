import { ARENA_HEIGHT, ARENA_WIDTH, MAX_METER } from "../game/constants";
import type {
  FloatingText,
  GameState,
  SpeechAnchor,
  SpeechBubble,
  SuperCutin,
} from "../game/types";
import { isImageReady, type RenderAssets } from "./assets-types";

const SPEED_LINE_COLORS = ["#38bdf8", "#facc15", "#ef4444", "#ffffff", "#22c55e"] as const;

export function drawHUD(
  ctx: CanvasRenderingContext2D,
  state: Readonly<GameState>,
  assets: RenderAssets,
): void {
  const { p1, p2 } = state;

  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(16, 12, 68, 68);
  if (isImageReady(assets.pedroPortrait)) {
    ctx.drawImage(assets.pedroPortrait, 19, 15, 62, 62);
  }
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 12, 68, 68);

  const opp = p2.opp;
  ctx.fillStyle = opp?.color ?? "#dc2626";
  ctx.fillRect(ARENA_WIDTH - 84, 12, 68, 68);
  const oppImg = opp ? assets.sprites[opp.id] : undefined;
  if (isImageReady(oppImg)) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.beginPath();
    ctx.rect(ARENA_WIDTH - 81, 15, 62, 62);
    ctx.clip();
    ctx.translate(ARENA_WIDTH - 19, 15);
    ctx.scale(-1, 1);
    ctx.drawImage(oppImg, 28, 8, 200, 200, 0, 0, 62, 62);
    ctx.restore();
  }
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 4;
  ctx.strokeRect(ARENA_WIDTH - 84, 12, 68, 68);

  ctx.font = "900 18px monospace";
  ctx.textAlign = "left";
  ctx.fillStyle = "#000";
  ctx.fillText("PEDRO IVO", 95, 32);
  ctx.fillStyle = "#fff";
  ctx.fillText("PEDRO IVO", 93, 30);

  ctx.textAlign = "right";
  ctx.fillStyle = "#000";
  ctx.fillText(p2.name, ARENA_WIDTH - 92, 32);
  ctx.fillStyle = "#fff";
  ctx.fillText(p2.name, ARENA_WIDTH - 94, 30);

  const barW = 336;
  const barH = 22;
  ctx.fillStyle = "#7f1d1d";
  ctx.fillRect(93, 38, barW, barH);
  const p1Disp = Math.max(0, p1.displayHp / p1.maxHp) * barW;
  const p1Curr = Math.max(0, p1.hp / p1.maxHp) * barW;
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(93 + (barW - p1Disp), 38, p1Disp, barH);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(93 + (barW - p1Curr), 38, p1Curr, barH);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.strokeRect(93, 38, barW, barH);

  ctx.fillStyle = "#7f1d1d";
  ctx.fillRect(ARENA_WIDTH - 93 - barW, 38, barW, barH);
  const p2Disp = Math.max(0, p2.displayHp / p2.maxHp) * barW;
  const p2Curr = Math.max(0, p2.hp / p2.maxHp) * barW;
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(ARENA_WIDTH - 93 - barW, 38, p2Disp, barH);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(ARENA_WIDTH - 93 - barW, 38, p2Curr, barH);
  ctx.strokeStyle = "#fff";
  ctx.strokeRect(ARENA_WIDTH - 93 - barW, 38, barW, barH);

  const mW = 220;
  const mH = 10;
  ctx.fillStyle = "#18181b";
  ctx.fillRect(93, 66, mW, mH);
  ctx.fillStyle = p1.meter >= MAX_METER ? (state.tick % 10 < 5 ? "#ef4444" : "#facc15") : "#38bdf8";
  ctx.fillRect(93, 66, (p1.meter / MAX_METER) * mW, mH);
  ctx.strokeStyle = "#a1a1aa";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(93, 66, mW, mH);
  if (p1.meter >= MAX_METER) {
    ctx.fillStyle = "#000";
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "left";
    ctx.fillText("PISTOLA MAX! [ESPAÇO]", 94, 92);
    ctx.fillStyle = "#facc15";
    ctx.fillText("PISTOLA MAX! [ESPAÇO]", 93, 91);
  }

  ctx.fillStyle = "#18181b";
  ctx.fillRect(ARENA_WIDTH - 93 - mW, 66, mW, mH);
  ctx.fillStyle = p2.meter >= MAX_METER ? "#ef4444" : "#c084fc";
  ctx.fillRect(ARENA_WIDTH - 93 - (p2.meter / MAX_METER) * mW, 66, (p2.meter / MAX_METER) * mW, mH);
  ctx.strokeStyle = "#a1a1aa";
  ctx.strokeRect(ARENA_WIDTH - 93 - mW, 66, mW, mH);

  ctx.font = "bold 18px sans-serif";
  ctx.fillStyle = "#facc15";
  ctx.textAlign = "right";
  ctx.fillText("★".repeat(state.p1Wins) + "☆".repeat(Math.max(0, 2 - state.p1Wins)), 426, 82);
  ctx.textAlign = "left";
  ctx.fillText(
    "★".repeat(state.p2Wins) + "☆".repeat(Math.max(0, 2 - state.p2Wins)),
    ARENA_WIDTH - 426,
    82,
  );

  ctx.textAlign = "center";
  ctx.fillStyle = "#000";
  ctx.font = "900 34px monospace";
  ctx.fillText(String(state.roundTime).padStart(2, "0"), ARENA_WIDTH / 2 + 2, 62);
  ctx.fillStyle = state.roundTime <= 15 ? "#ef4444" : "#facc15";
  ctx.fillText(String(state.roundTime).padStart(2, "0"), ARENA_WIDTH / 2, 60);
  ctx.fillStyle = "#000";
  ctx.font = "900 15px monospace";
  ctx.fillText("VS", ARENA_WIDTH / 2 + 1, 29);
  ctx.fillStyle = "#f97316";
  ctx.fillText("VS", ARENA_WIDTH / 2, 28);
}

function resolveBubbleAnchor(
  state: Readonly<GameState>,
  bubble: Readonly<SpeechBubble>,
): SpeechAnchor | null {
  if (bubble.target === "p1") return state.p1;
  if (bubble.target === "p2") return state.p2;
  return state.cameoLider;
}

export function drawSpeechBubbles(ctx: CanvasRenderingContext2D, state: Readonly<GameState>): void {
  for (const b of state.speechBubbles) {
    const anchor = resolveBubbleAnchor(state, b);
    if (!anchor) continue;
    ctx.save();
    ctx.font = "bold 15px monospace";
    const tw = ctx.measureText(b.text).width + 22;
    const bx = Math.max(tw / 2 + 10, Math.min(ARENA_WIDTH - tw / 2 - 10, anchor.x));
    const by = anchor.y - 208;
    ctx.fillStyle = b.bg;
    ctx.fillRect(bx - tw / 2, by - 22, tw, 30);
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 3;
    ctx.strokeRect(bx - tw / 2, by - 22, tw, 30);
    ctx.fillStyle = b.color;
    ctx.textAlign = "center";
    ctx.fillText(b.text, bx, by - 2);
    ctx.restore();
  }
}

export function drawFloatingTexts(
  ctx: CanvasRenderingContext2D,
  texts: readonly FloatingText[],
): void {
  for (const ft of texts) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, ft.life / 18);
    ctx.font = `900 ${ft.size}px monospace`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#000";
    ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

export function drawSuperCutin(
  ctx: CanvasRenderingContext2D,
  sc: Readonly<SuperCutin>,
  tick: number,
  assets: RenderAssets,
): void {
  const prog = 1 - sc.timer / sc.maxTimer;
  const isPlayer = sc.fighterSide === "p1";
  ctx.save();
  ctx.fillStyle = "rgba(5, 5, 18, 0.90)";
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  const colors = [...SPEED_LINE_COLORS, sc.color];
  for (let i = 0; i < 36; i++) {
    const ly = (i * 17 + tick * 7) % ARENA_HEIGHT;
    const lw = 180 + ((i * 97) % 480);
    const lx = ((i * 193 + tick * 42) % (ARENA_WIDTH + lw)) - lw;
    ctx.fillStyle = colors[i % colors.length] ?? sc.color;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(lx, ly, lw, 4 + (i % 4) * 3);
  }
  ctx.globalAlpha = 1;

  const cx = isPlayer ? 310 : ARENA_WIDTH - 310;
  const cy = ARENA_HEIGHT / 2;
  const rad = 110 + prog * 130;
  ctx.fillStyle = "rgba(186, 230, 253, 0.25)";
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e0f2fe";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.stroke();

  const img = assets.sprites[sc.sheetKey];
  const meta = assets.spriteMeta[sc.sheetKey];
  if (isImageReady(img)) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const slide = Math.min(1, prog * 3.5);
    const px = isPlayer ? -120 + slide * 420 : ARENA_WIDTH + 120 - slide * 420;
    ctx.translate(px, cy + 165);
    if (!isPlayer) ctx.scale(-1, 1);
    const fIdx = isPlayer ? 12 : 4;
    const col = fIdx % meta.cols;
    const row = Math.floor(fIdx / meta.cols);
    ctx.drawImage(
      img,
      col * meta.cell,
      row * meta.cell,
      meta.cell,
      meta.cell,
      -210,
      -390,
      420,
      420,
    );
    ctx.restore();
  }

  ctx.fillStyle = "rgba(0,0,0,0.82)";
  ctx.fillRect(0, ARENA_HEIGHT - 118, ARENA_WIDTH, 94);
  ctx.fillStyle = sc.color;
  ctx.fillRect(0, ARENA_HEIGHT - 122, ARENA_WIDTH, 5);
  ctx.fillRect(0, ARENA_HEIGHT - 24, ARENA_WIDTH, 5);

  ctx.textAlign = "center";
  ctx.font = "900 38px monospace";
  ctx.fillStyle = "#000";
  ctx.fillText(sc.title, ARENA_WIDTH / 2 + 3, ARENA_HEIGHT - 68);
  ctx.fillStyle = "#facc15";
  ctx.fillText(sc.title, ARENA_WIDTH / 2, ARENA_HEIGHT - 71);

  ctx.font = "bold 16px monospace";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(sc.subtitle, ARENA_WIDTH / 2, ARENA_HEIGHT - 38);
  ctx.restore();
}

export function drawAnnouncer(ctx: CanvasRenderingContext2D, text: string): void {
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "900 68px monospace";
  ctx.fillStyle = "#000";
  ctx.fillText(text, ARENA_WIDTH / 2 + 4, ARENA_HEIGHT / 2 + 4);
  ctx.fillStyle = text === "K.O.!!" || text === "W.O.!!" ? "#ef4444" : "#facc15";
  ctx.fillText(text, ARENA_WIDTH / 2, ARENA_HEIGHT / 2);
  ctx.restore();
}

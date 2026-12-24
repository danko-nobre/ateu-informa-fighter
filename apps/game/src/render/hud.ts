import { hasPassiveShield } from "../game/combat";
import { ARENA_HEIGHT, ARENA_WIDTH, MAX_METER, TICKS_PER_SECOND } from "../game/constants";
import type {
  Fighter,
  FloatingText,
  GameState,
  SheetKey,
  SpeechBubble,
  SuperCutin,
} from "../game/types";
import {
  isImageReady,
  PORTRAIT_CELL,
  PORTRAIT_COLS,
  PORTRAIT_INDEX,
  type RenderAssets,
} from "./assets-types";
import {
  drawArcadeLifeBar,
  drawArcadeMeterBar,
  drawBadgeText,
  drawCenterShield,
  drawComboBadge,
  drawHudText,
  drawNameplate,
  drawRoundPips,
  HUD_FONT,
  traceChamferRect,
  traceSlantedRect,
} from "./hud-primitives";

const SPEED_LINE_COLORS = ["#22d3ee", "#facc15", "#ef4444", "#ffffff", "#38bdf8"] as const;

export function drawHUD(
  ctx: CanvasRenderingContext2D,
  state: Readonly<GameState>,
  assets: RenderAssets,
): void {
  const { p1, p2 } = state;
  const opp = p2.opp;
  const p2Accent = opp?.color ?? "#ef4444";

  ctx.save();
  traceChamferRect(ctx, 14, 12, 66, 66, 10);
  ctx.fillStyle = "#0e7490";
  ctx.fill();
  ctx.save();
  traceChamferRect(ctx, 16, 14, 62, 62, 8);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  if (isImageReady(assets.portraits)) {
    ctx.drawImage(assets.portraits, 0, 0, PORTRAIT_CELL, PORTRAIT_CELL, 16, 14, 62, 62);
  } else if (isImageReady(assets.pedroPortrait)) {
    ctx.drawImage(assets.pedroPortrait, 16, 14, 62, 62);
  }
  ctx.restore();
  traceChamferRect(ctx, 14, 12, 66, 66, 10);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 3;
  ctx.stroke();

  traceSlantedRect(ctx, 14, 64, 30, 15, 4);
  ctx.fillStyle = "#22d3ee";
  ctx.fill();
  drawBadgeText(ctx, "P1", 31, 72, 11, "#090b10");

  traceChamferRect(ctx, ARENA_WIDTH - 80, 12, 66, 66, 10);
  ctx.fillStyle = p2Accent;
  ctx.fill();
  const pIdx = opp ? PORTRAIT_INDEX[opp.id] : undefined;
  if (opp && pIdx !== undefined && isImageReady(assets.portraits)) {
    const pCol = pIdx % PORTRAIT_COLS;
    const pRow = Math.floor(pIdx / PORTRAIT_COLS);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    traceChamferRect(ctx, ARENA_WIDTH - 78, 14, 62, 62, 8);
    ctx.clip();
    ctx.translate(ARENA_WIDTH - 16, 14);
    ctx.scale(-1, 1);
    ctx.drawImage(
      assets.portraits,
      pCol * PORTRAIT_CELL,
      pRow * PORTRAIT_CELL,
      PORTRAIT_CELL,
      PORTRAIT_CELL,
      0,
      0,
      62,
      62,
    );
    ctx.restore();
  } else {
    const oppImg = opp ? assets.sprites[opp.id] : undefined;
    if (isImageReady(oppImg)) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      traceChamferRect(ctx, ARENA_WIDTH - 78, 14, 62, 62, 8);
      ctx.clip();
      ctx.translate(ARENA_WIDTH - 16, 14);
      ctx.scale(-1, 1);
      ctx.drawImage(oppImg, 28, 8, 200, 200, 0, 0, 62, 62);
      ctx.restore();
    }
  }
  traceChamferRect(ctx, ARENA_WIDTH - 80, 12, 66, 66, 10);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 3;
  ctx.stroke();

  traceSlantedRect(ctx, ARENA_WIDTH - 48, 64, 32, 15, -4);
  ctx.fillStyle = "#ef4444";
  ctx.fill();
  drawBadgeText(ctx, "CPU", ARENA_WIDTH - 34, 72, 11, "#ffffff");
  ctx.restore();

  drawNameplate(ctx, "PEDRO IVO", 88, 21, "left", "#22d3ee", 14);
  drawNameplate(ctx, p2.name, ARENA_WIDTH - 88, 21, "right", p2Accent, 14);

  const barW = 338;
  const barH = 22;
  drawArcadeLifeBar(ctx, {
    x: 88,
    y: 35,
    w: barW,
    h: barH,
    ratio: p1.hp / p1.maxHp,
    displayRatio: p1.displayHp / p1.maxHp,
    fillFrom: "right",
    skew: -10,
    tick: state.tick,
    accentStart: "#22c55e",
    accentEnd: "#facc15",
  });

  drawArcadeLifeBar(ctx, {
    x: ARENA_WIDTH - 88 - barW,
    y: 35,
    w: barW,
    h: barH,
    ratio: p2.hp / p2.maxHp,
    displayRatio: p2.displayHp / p2.maxHp,
    fillFrom: "left",
    skew: 10,
    tick: state.tick,
    accentStart: "#facc15",
    accentEnd: "#22c55e",
  });

  drawArcadeMeterBar(ctx, {
    x: 112,
    y: 63,
    w: 224,
    h: 11,
    ratio: p1.meter / MAX_METER,
    fillFrom: "left",
    skew: -6,
    tick: state.tick,
    color: "#22d3ee",
    maxColor: "#ef4444",
    tag: "ULT",
  });

  if (p1.meter >= MAX_METER) {
    const isGold = state.tick % 16 < 8;
    const kx = 194;
    const ky = 61;
    const kw = 60;
    const kh = 15;
    ctx.save();
    ctx.fillStyle = "#090b10";
    ctx.beginPath();
    ctx.roundRect(kx, ky + 1.5, kw, kh, 3.5);
    ctx.fill();
    ctx.fillStyle = isGold ? "#fef08a" : "#0f172a";
    ctx.strokeStyle = isGold ? "#090b10" : "#facc15";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(kx, ky, kw, kh - 1.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.font = `900 9.5px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isGold ? "#090b10" : "#fef08a";
    ctx.fillText("ESPAÇO", kx + kw / 2, ky + (kh - 1.5) / 2 + 0.5);
    ctx.restore();
  }

  drawArcadeMeterBar(ctx, {
    x: ARENA_WIDTH - 112 - 224,
    y: 63,
    w: 224,
    h: 11,
    ratio: p2.meter / MAX_METER,
    fillFrom: "right",
    skew: 6,
    tick: state.tick,
    color: "#c084fc",
    maxColor: "#ef4444",
    tag: "ULT",
  });

  drawRoundPips(ctx, 424, 65, state.p1Wins, 2, -1);
  drawRoundPips(ctx, ARENA_WIDTH - 424, 65, state.p2Wins, 2, 1);

  drawCenterShield(
    ctx,
    ARENA_WIDTH / 2,
    10,
    104,
    78,
    66,
    state.roundTime <= 15 ? "#ef4444" : "#facc15",
  );
  drawHudText(ctx, "VS", ARENA_WIDTH / 2, 23, 12, "#f97316", "center", true);
  drawHudText(
    ctx,
    String(state.roundTime).padStart(2, "0"),
    ARENA_WIDTH / 2,
    50,
    36,
    state.roundTime <= 15 ? "#ef4444" : "#facc15",
    "center",
    false,
  );

  if (p1.comboCount >= 2) {
    drawComboBadge(ctx, p1.comboCount, 20, 122, "left");
  }
  if (p2.comboCount >= 2) {
    drawComboBadge(ctx, p2.comboCount, ARENA_WIDTH - 20, 122, "right");
  }

  drawFighterStatusPills(ctx, p1, state, "left");
  drawFighterStatusPills(ctx, p2, state, "right");
}

function drawFighterStatusPills(
  ctx: CanvasRenderingContext2D,
  fighter: Readonly<Fighter>,
  state: Readonly<GameState>,
  align: "left" | "right",
): void {
  const pills: { label: string; color: string; bg: string }[] = [];

  if (fighter.furyTimer > 0) {
    const secs = Math.ceil(fighter.furyTimer / TICKS_PER_SECOND);
    pills.push({ label: `FÚRIA +35% (${secs}s)`, color: "#fef08a", bg: "#991b1b" });
  }
  if (fighter.frozenTimer > 0) {
    pills.push({ label: "CONGELADO", color: "#e0f2fe", bg: "#0369a1" });
  }
  if (fighter.isPlayer && (state.screenCrack?.invertedTimer ?? 0) > 0) {
    const secs = Math.ceil((state.screenCrack?.invertedTimer ?? 0) / TICKS_PER_SECOND);
    pills.push({ label: `INVERTIDO (${secs}s)`, color: "#f5d0fe", bg: "#6b21a8" });
  }
  if (hasPassiveShield(fighter)) {
    if (fighter.passiveCooldown <= 0) {
      pills.push({ label: "ESCUDO PRONTO", color: "#090b10", bg: "#38bdf8" });
    } else {
      const secs = Math.ceil(fighter.passiveCooldown / TICKS_PER_SECOND);
      pills.push({ label: `ESCUDO ${secs}s`, color: "#94a3b8", bg: "#1e293b" });
    }
  }

  if (pills.length === 0) return;

  ctx.save();
  ctx.font = `800 9.5px ${HUD_FONT}`;
  ctx.textBaseline = "middle";
  let cursorX = align === "left" ? 88 : ARENA_WIDTH - 88;
  const y = 84;
  for (const pill of pills) {
    const w = Math.ceil(ctx.measureText(pill.label).width) + 12;
    const x = align === "left" ? cursorX : cursorX - w;
    ctx.fillStyle = pill.bg;
    ctx.fillRect(x, y, w, 15);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, 15);
    ctx.fillStyle = pill.color;
    ctx.textAlign = "center";
    ctx.fillText(pill.label, x + w / 2, y + 8);
    cursorX = align === "left" ? x + w + 5 : x - 5;
  }
  ctx.restore();
}

interface SpeechSpeakerInfo {
  readonly sheetKey: SheetKey | "cockatoo";
  readonly name: string;
  readonly accent: string;
  readonly frameIdx: number;
  readonly alignRight: boolean;
}

function resolveSpeechSpeaker(
  state: Readonly<GameState>,
  bubble: Readonly<SpeechBubble>,
): SpeechSpeakerInfo {
  if (bubble.target === "p1") {
    return {
      sheetKey: "pedro",
      name: "PEDRO IVO",
      accent: "#facc15",
      frameIdx: state.p1.state === "taunt" ? 15 : 11,
      alignRight: false,
    };
  }
  if (bubble.target === "cameo") {
    return {
      sheetKey: "grande_lider",
      name: "GRANDE LÍDER",
      accent: "#ef4444",
      frameIdx: 11,
      alignRight: true,
    };
  }
  if (bubble.target === "cockatoo") {
    return {
      sheetKey: "cockatoo",
      name: "CACATUA",
      accent: "#facc15",
      frameIdx: 0,
      alignRight: true,
    };
  }
  if (bubble.target === "f50") {
    return {
      sheetKey: "f50",
      name: "CAÇA F-50",
      accent: "#38bdf8",
      frameIdx: 11,
      alignRight: true,
    };
  }
  const opp = state.p2.opp;
  return {
    sheetKey: opp?.id ?? "tijolo",
    name: state.p2.name,
    accent: opp?.color ?? "#ef4444",
    frameIdx: state.p2.state === "taunt" ? 15 : 11,
    alignRight: true,
  };
}

export function drawSpeechBubbles(
  ctx: CanvasRenderingContext2D,
  state: Readonly<GameState>,
  assets: RenderAssets,
): void {
  const portraitSize = 54;
  const panelH = 48;
  const baseY = ARENA_HEIGHT - portraitSize - 10;
  const marginX = 12;
  const gap = 8;

  for (const b of state.speechBubbles) {
    const speaker = resolveSpeechSpeaker(state, b);
    const isUpperGuest = b.target !== "p1" && b.target !== "p2";
    const rowY = isUpperGuest ? baseY - portraitSize - 8 : baseY;
    const elapsed = b.maxLife - b.life;
    const slideIn = Math.min(1, elapsed / 8);
    const easedSlide = 1 - (1 - slideIn) * (1 - slideIn);
    const alpha = Math.min(1, b.life / 12) * Math.min(1, elapsed / 4 + 0.2);
    const slideOffset = (1 - easedSlide) * 26 * (speaker.alignRight ? 1 : -1);

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(slideOffset, 0);

    ctx.font = `italic 900 12.5px ${HUD_FONT}`;
    const rawTextW = ctx.measureText(b.text).width;
    const panelW = Math.max(168, Math.min(372, rawTextW + 28));
    const panelY = rowY + (portraitSize - panelH) / 2;

    const portraitX = speaker.alignRight ? ARENA_WIDTH - marginX - portraitSize : marginX;
    const panelX = speaker.alignRight ? portraitX - gap - panelW : portraitX + portraitSize + gap;

    traceChamferRect(ctx, portraitX, rowY, portraitSize, portraitSize, 8);
    ctx.fillStyle = "rgba(9, 11, 16, 0.92)";
    ctx.fill();

    if (speaker.sheetKey === "cockatoo") {
      if (isImageReady(assets.fxAtlas)) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        traceChamferRect(ctx, portraitX + 2, rowY + 2, portraitSize - 4, portraitSize - 4, 6);
        ctx.clip();
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(portraitX + 2, rowY + 2, portraitSize - 4, portraitSize - 4);
        ctx.translate(portraitX + portraitSize - 2, rowY + 2);
        ctx.scale(-1, 1);
        ctx.drawImage(assets.fxAtlas, 20, 20, 216, 216, 0, 0, portraitSize - 4, portraitSize - 4);
        ctx.restore();
      }
    } else {
      const spriteImg = assets.sprites[speaker.sheetKey];
      const meta = assets.spriteMeta[speaker.sheetKey];
      if (isImageReady(spriteImg)) {
        const col = speaker.frameIdx % meta.cols;
        const row = Math.floor(speaker.frameIdx / meta.cols);
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        traceChamferRect(ctx, portraitX + 2, rowY + 2, portraitSize - 4, portraitSize - 4, 6);
        ctx.clip();
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(portraitX + 2, rowY + 2, portraitSize - 4, portraitSize - 4);
        if (speaker.alignRight) {
          ctx.translate(portraitX + portraitSize - 2, rowY + 2);
          ctx.scale(-1, 1);
        } else {
          ctx.translate(portraitX + 2, rowY + 2);
        }
        ctx.drawImage(
          spriteImg,
          col * meta.cell + 34,
          row * meta.cell + 12,
          188,
          156,
          0,
          0,
          portraitSize - 4,
          portraitSize - 4,
        );
        ctx.restore();
      }
    }

    traceChamferRect(ctx, portraitX, rowY, portraitSize, portraitSize, 8);
    ctx.strokeStyle = speaker.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    traceSlantedRect(ctx, panelX, panelY, panelW, panelH, speaker.alignRight ? -7 : 7);
    ctx.fillStyle = "rgba(9, 11, 16, 0.88)";
    ctx.fill();
    ctx.strokeStyle = speaker.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = speaker.accent;
    ctx.beginPath();
    if (speaker.alignRight) {
      ctx.moveTo(panelX + panelW - 1, panelY + 18);
      ctx.lineTo(panelX + panelW + 7, panelY + 24);
      ctx.lineTo(panelX + panelW - 1, panelY + 30);
    } else {
      ctx.moveTo(panelX + 1, panelY + 18);
      ctx.lineTo(panelX - 7, panelY + 24);
      ctx.lineTo(panelX + 1, panelY + 30);
    }
    ctx.closePath();
    ctx.fill();

    const textPadX = 14;
    const textX = speaker.alignRight ? panelX + panelW - textPadX : panelX + textPadX;
    const maxTextW = panelW - textPadX * 2;
    ctx.textAlign = speaker.alignRight ? "right" : "left";
    ctx.textBaseline = "middle";

    ctx.font = `900 10px ${HUD_FONT}`;
    ctx.fillStyle = speaker.accent;
    ctx.fillText(speaker.name, textX, panelY + 14, maxTextW);

    ctx.font = `italic 900 12.5px ${HUD_FONT}`;
    ctx.fillStyle = speaker.alignRight ? "#f8fafc" : "#fef9c3";
    ctx.fillText(`"${b.text}"`, textX, panelY + 33, maxTextW);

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
    drawHudText(ctx, ft.text, ft.x, ft.y, ft.size, ft.color, "center", true);
    ctx.restore();
  }
}

export function drawSuperCutin(
  ctx: CanvasRenderingContext2D,
  sc: Readonly<SuperCutin>,
  tick: number,
  assets: RenderAssets,
  playerCanClash = false,
): void {
  const prog = 1 - sc.timer / sc.maxTimer;
  const isPlayer = sc.fighterSide === "p1";
  ctx.save();
  ctx.fillStyle = "rgba(6, 9, 18, 0.92)";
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
  ctx.fillStyle = "rgba(34, 211, 238, 0.22)";
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e0f2fe";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.stroke();

  const img = assets.sprites[sc.sheetKey];
  const meta = assets.spriteMeta[sc.sheetKey];
  if (isImageReady(img)) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    const slide = Math.min(1, prog * 3.5);
    const px = isPlayer ? -120 + slide * 420 : ARENA_WIDTH + 120 - slide * 420;
    ctx.translate(px, cy + 165);
    if (!isPlayer) ctx.scale(-1, 1);
    const fIdx = 12;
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

  ctx.fillStyle = "rgba(9, 11, 16, 0.9)";
  ctx.fillRect(0, ARENA_HEIGHT - 118, ARENA_WIDTH, 96);
  ctx.fillStyle = sc.color;
  ctx.fillRect(0, ARENA_HEIGHT - 122, ARENA_WIDTH, 5);
  ctx.fillRect(0, ARENA_HEIGHT - 22, ARENA_WIDTH, 5);

  drawHudText(ctx, sc.title, ARENA_WIDTH / 2, ARENA_HEIGHT - 76, 42, "#facc15", "center", true);
  drawHudText(ctx, sc.subtitle, ARENA_WIDTH / 2, ARENA_HEIGHT - 40, 17, "#f8fafc", "center", false);
  if (playerCanClash && !isPlayer) {
    const blink = tick % 12 < 6;
    drawHudText(
      ctx,
      "⚡ APERTE ULTIMATE [ESPAÇO] PARA HYPER CLASH (CANCELAR)!",
      ARENA_WIDTH / 2,
      36,
      16,
      blink ? "#22d3ee" : "#fde047",
      "center",
      true,
    );
  }
  ctx.restore();
}

export function drawAnnouncer(ctx: CanvasRenderingContext2D, text: string): void {
  const isKo = text === "K.O.!!" || text === "W.O.!!";
  ctx.save();
  traceSlantedRect(ctx, ARENA_WIDTH / 2 - 230, ARENA_HEIGHT / 2 - 44, 460, 86, 18);
  ctx.fillStyle = "rgba(9, 11, 16, 0.78)";
  ctx.fill();
  ctx.strokeStyle = isKo ? "#ef4444" : "#facc15";
  ctx.lineWidth = 3;
  ctx.stroke();

  drawHudText(
    ctx,
    text,
    ARENA_WIDTH / 2,
    ARENA_HEIGHT / 2 + 2,
    72,
    isKo ? "#ef4444" : "#facc15",
    "center",
    true,
  );
  ctx.restore();
}

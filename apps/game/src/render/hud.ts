import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  EX_METER_COST,
  MAX_METER,
  TICKS_PER_SECOND,
} from "../game/constants";
import { getFighterProfile } from "../game/roster";
import type {
  Fighter,
  FloatingText,
  GameState,
  RagingFrogEntity,
  SheetKey,
  SpeechBubble,
  SuperCutin,
} from "../game/types";
import {
  getSpriteCellSize,
  isImageReady,
  PORTRAIT_CELL,
  PORTRAIT_COLS,
  PORTRAIT_INDEX,
  type RenderAssets,
} from "./assets-types";
import { drawGoldenFrogFrame } from "./fx";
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
  const p1Profile = getFighterProfile(p1.fighterId);
  const p2Profile = getFighterProfile(p2.fighterId);
  const p2Accent = p2Profile.color;
  const p1Accent = p1Profile.color;

  ctx.save();
  traceChamferRect(ctx, 14, 12, 66, 66, 10);
  ctx.fillStyle = p1Accent;
  ctx.fill();
  ctx.save();
  traceChamferRect(ctx, 16, 14, 62, 62, 8);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  if (p1.fighterId === "pedro_evil" && isImageReady(assets.pedroEvilPortrait)) {
    ctx.drawImage(assets.pedroEvilPortrait, 16, 14, 62, 62);
  } else if (p1.fighterId === "deputado_reels" && isImageReady(assets.deputadoReelsPortrait)) {
    ctx.drawImage(assets.deputadoReelsPortrait, 16, 14, 62, 62);
  } else if (
    p1.fighterId !== "pedro_evil" &&
    p1.fighterId !== "deputado_reels" &&
    isImageReady(assets.portraits)
  ) {
    const pIdx = PORTRAIT_INDEX[p1.fighterId];
    const pCol = pIdx % PORTRAIT_COLS;
    const pRow = Math.floor(pIdx / PORTRAIT_COLS);
    ctx.drawImage(
      assets.portraits,
      pCol * PORTRAIT_CELL,
      pRow * PORTRAIT_CELL,
      PORTRAIT_CELL,
      PORTRAIT_CELL,
      16,
      14,
      62,
      62,
    );
  } else if (isImageReady(assets.pedroPortrait)) {
    ctx.drawImage(assets.pedroPortrait, 16, 14, 62, 62);
  }
  ctx.restore();
  traceChamferRect(ctx, 14, 12, 66, 66, 10);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 3;
  ctx.stroke();

  traceSlantedRect(ctx, 14, 64, 30, 15, 4);
  ctx.fillStyle = p1Accent;
  ctx.fill();
  drawBadgeText(ctx, "P1", 31, 72, 11, "#090b10");

  traceChamferRect(ctx, ARENA_WIDTH - 80, 12, 66, 66, 10);
  ctx.fillStyle = p2Accent;
  ctx.fill();
  if (p2.fighterId === "pedro_evil" && isImageReady(assets.pedroEvilPortrait)) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    traceChamferRect(ctx, ARENA_WIDTH - 78, 14, 62, 62, 8);
    ctx.clip();
    ctx.translate(ARENA_WIDTH - 16, 14);
    ctx.scale(-1, 1);
    ctx.drawImage(assets.pedroEvilPortrait, 0, 0, 62, 62);
    ctx.restore();
  } else if (p2.fighterId === "deputado_reels" && isImageReady(assets.deputadoReelsPortrait)) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    traceChamferRect(ctx, ARENA_WIDTH - 78, 14, 62, 62, 8);
    ctx.clip();
    ctx.translate(ARENA_WIDTH - 16, 14);
    ctx.scale(-1, 1);
    ctx.drawImage(assets.deputadoReelsPortrait, 0, 0, 62, 62);
    ctx.restore();
  } else if (
    p2.fighterId !== "deputado_reels" &&
    p2.fighterId !== "pedro_evil" &&
    isImageReady(assets.portraits)
  ) {
    const pIdx = PORTRAIT_INDEX[p2.fighterId];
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
    const oppImg = assets.sprites[p2.fighterId];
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

  drawNameplate(ctx, p1.name, 88, 21, "left", p1Accent, 14);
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
    x: 114,
    y: 63,
    w: 202,
    h: 11,
    ratio: p1.meter / MAX_METER,
    fillFrom: "left",
    skew: -6,
    tick: state.tick,
    color: "#22d3ee",
    maxColor: "#ef4444",
    tag: "ULT",
  });

  ctx.save();
  ctx.fillStyle = "rgba(250, 204, 21, 0.72)";
  ctx.fillRect(114 + 101, 62, 1.5, 13);
  ctx.restore();

  if (p1.meter >= MAX_METER) {
    const isGold = state.tick % 16 < 8;
    const kx = 322;
    const ky = 60;
    const kw = 54;
    const kh = 16;
    ctx.save();
    ctx.fillStyle = "#090b10";
    ctx.beginPath();
    ctx.roundRect(kx, ky + 1.5, kw, kh, 3.5);
    ctx.fill();
    ctx.fillStyle = isGold ? "#facc15" : "#0f172a";
    ctx.strokeStyle = isGold ? "#fef08a" : "#facc15";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(kx, ky, kw, kh - 1.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.font = "900 9.5px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isGold ? "#090b10" : "#fef08a";
    ctx.fillText("ESPAÇO", kx + kw / 2, ky + (kh - 1.5) / 2 + 0.5);
    ctx.restore();
  } else if (p1.meter >= EX_METER_COST) {
    const kx = 322;
    const ky = 60;
    const kw = 46;
    const kh = 15;
    ctx.save();
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(kx, ky, kw, kh, 3);
    ctx.fill();
    ctx.stroke();
    ctx.font = "900 9.5px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fde047";
    ctx.fillText("EX · O", kx + kw / 2, ky + kh / 2 + 0.5);
    ctx.restore();
  }

  if (state.goldenFrog) {
    const frog = state.goldenFrog;
    drawArcadeMeterBar(ctx, {
      x: 114,
      y: 80,
      w: 156,
      h: 9,
      ratio: frog.meter / MAX_METER,
      fillFrom: "left",
      skew: -5,
      tick: state.tick,
      color: "#eab308",
      maxColor: "#fef08a",
      tag: "SAPO",
    });

    if (frog.meter >= MAX_METER) {
      const pulse = state.tick % 14 < 7;
      ctx.save();
      traceSlantedRect(ctx, 276, 77, 108, 15, 4);
      ctx.fillStyle = pulse ? "#facc15" : "#422006";
      ctx.fill();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.font = `900 9.5px ${HUD_FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = pulse ? "#090b10" : "#fef08a";
      ctx.fillText("明晰 SHUN GOKU!", 330, 84.5);
      ctx.restore();
    }
  }

  drawArcadeMeterBar(ctx, {
    x: ARENA_WIDTH - 114 - 202,
    y: 63,
    w: 202,
    h: 11,
    ratio: p2.meter / MAX_METER,
    fillFrom: "right",
    skew: 6,
    tick: state.tick,
    color: "#c084fc",
    maxColor: "#ef4444",
    tag: "ULT",
  });

  if (p2.meter >= MAX_METER) {
    const isAlert = state.tick % 16 < 8;
    const bx = ARENA_WIDTH - 322 - 48;
    const by = 60;
    const bw = 48;
    const bh = 15;
    ctx.save();
    traceSlantedRect(ctx, bx, by, bw, bh, -4);
    ctx.fillStyle = isAlert ? "#dc2626" : "#0f172a";
    ctx.fill();
    ctx.strokeStyle = isAlert ? "#fef08a" : "#ef4444";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = `900 9.5px ${HUD_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isAlert ? "#fef08a" : "#fca5a5";
    ctx.fillText("ULT!!", bx + bw / 2 - 2, by + bh / 2 + 0.5);
    ctx.restore();
  }

  const isTraining = state.gameMode === "training";
  if (!isTraining) {
    drawRoundPips(ctx, 424, 65, state.p1Wins, 2, -1);
    drawRoundPips(ctx, ARENA_WIDTH - 424, 65, state.p2Wins, 2, 1);
  }

  drawCenterShield(
    ctx,
    ARENA_WIDTH / 2,
    10,
    104,
    78,
    66,
    !isTraining && state.roundTime <= 15 ? "#ef4444" : "#facc15",
  );
  const roundLabel = isTraining
    ? "TESTES"
    : state.roundNum >= 3
      ? "FINAL"
      : `ROUND ${state.roundNum}`;
  drawHudText(ctx, roundLabel, ARENA_WIDTH / 2, 23, 11, "#f97316", "center", true);
  drawHudText(
    ctx,
    isTraining ? "∞" : String(state.roundTime).padStart(2, "0"),
    ARENA_WIDTH / 2,
    50,
    36,
    !isTraining && state.roundTime <= 15 ? "#ef4444" : "#facc15",
    "center",
    false,
  );

  if (p1.comboCount >= 2) {
    drawComboBadge(ctx, p1.comboCount, 20, 128, "left");
  }
  if (p2.comboCount >= 2) {
    drawComboBadge(ctx, p2.comboCount, ARENA_WIDTH - 20, 128, "right");
  }

  drawFighterStatusPills(ctx, p1, state, "left");
  drawFighterStatusPills(ctx, p2, state, "right");
}

export function drawFighterChargeBars(
  ctx: CanvasRenderingContext2D,
  state: Readonly<GameState>,
  cameraX = 0,
): void {
  const fighters: readonly Fighter[] = [state.p1, state.p2];
  for (const fighter of fighters) {
    if (
      fighter.state !== "taunt" ||
      fighter.stateDur <= 0 ||
      (fighter.tauntMeterPending <= 0 && fighter.tauntFuryPending <= 0)
    ) {
      continue;
    }
    const prog = Math.max(0, Math.min(1, fighter.stateTimer / fighter.stateDur));
    const isFury = fighter.tauntFuryPending > 0;
    const accent = isFury ? "#ef4444" : "#facc15";
    const label = isFury
      ? `FÚRIA +${fighter.tauntMeterPending} ULT`
      : `CARREGANDO +${fighter.tauntMeterPending} ULT`;

    const cx = Math.max(76, Math.min(ARENA_WIDTH - 76, Math.round(fighter.x - cameraX)));
    const panelW = 122;
    const panelH = 26;
    const px = cx - panelW / 2;
    const py = Math.max(106, Math.round(fighter.y - 244));

    ctx.save();
    traceChamferRect(ctx, px, py, panelW, panelH, 5);
    ctx.fillStyle = "rgba(9, 11, 16, 0.92)";
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx - 5, py + panelH);
    ctx.lineTo(cx + 5, py + panelH);
    ctx.lineTo(cx, py + panelH + 6);
    ctx.closePath();
    ctx.fill();

    ctx.font = `900 9.5px ${HUD_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isFury ? "#fca5a5" : "#fef08a";
    ctx.fillText(label, cx, py + 8.5, panelW - 10);

    const barX = px + 8;
    const barY = py + 15.5;
    const barW = panelW - 16;
    const barH = 6;
    traceSlantedRect(ctx, barX, barY, barW, barH, 3);
    ctx.fillStyle = "#1e293b";
    ctx.fill();

    if (prog > 0) {
      ctx.save();
      traceSlantedRect(ctx, barX, barY, barW, barH, 3);
      ctx.clip();
      ctx.fillStyle = accent;
      ctx.fillRect(barX, barY, Math.round(barW * prog), barH);
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      ctx.fillRect(barX, barY, Math.round(barW * prog), 2);
      ctx.restore();
    }

    traceSlantedRect(ctx, barX, barY, barW, barH, 3);
    ctx.strokeStyle = "rgba(248, 250, 252, 0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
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
  if (fighter.shockCharged) {
    pills.push({ label: "CHOQUE CARREGADO", color: "#111", bg: "#facc15" });
  }
  if (
    state.screenCrack?.targetSide === fighter.side &&
    (state.screenCrack.invertedTimer ?? 0) > 0
  ) {
    const secs = Math.ceil(state.screenCrack.invertedTimer / TICKS_PER_SECOND);
    pills.push({ label: `INVERTIDO (${secs}s)`, color: "#f5d0fe", bg: "#6b21a8" });
  }

  if (pills.length === 0) return;

  ctx.save();
  ctx.font = `900 9.5px ${HUD_FONT}`;
  ctx.textBaseline = "middle";
  let cursorX = align === "left" ? 88 : ARENA_WIDTH - 88;
  const y = 84;
  const h = 17;
  const skew = align === "left" ? 4 : -4;
  for (const pill of pills) {
    const w = Math.ceil(ctx.measureText(pill.label).width) + 14;
    const x = align === "left" ? cursorX : cursorX - w;
    traceSlantedRect(ctx, x, y, w, h, skew);
    ctx.fillStyle = pill.bg;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = pill.color;
    ctx.textAlign = "center";
    ctx.fillText(pill.label, x + w / 2 + skew * 0.5, y + h / 2 + 0.5);
    cursorX = align === "left" ? x + w + 6 : x - 6;
  }
  ctx.restore();
}

interface SpeechSpeakerInfo {
  readonly sheetKey: SheetKey | "cockatoo";
  readonly name: string;
  readonly accent: string;
  readonly alignRight: boolean;
}

function resolveSpeechSpeaker(
  state: Readonly<GameState>,
  bubble: Readonly<SpeechBubble>,
): SpeechSpeakerInfo {
  if (bubble.target === "p1") {
    return {
      sheetKey: state.p1.fighterId,
      name: state.p1.name,
      accent: getFighterProfile(state.p1.fighterId).color,
      alignRight: false,
    };
  }
  if (bubble.target === "cameo") {
    return {
      sheetKey: "grande_lider",
      name: "GRANDE LÍDER",
      accent: "#ef4444",
      alignRight: true,
    };
  }
  if (bubble.target === "cockatoo") {
    return {
      sheetKey: "cockatoo",
      name: "CACATUA",
      accent: "#facc15",
      alignRight: true,
    };
  }
  if (bubble.target === "f50") {
    return {
      sheetKey: "f50",
      name: "CAÇA F-50",
      accent: "#38bdf8",
      alignRight: true,
    };
  }
  return {
    sheetKey: state.p2.fighterId,
    name: state.p2.name,
    accent: getFighterProfile(state.p2.fighterId).color,
    alignRight: true,
  };
}

function wrapSpeechText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxLineWidth: number,
): readonly string[] {
  if (ctx.measureText(text).width <= maxLineWidth) return [text];
  const words = text.split(" ");
  if (words.length <= 1) return [text];
  let line1 = "";
  let splitIdx = words.length;
  for (let i = 0; i < words.length; i++) {
    const candidate = line1 ? `${line1} ${words[i]}` : (words[i] ?? "");
    if (ctx.measureText(candidate).width > maxLineWidth && line1) {
      splitIdx = i;
      break;
    }
    line1 = candidate;
  }
  const line2 = words.slice(splitIdx).join(" ");
  return line2 ? [line1, line2] : [line1];
}

export function drawSpeechBubbles(
  ctx: CanvasRenderingContext2D,
  state: Readonly<GameState>,
  assets: RenderAssets,
): void {
  const portraitSize = 56;
  const baseY = ARENA_HEIGHT - portraitSize - 32;
  const marginX = 12;
  const gap = 8;

  for (const b of state.speechBubbles) {
    const speaker = resolveSpeechSpeaker(state, b);
    const isUpperGuest = b.target !== "p1" && b.target !== "p2";
    const rowY = isUpperGuest ? baseY - portraitSize - 14 : baseY;
    const elapsed = b.maxLife - b.life;
    const slideIn = Math.min(1, elapsed / 8);
    const easedSlide = 1 - (1 - slideIn) * (1 - slideIn);
    const alpha = Math.min(1, b.life / 12) * Math.min(1, elapsed / 4 + 0.2);
    const slideOffset = (1 - easedSlide) * 26 * (speaker.alignRight ? 1 : -1);

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(slideOffset, 0);

    ctx.font = `italic 900 12.5px ${HUD_FONT}`;
    const quoted = `"${b.text}"`;
    const maxLineW = 354;
    const lines = wrapSpeechText(ctx, quoted, maxLineW);
    const longestLineW = Math.max(...lines.map((line) => ctx.measureText(line).width));
    const panelW = Math.max(168, Math.min(388, longestLineW + 30));
    const panelH = lines.length > 1 ? 58 : 48;
    const panelY = rowY + (portraitSize - panelH) / 2;

    const portraitX = speaker.alignRight ? ARENA_WIDTH - marginX - portraitSize : marginX;
    const panelX = speaker.alignRight ? portraitX - gap - panelW : portraitX + portraitSize + gap;

    traceChamferRect(ctx, portraitX, rowY, portraitSize, portraitSize, 8);
    ctx.fillStyle = "rgba(9, 11, 16, 0.92)";
    ctx.fill();

    if (speaker.sheetKey === "cockatoo") {
      if (isImageReady(assets.cacatuaAtlas)) {
        const img = assets.cacatuaAtlas;
        const cellW = img.naturalWidth / 4;
        const sy = img.naturalHeight * 0.188;
        const sh = img.naturalHeight * 0.25;
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        traceChamferRect(ctx, portraitX + 2, rowY + 2, portraitSize - 4, portraitSize - 4, 6);
        ctx.clip();
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(portraitX + 2, rowY + 2, portraitSize - 4, portraitSize - 4);
        ctx.translate(portraitX + portraitSize - 2, rowY + 2);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, sy, cellW, sh, 0, 0, portraitSize - 4, portraitSize - 4);
        ctx.restore();
      }
    } else if (speaker.sheetKey === "pedro_evil") {
      if (isImageReady(assets.pedroEvilPortrait)) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        traceChamferRect(ctx, portraitX + 2, rowY + 2, portraitSize - 4, portraitSize - 4, 6);
        ctx.clip();
        ctx.drawImage(
          assets.pedroEvilPortrait,
          portraitX + 2,
          rowY + 2,
          portraitSize - 4,
          portraitSize - 4,
        );
        ctx.restore();
      }
    } else if (speaker.sheetKey === "deputado_reels") {
      if (isImageReady(assets.deputadoReelsPortrait)) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        traceChamferRect(ctx, portraitX + 2, rowY + 2, portraitSize - 4, portraitSize - 4, 6);
        ctx.clip();
        if (speaker.alignRight) {
          ctx.translate(portraitX + portraitSize - 2, rowY + 2);
          ctx.scale(-1, 1);
        } else {
          ctx.translate(portraitX + 2, rowY + 2);
        }
        ctx.drawImage(assets.deputadoReelsPortrait, 0, 0, portraitSize - 4, portraitSize - 4);
        ctx.restore();
      }
    } else if (isImageReady(assets.portraits)) {
      const pIdx = PORTRAIT_INDEX[speaker.sheetKey];
      const pCol = pIdx % PORTRAIT_COLS;
      const pRow = Math.floor(pIdx / PORTRAIT_COLS);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      traceChamferRect(ctx, portraitX + 2, rowY + 2, portraitSize - 4, portraitSize - 4, 6);
      ctx.clip();
      if (speaker.alignRight) {
        ctx.translate(portraitX + portraitSize - 2, rowY + 2);
        ctx.scale(-1, 1);
      } else {
        ctx.translate(portraitX + 2, rowY + 2);
      }
      ctx.drawImage(
        assets.portraits,
        pCol * PORTRAIT_CELL,
        pRow * PORTRAIT_CELL,
        PORTRAIT_CELL,
        PORTRAIT_CELL,
        0,
        0,
        portraitSize - 4,
        portraitSize - 4,
      );
      ctx.restore();
    }

    traceChamferRect(ctx, portraitX, rowY, portraitSize, portraitSize, 8);
    ctx.strokeStyle = speaker.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const skew = speaker.alignRight ? -7 : 7;
    traceSlantedRect(ctx, panelX, panelY, panelW, panelH, skew);
    ctx.fillStyle = "rgba(9, 11, 16, 0.9)";
    ctx.fill();
    ctx.strokeStyle = speaker.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    const midY = panelY + panelH / 2;
    ctx.fillStyle = speaker.accent;
    ctx.beginPath();
    if (speaker.alignRight) {
      const rightEdgeX = panelX + panelW + skew * 0.5;
      ctx.moveTo(rightEdgeX - 2, midY - 6);
      ctx.lineTo(rightEdgeX + 8, midY);
      ctx.lineTo(rightEdgeX - 2, midY + 6);
    } else {
      const leftEdgeX = panelX + skew * 0.5;
      ctx.moveTo(leftEdgeX + 2, midY - 6);
      ctx.lineTo(leftEdgeX - 8, midY);
      ctx.lineTo(leftEdgeX + 2, midY + 6);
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
    ctx.fillText(speaker.name, textX, panelY + 13, maxTextW);

    ctx.font = `italic 900 12.5px ${HUD_FONT}`;
    ctx.fillStyle = speaker.alignRight ? "#f8fafc" : "#fef9c3";
    if (lines.length > 1) {
      ctx.fillText(lines[0] ?? "", textX, panelY + 29, maxTextW);
      ctx.fillText(lines[1] ?? "", textX, panelY + 45, maxTextW);
    } else {
      ctx.fillText(lines[0] ?? quoted, textX, panelY + 32, maxTextW);
    }

    if (speaker.sheetKey === "deputado_reels" && isImageReady(assets.deputadoReelsFx)) {
      const halfW = assets.deputadoReelsFx.naturalWidth / 2;
      const halfH = assets.deputadoReelsFx.naturalHeight / 2;
      const splats = state.podiumRant
        ? [
            { rx: 0.22, ry: 0.56, size: 54, rot: -0.18 },
            { rx: 0.52, ry: 0.52, size: 62, rot: 0.14 },
            { rx: 0.78, ry: 0.58, size: 52, rot: -0.1 },
          ]
        : [
            { rx: 0.28, ry: 0.58, size: 46, rot: -0.15 },
            { rx: 0.68, ry: 0.55, size: 50, rot: 0.16 },
          ];
      for (const sp of splats) {
        ctx.save();
        ctx.translate(panelX + panelW * sp.rx, panelY + panelH * sp.ry);
        ctx.rotate(sp.rot);
        ctx.drawImage(
          assets.deputadoReelsFx,
          halfW,
          0,
          halfW,
          halfH,
          -sp.size / 2,
          -sp.size / 2,
          sp.size,
          sp.size,
        );
        ctx.restore();
      }
    }

    ctx.restore();
  }
}

export function drawFloatingTexts(
  ctx: CanvasRenderingContext2D,
  texts: readonly FloatingText[],
  cameraX = 0,
): void {
  for (const ft of texts) {
    const clampedX = Math.max(108, Math.min(ARENA_WIDTH - 108, ft.x - cameraX));
    const clampedY = Math.max(106, Math.min(ARENA_HEIGHT - 72, ft.y));
    ctx.save();
    ctx.globalAlpha = Math.min(1, ft.life / 18);
    drawHudText(ctx, ft.text, clampedX, clampedY, ft.size, ft.color, "center", true, 240);
    ctx.restore();
  }
}

export function drawSuperCutin(
  ctx: CanvasRenderingContext2D,
  sc: Readonly<SuperCutin>,
  tick: number,
  assets: RenderAssets,
  playerCanClash = false,
  viewportPadX = 0,
): void {
  const prog = 1 - sc.timer / sc.maxTimer;
  const isPlayer = sc.fighterSide === "p1";
  const spanW = ARENA_WIDTH + viewportPadX * 2;
  ctx.save();
  ctx.fillStyle = "rgba(6, 9, 18, 0.92)";
  ctx.fillRect(-viewportPadX, 0, spanW, ARENA_HEIGHT);

  const colors = [...SPEED_LINE_COLORS, sc.color];
  for (let i = 0; i < 36; i++) {
    const ly = (i * 17 + tick * 7) % ARENA_HEIGHT;
    const lw = 180 + ((i * 97) % 480);
    const lx = ((i * 193 + tick * 42) % (spanW + lw)) - lw - viewportPadX;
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

  const img = assets.ensureSprite(sc.sheetKey);
  const meta = assets.spriteMeta[sc.sheetKey];
  if (isImageReady(img)) {
    const cell = getSpriteCellSize(img, meta.cols, meta.rows);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    const slide = Math.min(1, prog * 3.5);
    const px = isPlayer ? -120 + slide * 420 : ARENA_WIDTH + 120 - slide * 420;
    ctx.translate(px, cy + 165);
    if (!isPlayer) ctx.scale(-1, 1);
    const fIdx = 12;
    const col = fIdx % meta.cols;
    const row = Math.floor(fIdx / meta.cols);
    ctx.drawImage(img, col * cell.w, row * cell.h, cell.w, cell.h, -210, -390, 420, 420);
    ctx.restore();
  }

  ctx.fillStyle = "rgba(9, 11, 16, 0.9)";
  ctx.fillRect(0, ARENA_HEIGHT - 118, ARENA_WIDTH, 96);
  ctx.fillStyle = sc.color;
  ctx.fillRect(0, ARENA_HEIGHT - 122, ARENA_WIDTH, 5);
  ctx.fillRect(0, ARENA_HEIGHT - 22, ARENA_WIDTH, 5);

  drawHudText(
    ctx,
    sc.title,
    ARENA_WIDTH / 2,
    ARENA_HEIGHT - 76,
    42,
    "#facc15",
    "center",
    true,
    ARENA_WIDTH - 56,
  );
  drawHudText(
    ctx,
    sc.subtitle,
    ARENA_WIDTH / 2,
    ARENA_HEIGHT - 40,
    17,
    "#f8fafc",
    "center",
    false,
    ARENA_WIDTH - 56,
  );
  if (playerCanClash && !isPlayer) {
    const blink = tick % 12 < 6;
    const pillW = 548;
    const pillH = 34;
    const pillX = ARENA_WIDTH / 2 - pillW / 2;
    const pillY = 18;
    traceChamferRect(ctx, pillX, pillY, pillW, pillH, 8);
    ctx.fillStyle = "rgba(9, 11, 16, 0.92)";
    ctx.fill();
    ctx.strokeStyle = blink ? "#22d3ee" : "#facc15";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    drawHudText(
      ctx,
      "⚡ APERTE ULTIMATE [ESPAÇO] PARA HYPER CLASH (CANCELAR)!",
      ARENA_WIDTH / 2,
      pillY + pillH / 2 + 0.5,
      15,
      blink ? "#22d3ee" : "#fde047",
      "center",
      true,
      pillW - 24,
    );
  }
  ctx.restore();
}

export function drawRagingFrogOverlay(
  ctx: CanvasRenderingContext2D,
  rf: Readonly<RagingFrogEntity>,
  tick: number,
  assets: RenderAssets,
  viewportPadX = 0,
): void {
  ctx.save();
  ctx.fillStyle = "#030308";
  ctx.fillRect(-viewportPadX, 0, ARENA_WIDTH + viewportPadX * 2, ARENA_HEIGHT);

  if (rf.phase === "blackout") {
    for (const fl of rf.hitFlashes) {
      if (fl.age > 24) continue;
      const alpha = Math.max(0, 1 - fl.age / 24);
      const radius = 24 + fl.age * 5;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = fl.age < 5 ? "#ffffff" : "#facc15";
      ctx.lineWidth = Math.max(2, 10 - fl.age * 0.35);
      ctx.beginPath();
      ctx.moveTo(fl.x - radius, fl.y - radius * 0.45);
      ctx.lineTo(fl.x + radius, fl.y + radius * 0.45);
      ctx.moveTo(fl.x + radius * 0.65, fl.y - radius * 0.7);
      ctx.lineTo(fl.x - radius * 0.65, fl.y + radius * 0.7);
      ctx.stroke();

      ctx.font = "900 84px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#7f1d1d";
      ctx.strokeText(fl.kanji, fl.x, fl.y);
      ctx.fillStyle = fl.age < 6 ? "#ffffff" : "#facc15";
      ctx.fillText(fl.kanji, fl.x, fl.y);
      ctx.restore();
    }

    const blink = tick % 10 < 5;
    drawHudText(
      ctx,
      "明 晰 • 神 蛙 天 翔",
      ARENA_WIDTH / 2,
      ARENA_HEIGHT - 48,
      26,
      blink ? "#facc15" : "#ef4444",
      "center",
      true,
    );
    ctx.restore();
    return;
  }

  const prog = 1 - rf.timer / rf.maxTimer;
  const cx = ARENA_WIDTH / 2;
  const cy = ARENA_HEIGHT / 2 + 12;

  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8 + tick * 0.012;
    ctx.fillStyle = i % 2 === 0 ? "rgba(250, 204, 21, 0.14)" : "rgba(220, 38, 38, 0.11)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 620, angle, angle + 0.16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 175px serif";
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#7f1d1d";
  ctx.strokeText("明晰", cx, cy - 36);
  ctx.fillStyle = "rgba(220, 38, 38, 0.82)";
  ctx.fillText("明晰", cx, cy - 36);

  ctx.font = "900 96px serif";
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#422006";
  ctx.strokeText("神", 150, 150);
  ctx.fillStyle = "#facc15";
  ctx.fillText("神", 150, 150);
  ctx.strokeText("蛙", ARENA_WIDTH - 150, 150);
  ctx.fillText("蛙", ARENA_WIDTH - 150, 150);
  ctx.restore();

  const pedroImg = assets.ensureSprite("pedro_evil");
  const frogImg = assets.goldenFrogAtlas;
  if (isImageReady(pedroImg) && isImageReady(frogImg)) {
    const pedroMeta = assets.spriteMeta.pedro_evil;
    const pedroCell = getSpriteCellSize(pedroImg, pedroMeta.cols, pedroMeta.rows);
    const zoom = 1 + Math.min(0.08, prog * 0.12);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(cx, cy + 168);
    ctx.scale(zoom, zoom);

    ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
    ctx.beginPath();
    ctx.ellipse(0, -135, 165, 145, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(
      pedroImg,
      3 * pedroCell.w,
      3 * pedroCell.h,
      pedroCell.w,
      pedroCell.h,
      -118,
      -328,
      236,
      236,
    );
    drawGoldenFrogFrame(ctx, frogImg, 5, -142, -214, 284, 250);
    ctx.restore();
  }

  ctx.fillStyle = "rgba(9, 11, 16, 0.9)";
  ctx.fillRect(0, ARENA_HEIGHT - 84, ARENA_WIDTH, 84);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, ARENA_HEIGHT - 84, ARENA_WIDTH, 3);
  drawHudText(ctx, "明晰", ARENA_WIDTH / 2, ARENA_HEIGHT - 54, 34, "#facc15", "center", true);
  drawHudText(
    ctx,
    "TEM QUE TER CLAREZA!!",
    ARENA_WIDTH / 2,
    ARENA_HEIGHT - 22,
    18,
    "#fef9c3",
    "center",
    false,
  );

  if (prog < 0.14) {
    ctx.fillStyle = `rgba(255, 251, 220, ${(1 - prog / 0.14) * 0.85})`;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  }
  ctx.restore();
}

function wrapAnnouncerLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawAnnouncer(
  ctx: CanvasRenderingContext2D,
  text: string,
  subtitle = "",
  waitingForPlayer = false,
  tick = 0,
): void {
  const isKo = text === "K.O.!!" || text === "W.O.!!";
  const hasSubtitle = subtitle.length > 0;
  const centerY = hasSubtitle || waitingForPlayer ? ARENA_HEIGHT / 2 - 44 : ARENA_HEIGHT / 2;

  ctx.save();
  traceSlantedRect(ctx, ARENA_WIDTH / 2 - 230, centerY - 44, 460, 86, 18);
  ctx.fillStyle = "rgba(9, 11, 16, 0.82)";
  ctx.fill();
  ctx.strokeStyle = isKo ? "#ef4444" : "#facc15";
  ctx.lineWidth = 3;
  ctx.stroke();

  drawHudText(
    ctx,
    text,
    ARENA_WIDTH / 2,
    centerY + 2,
    72,
    isKo ? "#ef4444" : "#facc15",
    "center",
    true,
  );

  if (hasSubtitle) {
    ctx.font = `italic 900 18px ${HUD_FONT}`;
    const maxLineW = 680;
    const lines = wrapAnnouncerLines(ctx, `"${subtitle}"`, maxLineW);
    const lineH = 24;
    const boxW = Math.min(740, Math.max(460, ...lines.map((l) => ctx.measureText(l).width + 56)));
    const boxH = lines.length * lineH + 24;
    const boxX = ARENA_WIDTH / 2 - boxW / 2;
    const boxY = centerY + 56;

    traceChamferRect(ctx, boxX, boxY, boxW, boxH, 10);
    ctx.fillStyle = "rgba(9, 11, 16, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(250, 204, 21, 0.72)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fef9c3";
    lines.forEach((line, idx) => {
      ctx.fillText(line, ARENA_WIDTH / 2, boxY + 18 + idx * lineH + lineH * 0.25);
    });

    if (waitingForPlayer) {
      const pulseAlpha = 0.55 + 0.45 * Math.sin(tick * 0.14);
      ctx.globalAlpha = pulseAlpha;
      drawHudText(
        ctx,
        "MOVA OU ATAQUE PARA COMEÇAR",
        ARENA_WIDTH / 2,
        boxY + boxH + 22,
        15,
        "#38bdf8",
        "center",
        true,
      );
    }
  } else if (waitingForPlayer) {
    const pulseAlpha = 0.55 + 0.45 * Math.sin(tick * 0.14);
    ctx.globalAlpha = pulseAlpha;
    drawHudText(
      ctx,
      "MOVA OU ATAQUE PARA COMEÇAR",
      ARENA_WIDTH / 2,
      centerY + 68,
      15,
      "#38bdf8",
      "center",
      true,
    );
  }
  ctx.restore();
}

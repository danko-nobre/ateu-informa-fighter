import { ARENA_HEIGHT, ARENA_WIDTH, GROUND_Y } from "../game/constants";
import type {
  CockatooEntity,
  ConspiracyWebEntity,
  JetEntity,
  Particle,
  Projectile,
  ScreenCrack,
  ShockwaveEntity,
  StampedeEntity,
  TankEntity,
  VortexEntity,
} from "../game/types";
import { isImageReady, type RenderAssets } from "./assets-types";
import { drawEnergyOrb, drawGoldenCoin, drawParticleList } from "./fx";

const FX_CELL = 256;

export function drawJets(
  ctx: CanvasRenderingContext2D,
  jets: readonly JetEntity[],
  assets: RenderAssets,
): void {
  if (!isImageReady(assets.fxAtlas)) return;
  for (const jet of jets) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(Math.round(jet.x), Math.round(jet.y));
    ctx.scale(Math.sign(jet.vx) || 1, 1);
    ctx.drawImage(assets.fxAtlas, 2 * FX_CELL, 0, FX_CELL, FX_CELL, -86, -86, 172, 172);
    ctx.restore();
  }
}

export function drawProjectiles(
  ctx: CanvasRenderingContext2D,
  projectiles: readonly Projectile[],
  tick: number,
  assets: RenderAssets,
): void {
  const ready = isImageReady(assets.fxAtlas);
  for (const pr of projectiles) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(Math.round(pr.x), Math.round(pr.y));
    const dir = Math.sign(pr.vx) || 1;

    if (ready) {
      if (pr.kind === "missile") {
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(assets.fxAtlas, 3 * FX_CELL, 0, FX_CELL, FX_CELL, -42, -42, 84, 84);
      } else if (pr.kind === "hmissile") {
        ctx.scale(dir, 1);
        ctx.drawImage(assets.fxAtlas, 3 * FX_CELL, 0, FX_CELL, FX_CELL, -44, -44, 88, 88);
      } else if (pr.kind === "book") {
        ctx.rotate(tick * 0.22 * dir);
        ctx.drawImage(assets.fxAtlas, 3 * FX_CELL, FX_CELL, FX_CELL, FX_CELL, -38, -38, 76, 76);
      } else if (pr.kind === "pipe_smoke") {
        const pulse = 1 + Math.sin(tick * 0.35) * 0.08;
        ctx.save();
        ctx.scale(dir * pulse, pulse);
        ctx.fillStyle = "rgba(120, 113, 108, 0.52)";
        ctx.beginPath();
        ctx.arc(-28, 4, 22, 0, Math.PI * 2);
        ctx.arc(0, -4, 28, 0, Math.PI * 2);
        ctx.arc(26, 2, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(214, 211, 209, 0.65)";
        ctx.beginPath();
        ctx.arc(-14, -2, 16, 0, Math.PI * 2);
        ctx.arc(14, -3, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (pr.text) {
          ctx.font = "900 13px monospace";
          ctx.textAlign = "center";
          ctx.lineJoin = "round";
          ctx.lineWidth = 5;
          ctx.strokeStyle = "#1c1917";
          ctx.strokeText(pr.text, 0, 5);
          ctx.fillStyle = "#f5f5f4";
          ctx.fillText(pr.text, 0, 5);
        }
      } else if (pr.kind === "fake_mustang") {
        ctx.save();
        ctx.scale(dir, 1);

        ctx.fillStyle = "rgba(156, 163, 175, 0.45)";
        const puff = (tick % 12) * 1.4;
        ctx.beginPath();
        ctx.arc(46 - puff * 0.5, -18 - puff * 0.6, 8 + puff * 0.25, 0, Math.PI * 2);
        ctx.arc(38 - puff * 0.3, -24 - puff * 0.8, 6 + puff * 0.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#64748b";
        ctx.strokeStyle = "#09090b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-54, 10);
        ctx.lineTo(-54, -8);
        ctx.lineTo(-30, -10);
        ctx.lineTo(-14, -24);
        ctx.lineTo(18, -24);
        ctx.lineTo(30, -10);
        ctx.lineTo(52, -7);
        ctx.lineTo(48, 2);
        ctx.lineTo(54, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#0f172a";
        ctx.fillRect(-52, -6, 98, 4);
        ctx.fillRect(-12, -21, 28, 10);

        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(-10, -19, 12, 7);
        ctx.fillRect(5, -19, 10, 7);

        ctx.fillStyle = "#facc15";
        ctx.fillRect(46, -4, 7, 5);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(-54, -4, 5, 5);

        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(42, -9);
        ctx.lineTo(48, -1);
        ctx.lineTo(43, 6);
        ctx.stroke();

        for (const wx of [-32, 28]) {
          ctx.fillStyle = "#111827";
          ctx.beginPath();
          ctx.arc(wx, 12, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#000";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = "#cbd5e1";
          ctx.beginPath();
          ctx.arc(wx, 12, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        if (pr.text) {
          ctx.font = "900 13px monospace";
          ctx.textAlign = "center";
          ctx.lineJoin = "round";
          ctx.lineWidth = 5;
          ctx.strokeStyle = "#09090b";
          ctx.strokeText(pr.text, 0, -32);
          ctx.fillStyle = "#facc15";
          ctx.fillText(pr.text, 0, -32);
        }
      } else if (pr.kind === "guitar_note") {
        const pulse = 1 + Math.sin(tick * 0.45) * 0.12;
        ctx.save();
        ctx.scale(pulse, pulse);
        ctx.fillStyle = "rgba(250, 204, 21, 0.25)";
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 20, tick * 0.2, tick * 0.2 + Math.PI * 1.4);
        ctx.stroke();
        ctx.font = "900 28px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#090b10";
        ctx.strokeText(pr.text, 0, 1);
        ctx.fillStyle = "#facc15";
        ctx.fillText(pr.text, 0, 1);
        ctx.restore();
      } else if (pr.kind === "shopee_box") {
        ctx.save();
        ctx.rotate(Math.sin(tick * 0.25) * 0.14);
        ctx.fillStyle = "#c27838";
        ctx.strokeStyle = "#29180a";
        ctx.lineWidth = 3;
        ctx.fillRect(-26, -24, 52, 48);
        ctx.strokeRect(-26, -24, 52, 48);
        ctx.fillStyle = "#f97316";
        ctx.fillRect(-26, -6, 52, 11);
        ctx.fillRect(-6, -24, 12, 48);
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(-20, -19, 16, 10);
        ctx.fillStyle = "#fff";
        ctx.font = "900 13px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("S", 0, 0);
        ctx.restore();
        if (pr.text) {
          ctx.font = "900 11px monospace";
          ctx.textAlign = "center";
          ctx.lineWidth = 4;
          ctx.strokeStyle = "#090b10";
          ctx.strokeText(pr.text, 0, -32);
          ctx.fillStyle = "#fb923c";
          ctx.fillText(pr.text, 0, -32);
        }
      } else if (pr.kind === "mustang_part") {
        ctx.save();
        ctx.rotate(tick * 0.35 * dir);
        ctx.fillStyle = "#64748b";
        ctx.strokeStyle = "#090b10";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-20, -8);
        ctx.lineTo(16, -12);
        ctx.lineTo(22, 6);
        ctx.lineTo(-14, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, -9);
        ctx.lineTo(4, 2);
        ctx.lineTo(-2, 9);
        ctx.stroke();
        ctx.restore();
      } else if (pr.kind === "mega_wave") {
        ctx.save();
        ctx.scale(dir, 1);
        for (const ring of [0, 1, 2]) {
          const rad = 16 + ring * 13 + Math.sin(tick * 0.4 + ring) * 3;
          ctx.strokeStyle = ring === 0 ? "#fde047" : ring === 1 ? "#fb7185" : "#e11d48";
          ctx.lineWidth = 4 - ring * 0.8;
          ctx.beginPath();
          ctx.arc(-10, 0, rad, -Math.PI * 0.42, Math.PI * 0.42);
          ctx.stroke();
        }
        ctx.restore();
        if (pr.text) {
          ctx.font = "900 12px monospace";
          ctx.textAlign = "center";
          ctx.lineWidth = 4;
          ctx.strokeStyle = "#090b10";
          ctx.strokeText(pr.text, 0, -28);
          ctx.fillStyle = "#fde047";
          ctx.fillText(pr.text, 0, -28);
        }
      } else if (pr.kind === "cancel_tweet") {
        ctx.save();
        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = "#e11d48";
        ctx.lineWidth = 2.5;
        ctx.fillRect(-52, -20, 104, 40);
        ctx.strokeRect(-52, -20, 104, 40);
        ctx.fillStyle = "#e11d48";
        ctx.fillRect(-52, -20, 104, 7);
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.arc(44, -14, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "900 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText("X", 44, -11);
        ctx.font = "900 11px monospace";
        ctx.fillStyle = "#f8fafc";
        ctx.fillText(pr.text, 0, 8);
        ctx.restore();
      } else if (pr.kind === "rgb_keyboard") {
        ctx.save();
        ctx.rotate(tick * 0.28 * dir);
        ctx.fillStyle = "#18181b";
        ctx.strokeStyle = "#09090b";
        ctx.lineWidth = 2.5;
        ctx.fillRect(-36, -13, 72, 26);
        ctx.strokeRect(-36, -13, 72, 26);
        const rgbColors = [
          "#ef4444",
          "#facc15",
          "#22c55e",
          "#22d3ee",
          "#a855f7",
          "#ec4899",
        ] as const;
        for (let k = 0; k < 6; k++) {
          const colorIdx = (k + Math.floor(tick / 3)) % rgbColors.length;
          ctx.fillStyle = rgbColors[colorIdx] ?? "#22d3ee";
          ctx.fillRect(-30 + k * 10.5, -8, 8, 6);
          ctx.fillRect(-30 + k * 10.5, 1, 8, 6);
        }
        ctx.restore();
        if (pr.text) {
          ctx.font = "900 11px monospace";
          ctx.textAlign = "center";
          ctx.lineWidth = 4;
          ctx.strokeStyle = "#090b10";
          ctx.strokeText(pr.text, 0, -22);
          ctx.fillStyle = "#e879f9";
          ctx.fillText(pr.text, 0, -22);
        }
      } else if (pr.kind === "ratio_spam") {
        ctx.save();
        ctx.fillStyle = "#581c87";
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2.5;
        ctx.fillRect(-36, -13, 72, 26);
        ctx.strokeRect(-36, -13, 72, 26);
        ctx.fillStyle = "#fef08a";
        ctx.font = "900 12px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pr.text, 0, 1);
        ctx.restore();
      } else if (pr.kind === "golden_coin") {
        ctx.restore();
        drawGoldenCoin(ctx, pr.x, pr.y, tick, 22);
        continue;
      } else {
        const fxCol: 0 | 1 | 2 =
          pr.kind === "rant" || pr.kind === "ice"
            ? 0
            : pr.kind === "ban" || pr.kind === "sectario"
              ? 1
              : 2;
        const orbSize = pr.kind === "ban" || pr.kind === "sectario" ? 116 : 92;
        const fontSize = pr.kind === "ban" || pr.kind === "sectario" ? 16 : 13;
        ctx.restore();
        drawEnergyOrb(
          ctx,
          assets,
          pr.x,
          pr.y,
          dir,
          tick,
          fxCol,
          orbSize,
          pr.text,
          pr.kind === "rant" ? "#fef08a" : "#ffffff",
          fontSize,
        );
        continue;
      }
    }
    ctx.restore();
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: readonly Particle[]): void {
  drawParticleList(
    ctx,
    particles.map((pt) => ({
      x: pt.x,
      y: pt.y,
      size: pt.size,
      color: pt.color,
      alpha: pt.life / pt.maxLife,
    })),
  );
}

export function drawVortex(
  ctx: CanvasRenderingContext2D,
  vortex: Readonly<VortexEntity>,
  tick: number,
): void {
  ctx.save();
  ctx.translate(vortex.x, vortex.y);
  const rad = 45 + Math.sin(tick * 0.4) * 14;
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, rad + 36, tick * 0.15, tick * 0.15 + Math.PI * 1.5);
  ctx.stroke();
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, rad, -tick * 0.2, -tick * 0.2 + Math.PI * 1.4);
  ctx.stroke();
  ctx.fillStyle = "rgba(220,38,38,0.24)";
  ctx.beginPath();
  ctx.arc(0, 0, rad + 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#facc15";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("★", 0, 12);
  ctx.restore();
}

export function drawShockwaves(
  ctx: CanvasRenderingContext2D,
  shockwaves: readonly ShockwaveEntity[],
): void {
  for (const sw of shockwaves) {
    const outerColor = sw.color ?? "#ef4444";
    const innerColor = sw.color ? "#f5d0fe" : "#fef08a";
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - sw.r / sw.maxR);
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(sw.x, sw.y - 6, sw.r, sw.r * 0.28, 0, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = innerColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(sw.x, sw.y - 6, sw.r * 0.85, sw.r * 0.22, 0, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }
}

const CONSPIRACY_PINS = [
  { x: 140, y: 122, label: "FORO DE SP" },
  { x: 350, y: 92, label: "GEORGE SOROS" },
  { x: 580, y: 118, label: "FETO NA PEPSI" },
  { x: 805, y: 96, label: "TERRA PLANA?" },
  { x: 475, y: 186, label: "GRAMSCISMO" },
] as const;

export function drawConspiracyWeb(
  ctx: CanvasRenderingContext2D,
  web: Readonly<ConspiracyWebEntity>,
  tick: number,
): void {
  const fade = Math.min(1, web.timer / 24);
  ctx.save();
  ctx.globalAlpha = fade * 0.88;

  ctx.fillStyle = "rgba(18, 10, 16, 0.32)";
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  ctx.strokeStyle = "rgba(239, 68, 68, 0.72)";
  ctx.lineWidth = 2;
  for (let i = 0; i < CONSPIRACY_PINS.length; i++) {
    const a = CONSPIRACY_PINS[i];
    const b = CONSPIRACY_PINS[(i + 1) % CONSPIRACY_PINS.length];
    const c = CONSPIRACY_PINS[(i + 2) % CONSPIRACY_PINS.length];
    if (!a || !b || !c) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
  }

  for (const pin of CONSPIRACY_PINS) {
    ctx.fillStyle = "#fef3c7";
    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 2;
    ctx.fillRect(pin.x - 52, pin.y - 12, 104, 22);
    ctx.strokeRect(pin.x - 52, pin.y - 12, 104, 22);
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(pin.x, pin.y - 12, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1c1917";
    ctx.font = "900 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText(pin.label, pin.x, pin.y + 3);
  }

  for (const td of web.tendrils) {
    if (td.delay > 0) continue;
    if (td.telegraph > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(tick * 0.7);
      ctx.fillStyle = `rgba(239, 68, 68, ${0.25 + pulse * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(td.x, GROUND_Y, 44, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.font = "900 12px monospace";
      ctx.textAlign = "center";
      ctx.fillText("⚠ CONSPIRAÇÃO!", td.x, GROUND_Y - 18);
    } else if (td.active > 0) {
      const ratio = Math.min(1, td.active / 12);
      const height = 195 * ratio;
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(td.x, GROUND_Y);
      ctx.quadraticCurveTo(td.x - 24, GROUND_Y - height * 0.45, td.x + 12, GROUND_Y - height);
      ctx.stroke();
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(td.x, GROUND_Y);
      ctx.quadraticCurveTo(td.x + 22, GROUND_Y - height * 0.5, td.x - 8, GROUND_Y - height * 0.92);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawTanks(ctx: CanvasRenderingContext2D, tanks: readonly TankEntity[]): void {
  for (const tk of tanks) {
    ctx.save();
    ctx.translate(Math.round(tk.x), Math.round(tk.y));
    ctx.scale(Math.sign(tk.vx) || 1, 1);
    ctx.fillStyle = "#1c1917";
    ctx.fillRect(-48, -22, 96, 22);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 3;
    ctx.strokeRect(-48, -22, 96, 22);
    ctx.fillStyle = "#57534e";
    for (let wx = -36; wx <= 36; wx += 18) {
      ctx.fillRect(wx - 5, -16, 10, 10);
    }
    ctx.fillStyle = "#3f4f26";
    ctx.fillRect(-42, -42, 84, 22);
    ctx.strokeRect(-42, -42, 84, 22);
    ctx.fillStyle = "#4d5d2b";
    ctx.fillRect(-24, -64, 46, 24);
    ctx.strokeRect(-24, -64, 46, 24);
    ctx.fillStyle = "#364420";
    ctx.fillRect(20, -58, 42, 10);
    ctx.strokeRect(20, -58, 42, 10);
    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★", -2, -46);
    ctx.restore();
  }
}

export function drawCockatoos(
  ctx: CanvasRenderingContext2D,
  cockatoos: readonly CockatooEntity[],
  tick: number,
  assets: RenderAssets,
): void {
  if (!isImageReady(assets.fxAtlas)) return;
  for (const ck of cockatoos) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(Math.round(ck.x), Math.round(ck.y));
    ctx.scale(Math.sign(ck.vx) || 1, 1);
    const wingFrame = Math.floor(tick / 6) % 2;
    ctx.drawImage(assets.fxAtlas, wingFrame * FX_CELL, 0, FX_CELL, FX_CELL, -108, -108, 216, 216);
    ctx.restore();

    if (ck.shout) {
      ctx.save();
      ctx.font = "900 15px monospace";
      const tw = ctx.measureText(ck.shout).width + 24;
      const bx = Math.max(tw / 2 + 10, Math.min(ARENA_WIDTH - tw / 2 - 10, ck.x));
      const by = Math.max(106, ck.y - 112);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(bx - tw / 2, by - 22, tw, 30);
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 3;
      ctx.strokeRect(bx - tw / 2, by - 22, tw, 30);
      ctx.fillStyle = "#b91c1c";
      ctx.textAlign = "center";
      ctx.fillText(ck.shout, bx, by - 2);
      ctx.restore();
    }
  }
}

export function drawStampede(
  ctx: CanvasRenderingContext2D,
  stampede: readonly StampedeEntity[],
  tick: number,
  assets: RenderAssets,
): void {
  for (const st of stampede) {
    const img = assets.sprites[st.sheetKey];
    const meta = assets.spriteMeta[st.sheetKey];
    if (!isImageReady(img)) continue;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(
      Math.round(st.x),
      Math.round(st.y - Math.abs(Math.sin(tick * 0.4 + st.x * 0.05)) * 18),
    );
    ctx.scale(Math.sign(st.vx) || 1, 1);
    const frame = Math.floor(tick / 5) % 2;
    ctx.drawImage(img, frame * meta.cell, 0, meta.cell, meta.cell, -54, -104, 108, 108);
    ctx.restore();
  }
}

export function drawScreenCrack(ctx: CanvasRenderingContext2D, crack: Readonly<ScreenCrack>): void {
  ctx.save();
  ctx.fillStyle = "rgba(220,38,38,0.16)";
  ctx.fillRect(0, 0, ARENA_WIDTH / 2, ARENA_HEIGHT);
  ctx.fillStyle = "rgba(37,99,235,0.14)";
  ctx.fillRect(ARENA_WIDTH / 2, 0, ARENA_WIDTH / 2, ARENA_HEIGHT);

  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(ARENA_WIDTH / 2, 0);
  ctx.lineTo(ARENA_WIDTH / 2 - 22, 110);
  ctx.lineTo(ARENA_WIDTH / 2 + 28, 220);
  ctx.lineTo(ARENA_WIDTH / 2 - 26, 350);
  ctx.lineTo(ARENA_WIDTH / 2 + 18, 450);
  ctx.lineTo(ARENA_WIDTH / 2 - 8, ARENA_HEIGHT);
  ctx.stroke();
  ctx.strokeStyle = "#fef08a";
  ctx.lineWidth = 3;
  ctx.stroke();

  if (!crack.resolved && crack.qteTimer > 0) {
    ctx.fillStyle = "rgba(0,0,0,0.88)";
    ctx.fillRect(ARENA_WIDTH / 2 - 275, ARENA_HEIGHT / 2 - 58, 550, 108);
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 3;
    ctx.strokeRect(ARENA_WIDTH / 2 - 275, ARENA_HEIGHT / 2 - 58, 550, 108);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ef4444";
    ctx.font = "900 22px monospace";
    ctx.fillText("PARTIDO RACHANDO!!", ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 26);
    ctx.fillStyle = "#facc15";
    ctx.font = "900 17px monospace";
    ctx.fillText(
      `APERTE [J] OU [ESPAÇO] RÁPIDO! (${crack.qteHits}/${crack.qteNeeded})`,
      ARENA_WIDTH / 2,
      ARENA_HEIGHT / 2 + 4,
    );
    ctx.fillStyle = "#fca5a5";
    ctx.font = "bold 13px monospace";
    ctx.fillText(
      "CONTROLES INVERTIDOS • XINGAR E ULTIMATE BLOQUEADOS!",
      ARENA_WIDTH / 2,
      ARENA_HEIGHT / 2 + 32,
    );
  } else if (crack.invertedTimer > 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#000";
    ctx.font = "900 15px monospace";
    ctx.fillText("CONTROLES INVERTIDOS • XINGAR E ULTIMATE BLOQUEADOS!", ARENA_WIDTH / 2 + 1, 117);
    ctx.fillStyle = "#ef4444";
    ctx.fillText("CONTROLES INVERTIDOS • XINGAR E ULTIMATE BLOQUEADOS!", ARENA_WIDTH / 2, 116);
  }
  ctx.restore();
}

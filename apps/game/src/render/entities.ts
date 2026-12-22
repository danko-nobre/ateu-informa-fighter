import { ARENA_HEIGHT, ARENA_WIDTH } from "../game/constants";
import type {
  CockatooEntity,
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
      } else if (pr.kind === "golden_coin") {
        const spinW = Math.max(8, 22 * Math.abs(Math.cos(tick * 0.28)));
        ctx.fillStyle = "#facc15";
        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, spinW, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (spinW > 12) {
          ctx.font = "900 20px monospace";
          ctx.textAlign = "center";
          ctx.fillStyle = "#92400e";
          ctx.fillText("$", 0, 7);
        }
      } else {
        const fxCol =
          pr.kind === "rant" || pr.kind === "ice"
            ? 0
            : pr.kind === "ban" || pr.kind === "sectario"
              ? 1
              : 2;
        const orbSize = pr.kind === "ban" || pr.kind === "sectario" ? 116 : 92;
        ctx.save();
        ctx.scale(dir, 1);
        const pulse = 1 + Math.sin(tick * 0.5) * 0.05;
        ctx.scale(pulse, pulse);
        ctx.drawImage(
          assets.fxAtlas,
          fxCol * FX_CELL,
          FX_CELL,
          FX_CELL,
          FX_CELL,
          -orbSize / 2,
          -orbSize / 2,
          orbSize,
          orbSize,
        );
        ctx.restore();

        if (pr.text) {
          ctx.font =
            pr.kind === "ban" || pr.kind === "sectario"
              ? "900 16px monospace"
              : "900 13px monospace";
          ctx.textAlign = "center";
          ctx.lineJoin = "round";
          ctx.lineWidth = 5;
          ctx.strokeStyle = "#09090b";
          ctx.strokeText(pr.text, 0, 5);
          ctx.fillStyle = pr.kind === "rant" ? "#fef08a" : "#ffffff";
          ctx.fillText(pr.text, 0, 5);
        }
      }
    }
    ctx.restore();
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: readonly Particle[]): void {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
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
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - sw.r / sw.maxR);
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(sw.x, sw.y - 6, sw.r, sw.r * 0.28, 0, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(sw.x, sw.y - 6, sw.r * 0.85, sw.r * 0.22, 0, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }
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

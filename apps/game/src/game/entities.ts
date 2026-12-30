import { applyDamage } from "./combat";
import {
  ARENA_WIDTH,
  FREEZE_DURATION_TICKS,
  GROUND_Y,
  MAX_METER,
  QTE_INVERTED_TICKS,
  STAGE_WIDTH,
} from "./constants";
import { emitChat, emitSfx } from "./events";
import { boxesOverlap, getFighterHurtbox } from "./frame-data";
import { executePendingSpecial } from "./specials";
import {
  addFloatingText,
  addSpeech,
  getFighterBySide,
  getOpponentFighter,
  scheduleTelegraphedProjectile,
  spawnHitBurst,
  spawnParticles,
} from "./state";
import type { DirectionalInput, GameState, ProjectileKind, Rng } from "./types";

const HEAVY_PROJECTILE_KINDS: readonly ProjectileKind[] = [
  "ban",
  "golden_frog",
  "missile",
  "sectario",
  "ice",
  "fake_mustang",
  "shopee_box",
];

export function updateScheduledTasks(state: GameState, rng: Rng): void {
  for (let i = state.scheduled.length - 1; i >= 0; i--) {
    const task = state.scheduled[i];
    if (!task) continue;
    task.ticksLeft--;
    if (task.ticksLeft > 0) continue;

    state.scheduled.splice(i, 1);
    if (task.onlyDuringFight && state.phase !== "fight") continue;

    const { action } = task;
    switch (action.kind) {
      case "pedro_intro_reply":
        if (state.phase === "fight" || state.phase === "intro") {
          const evilLine =
            state.p2.opp?.id === "chimarrao"
              ? "CUIDADO COM O CONJUNTO DE GAÚCHOS DOMINANDO O PLANETA!!"
              : "SUA MÃE TÁ SABENDO DISSO? TEM QUE TER CLAREZA!!";
          addSpeech(
            state,
            "p1",
            state.p1.playerId === "pedro_evil" ? evilLine : "LÁ VEM ESSE MOLEQUE DE NOVO!",
            "#111",
            "#facc15",
          );
        }
        break;
      case "stalin_vargas_shockwave": {
        const owner = getFighterBySide(state, action.owner);
        if (state.phase !== "fight" || owner.state !== "kick") break;
        emitSfx(state, "crack");
        state.shake = 18;
        state.shockwaves.push({
          owner: action.owner,
          x: owner.x + owner.facing * 48,
          y: GROUND_Y,
          r: 24,
          maxR: 220,
          hasHit: false,
        });
        spawnParticles(state, rng, owner.x + owner.facing * 48, GROUND_Y - 8, "#f97316", 20, 8);
        spawnParticles(state, rng, owner.x + owner.facing * 48, GROUND_Y - 8, "#78716c", 14, 7);
        break;
      }
      case "execute_special": {
        const owner = getFighterBySide(state, action.owner);
        if (state.phase !== "fight" || owner.state !== "special") break;
        executePendingSpecial(state, owner, rng);
        break;
      }
      case "spawn_telegraph":
        state.telegraphs.push(action.telegraph);
        break;
      case "spawn_projectile":
        state.projectiles.push(action.projectile);
        if (action.sfx) emitSfx(state, action.sfx);
        break;
      case "spawn_stampede":
        state.stampede.push(action.entry);
        break;
      case "spawn_tank":
        state.tanks.push(action.entry);
        break;
      case "spawn_jet":
        state.jets.push(action.entry);
        break;
      case "spawn_cockatoo":
        state.cockatoos.push(action.entry);
        break;
      case "emit_chat":
        emitChat(state, action.text, action.author);
        break;
    }
  }
}

export function updateEntities(
  state: GameState,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (state.tideTimer > 0) state.tideTimer--;

  if (state.burnoutGag) {
    const gag = state.burnoutGag;
    gag.timer--;
    if (!gag.stabbed && gag.timer <= 52) {
      gag.stabbed = true;
      const owner = getFighterBySide(state, gag.owner);
      emitSfx(state, "hitHeavy");
      state.shake = 8;
      spawnHitBurst(state, gag.x, gag.y - 54, "heavy", gag.facing);
      spawnParticles(state, rng, gag.x, gag.y - 54, "#ef4444", 16, 6);
      addFloatingText(state, gag.x, gag.y - 108, "PERDÃO!!", "#fca5a5", 15);
      owner.meter = Math.min(MAX_METER, owner.meter + 18);
      owner.hp = Math.min(owner.maxHp, owner.hp + 8);
      owner.furyTimer = Math.max(owner.furyTimer, 150);
      owner.shockCharged = true;
      spawnParticles(state, rng, owner.x, owner.y - 84, "#facc15", 18, 6.5);
      addFloatingText(state, owner.x, owner.y - 184, "+EGO CARREGADO!!", "#facc15", 18);
    }
    if (gag.timer <= 0) {
      state.burnoutGag = null;
    }
  }

  if (state.podiumRant) {
    const rant = state.podiumRant;
    rant.timer--;
    const owner = getFighterBySide(state, rant.owner);
    rant.x = owner.x;
    rant.facing = owner.facing;
    if (rant.timer % 12 === 0) {
      spawnParticles(state, rng, rant.x, rant.y - 120, "#f43f5e", 4, 4.5);
      spawnParticles(state, rng, rant.x, rant.y - 105, "#78350f", 5, 5);
    }
    if (rant.timer <= 0 || owner.state === "hurt" || owner.state === "ko") {
      state.podiumRant = null;
    }
  }

  for (let i = state.jets.length - 1; i >= 0; i--) {
    const jet = state.jets[i];
    if (!jet) continue;
    jet.x += jet.vx;
    spawnParticles(state, rng, jet.x - Math.sign(jet.vx) * 40, jet.y + 6, "#f97316", 1, 2);
    const target = getOpponentFighter(state, jet.owner);
    if (!jet.dropped && Math.abs(jet.x - target.x) < 60) {
      jet.dropped = true;
      scheduleTelegraphedProjectile(
        state,
        0,
        16,
        {
          owner: jet.owner,
          x: jet.x,
          y: jet.y + 24,
          vx: Math.sign(jet.vx) * 2.2,
          vy: 7.2,
          w: 26,
          h: 38,
          dmg: 13,
          text: "F-50",
          kind: "missile",
          life: 80,
        },
        "#f97316",
        "whiff",
      );
    }
    if (jet.x < -160 || jet.x > STAGE_WIDTH + 160) state.jets.splice(i, 1);
  }

  for (let i = state.cockatoos.length - 1; i >= 0; i--) {
    const ck = state.cockatoos[i];
    if (!ck) continue;
    ck.x += ck.vx;
    ck.y = GROUND_Y - 115 + Math.sin(state.tick * 0.25) * 28;
    if (state.tick % 3 === 0) spawnParticles(state, rng, ck.x, ck.y, "#fef08a", 2, 3.5);
    const owner = getFighterBySide(state, ck.owner);
    const target = getOpponentFighter(state, ck.owner);
    const cockatooBox = {
      left: ck.x - 62,
      right: ck.x + 62,
      top: ck.y - 44,
      bottom: ck.y + 44,
    };
    if (
      !ck.hasHit &&
      state.phase === "fight" &&
      target.invuln <= 0 &&
      boxesOverlap(cockatooBox, getFighterHurtbox(target))
    ) {
      ck.hasHit = true;
      const dmg = ck.dmg ?? 22;
      applyDamage(
        state,
        owner,
        target,
        dmg,
        11,
        -8,
        dmg >= 15,
        false,
        playerInput,
        rng,
        undefined,
        {
          fromSuper: Boolean(ck.isSuper),
        },
      );
      addFloatingText(state, target.x, target.y - 180, "BICADA DA CACATUA!", "#facc15", 20);
    }
    if (ck.x < -180 || ck.x > STAGE_WIDTH + 180) state.cockatoos.splice(i, 1);
  }

  for (let i = state.stampede.length - 1; i >= 0; i--) {
    const st = state.stampede[i];
    if (!st) continue;
    st.x += st.vx;
    const owner = getFighterBySide(state, st.owner);
    const target = getOpponentFighter(state, st.owner);
    const stampedeBox = {
      left: st.x - 38,
      right: st.x + 38,
      top: GROUND_Y - 72,
      bottom: GROUND_Y,
    };
    if (
      !st.hasHit &&
      state.phase === "fight" &&
      target.invuln <= 0 &&
      boxesOverlap(stampedeBox, getFighterHurtbox(target))
    ) {
      st.hasHit = true;
      applyDamage(state, owner, target, 7, 5.5, -4, false, true, playerInput, rng, undefined, {
        fromSuper: Boolean(st.isSuper),
      });
    }
    if (st.x < -120 || st.x > STAGE_WIDTH + 120) state.stampede.splice(i, 1);
  }

  if (state.vortex) {
    const v = state.vortex;
    v.timer--;
    const owner = getFighterBySide(state, v.owner);
    const target = getOpponentFighter(state, v.owner);
    if (state.phase === "fight" && target.state !== "ko") {
      const pullDir = Math.sign(v.x - target.x);
      target.x += pullDir * 3.8;
      v.hitTick++;
      if (v.hitTick % 20 === 0 && Math.abs(target.x - v.x) < 110) {
        applyDamage(state, owner, target, 6, 3, -2, false, false, playerInput, rng);
      }
    }
    if (v.timer === 1 && state.phase === "fight") {
      emitSfx(state, "crack");
      state.shake = 14;
      spawnParticles(state, rng, v.x, v.y, "#ef4444", 28, 8);
      spawnParticles(state, rng, v.x, v.y, "#facc15", 16, 6);
      if (Math.abs(target.x - v.x) < 150) {
        applyDamage(state, owner, target, 12, 9, -7, true, false, playerInput, rng);
      }
    }
    if (v.timer <= 0) state.vortex = null;
  }

  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const sw = state.shockwaves[i];
    if (!sw) continue;
    if (sw.telegraph === undefined) {
      sw.telegraph = sw.isSuper ? 30 : 24;
      sw.maxTelegraph = sw.telegraph;
    }
    if (sw.telegraph > 0) {
      sw.telegraph--;
      if (sw.telegraph === 0) {
        emitSfx(state, "crack");
        state.shake = Math.max(state.shake, sw.isSuper ? 12 : 8);
      }
      continue;
    }
    sw.r += 18;
    const owner = getFighterBySide(state, sw.owner);
    const target = getOpponentFighter(state, sw.owner);
    const hurtBox = getFighterHurtbox(target);
    if (
      !sw.hasHit &&
      state.phase === "fight" &&
      target.invuln <= 0 &&
      hurtBox.right > sw.x - sw.r &&
      hurtBox.left < sw.x + sw.r &&
      hurtBox.bottom >= GROUND_Y - 40
    ) {
      sw.hasHit = true;
      applyDamage(
        state,
        owner,
        target,
        sw.dmg ?? (owner.furyTimer > 0 ? 19 : 14),
        10,
        -8.5,
        true,
        !sw.color,
        playerInput,
        rng,
        undefined,
        { fromSuper: Boolean(sw.isSuper) },
      );
      if (sw.drainMeter && target.state === "hurt") {
        target.meter = Math.max(0, target.meter - sw.drainMeter);
        addFloatingText(
          state,
          target.x,
          target.y - 178,
          sw.drainLabel ?? "-PISTOLA!",
          sw.drainColor ?? "#c084fc",
          16,
        );
      }
    }
    if (sw.r >= sw.maxR) state.shockwaves.splice(i, 1);
  }

  for (let i = state.tanks.length - 1; i >= 0; i--) {
    const tk = state.tanks[i];
    if (!tk) continue;
    tk.x += tk.vx;
    if (state.tick % 4 === 0) {
      spawnParticles(state, rng, tk.x - Math.sign(tk.vx) * 44, GROUND_Y - 6, "#78716c", 2, 2.5);
    }
    const owner = getFighterBySide(state, tk.owner);
    const target = getOpponentFighter(state, tk.owner);
    const tankBox = {
      left: tk.x - 54,
      right: tk.x + 54,
      top: GROUND_Y - 68,
      bottom: GROUND_Y,
    };
    if (
      !tk.hasHit &&
      state.phase === "fight" &&
      target.invuln <= 0 &&
      boxesOverlap(tankBox, getFighterHurtbox(target))
    ) {
      tk.hasHit = true;
      applyDamage(state, owner, target, 12, 8, -6.5, true, true, playerInput, rng, undefined, {
        fromSuper: Boolean(tk.isSuper),
      });
    }
    if (tk.x < -140 || tk.x > STAGE_WIDTH + 140) state.tanks.splice(i, 1);
  }

  if (state.screenCrack) {
    const sc = state.screenCrack;
    sc.timer--;
    if (!sc.resolved && sc.qteTimer > 0) {
      sc.qteTimer--;
      if (sc.qteTimer === 0) {
        sc.resolved = true;
        sc.invertedTimer = QTE_INVERTED_TICKS;
        const owner = getFighterBySide(state, sc.owner);
        const target = getFighterBySide(state, sc.targetSide);
        applyDamage(state, owner, target, 14, 6, -5, true, false, playerInput, rng);
        if (!target.isPlayer) {
          target.frozenTimer = Math.max(target.frozenTimer, 110);
          addFloatingText(state, target.x, target.y - 196, "CPU RACHADA!!", "#ef4444", 22);
        } else {
          addFloatingText(
            state,
            state.cameraX + ARENA_WIDTH / 2,
            195,
            "PARTIDO RACHADO! CONTROLES INVERTIDOS!",
            "#ef4444",
            22,
          );
          emitChat(state, "💀 NÃO REAGIU AO RACHA E PERDEU O CONTROLE!!", {
            name: "viewer_das_3h",
            color: "#34d399",
          });
        }
      }
    }
    if (sc.invertedTimer > 0) sc.invertedTimer--;
    if (sc.timer <= 0 && sc.invertedTimer <= 0) {
      state.screenCrack = null;
    }
  }

  if (state.conspiracyWeb) {
    const cw = state.conspiracyWeb;
    cw.timer--;
    const owner = getFighterBySide(state, cw.owner);
    const target = getOpponentFighter(state, cw.owner);
    for (const td of cw.tendrils) {
      if (td.delay > 0) {
        td.delay--;
        if (td.delay === 0) {
          td.x = Math.max(85, Math.min(STAGE_WIDTH - 85, target.x + (rng() * 70 - 35)));
        }
        continue;
      }
      if (td.telegraph > 0) {
        td.telegraph--;
        if (td.telegraph === 0) {
          emitSfx(state, "crack");
          state.shake = Math.max(state.shake, 11);
          spawnParticles(state, rng, td.x, GROUND_Y - 12, "#dc2626", 18, 7.5);
        }
        continue;
      }
      if (td.active > 0) {
        td.active--;
        if (
          !td.hasHit &&
          state.phase === "fight" &&
          target.invuln <= 0 &&
          Math.abs(target.x - td.x) < 46 &&
          target.y > GROUND_Y - 165
        ) {
          td.hasHit = true;
          applyDamage(
            state,
            owner,
            target,
            11,
            5.5,
            -7.5,
            true,
            false,
            playerInput,
            rng,
            undefined,
            {
              fromSuper: true,
            },
          );
          if (target.state === "hurt") {
            target.meter = Math.max(0, target.meter - 10);
            addFloatingText(state, td.x, GROUND_Y - 190, td.label, "#ef4444", 17);
          }
        }
      }
    }
    if (cw.timer <= 0) {
      state.conspiracyWeb = null;
    }
  }

  if (state.historyRewrite) {
    state.historyRewrite.timer--;
    if (state.historyRewrite.timer <= 0) {
      state.historyRewrite = null;
    }
  }

  if (state.phase === "fight" && state.projectiles.length >= 2) {
    const clashRemove = new Set<number>();
    for (let a = 0; a < state.projectiles.length; a++) {
      if (clashRemove.has(a)) continue;
      const pa = state.projectiles[a];
      if (!pa || pa.dmg <= 0) continue;
      for (let b = a + 1; b < state.projectiles.length; b++) {
        if (clashRemove.has(b)) continue;
        const pb = state.projectiles[b];
        if (!pb || pb.dmg <= 0 || pa.owner === pb.owner) continue;
        if (
          Math.abs(pa.x - pb.x) < (pa.w + pb.w) * 0.42 &&
          Math.abs(pa.y - pb.y) < (pa.h + pb.h) * 0.55
        ) {
          const midX = (pa.x + pb.x) / 2;
          const midY = (pa.y + pb.y) / 2;
          if ((pa.isSuper || pa.destroyProjectiles) && !pb.isSuper && !pb.destroyProjectiles) {
            clashRemove.add(b);
          } else if (
            (pb.isSuper || pb.destroyProjectiles) &&
            !pa.isSuper &&
            !pa.destroyProjectiles
          ) {
            clashRemove.add(a);
          } else {
            clashRemove.add(a);
            clashRemove.add(b);
          }
          emitSfx(state, "block");
          spawnHitBurst(state, midX, midY, "block", 1);
          spawnParticles(state, rng, midX, midY, "#facc15", 14, 6);
          addFloatingText(state, midX, midY - 22, "CLASH!", "#fde047", 15);
          if (clashRemove.has(a)) break;
        }
      }
    }
    if (clashRemove.size > 0) {
      for (let i = state.projectiles.length - 1; i >= 0; i--) {
        if (clashRemove.has(i)) state.projectiles.splice(i, 1);
      }
    }
  }

  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    if (!pr) continue;
    const owner = getFighterBySide(state, pr.owner);
    const target = getOpponentFighter(state, pr.owner);

    if (pr.isHook) {
      if (!pr.hookReturning && Math.abs(pr.x - owner.x) > 490) {
        pr.hookReturning = true;
      }
      if (pr.hookReturning) {
        const dx = owner.x - pr.x;
        const dy = owner.y - 102 - pr.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 32) {
          state.projectiles.splice(i, 1);
          continue;
        }
        pr.vx = (dx / dist) * 18;
        pr.vy = (dy / dist) * 18;
      }
    }

    if (pr.boomerang && !pr.boomerangReturned && pr.life <= 28) {
      pr.boomerangReturned = true;
      pr.vx = -pr.vx;
    }

    pr.x += pr.vx;
    if (pr.drag) {
      pr.vx *= pr.drag;
      if (Math.abs(pr.vx) < 0.25) pr.vx = 0;
    }
    if (pr.waveAmp && pr.waveFreq) {
      pr.age = (pr.age ?? 0) + 1;
      pr.y = (pr.baseY ?? pr.y) + Math.sin(pr.age * pr.waveFreq) * pr.waveAmp;
    } else {
      pr.y += pr.vy;
    }
    if (pr.gravity) pr.vy += pr.gravity;
    if (pr.matePuddle && pr.y >= GROUND_Y - 14) {
      pr.y = GROUND_Y - 14;
      pr.vx = 0;
      pr.vy = 0;
      pr.gravity = 0;
      pr.trapArmed = true;
    }
    pr.life--;

    const projBox = {
      left: pr.x - pr.w * 0.5,
      right: pr.x + pr.w * 0.5,
      top: pr.y - pr.h * 0.5,
      bottom: pr.y + pr.h * 0.5,
    };
    if (
      state.phase === "fight" &&
      pr.dmg > 0 &&
      !pr.hookReturning &&
      target.invuln <= 0 &&
      boxesOverlap(projBox, getFighterHurtbox(target))
    ) {
      const isTrap = Boolean(pr.trapGround);
      applyDamage(
        state,
        owner,
        target,
        pr.dmg,
        pr.isHook ? 2.0 : 7.8,
        pr.kind === "ban" ? -5.2 : isTrap ? -12.5 : 0,
        HEAVY_PROJECTILE_KINDS.includes(pr.kind) || Boolean(pr.isHook) || isTrap,
        pr.kind === "fake_mustang" || isTrap,
        playerInput,
        rng,
        { x: pr.x, y: pr.y },
        {
          fromSuper: Boolean(pr.isSuper),
          fromProjectile: true,
          launches: isTrap,
        },
      );
      if (pr.isHook) {
        if (target.state === "hurt" || target.state === "juggle") {
          target.hookPullTargetX = Math.max(
            58,
            Math.min(STAGE_WIDTH - 58, owner.x + owner.facing * 94),
          );
          emitSfx(state, "thunder");
          spawnParticles(state, rng, target.x, target.y - 96, "#38bdf8", 18, 7);
          addFloatingText(state, target.x, target.y - 182, "PELEGÃO FISGADO!!", "#38bdf8", 19);
        } else if (target.state === "block" || target.state === "crouch_block") {
          owner.vx = -owner.facing * 7.8;
        }
      }
      if (isTrap && (target.state === "hurt" || target.state === "juggle")) {
        emitSfx(state, "crack");
        spawnParticles(state, rng, pr.x, GROUND_Y - 12, "#38bdf8", 18, 7);
        addFloatingText(state, target.x, target.y - 178, "MORDEU A ISCA!!", "#38bdf8", 18);
      }
      if (pr.kind === "ice" && target.state === "hurt") {
        target.frozenTimer = FREEZE_DURATION_TICKS;
        addFloatingText(state, target.x, target.y - 175, "BUROCRATIZADO NO DIP!", "#84cc16", 18);
      }
      if (pr.drainMeter && target.state === "hurt") {
        target.meter = Math.max(0, target.meter - pr.drainMeter);
        addFloatingText(
          state,
          target.x,
          target.y - 172,
          pr.drainLabel ?? "-PISTOLA!",
          pr.drainColor ?? "#c084fc",
          16,
        );
      }
      if (pr.shatterOnHit && target.state === "hurt") {
        const dir = Math.sign(pr.vx) || 1;
        emitSfx(state, "crack");
        spawnParticles(state, rng, pr.x, pr.y, "#f97316", 20, 7.5);
        spawnParticles(state, rng, pr.x, pr.y, "#94a3b8", 14, 6.5);
        addFloatingText(state, pr.x, pr.y - 54, "DESMONTOU!!", "#facc15", 19);
        const parts = ["CAPÔ DE FIBRA!", "RODA SHOPEE!"] as const;
        for (let p = 0; p < parts.length; p++) {
          state.projectiles.push({
            owner: pr.owner,
            x: pr.x,
            y: pr.y - 12,
            vx: (p === 0 ? -1 : 1) * dir * (3.8 + p * 1.4),
            vy: -7.6 - p * 1.5,
            gravity: 0.34,
            w: 40,
            h: 30,
            dmg: 6,
            text: parts[p] ?? "FIBRA!",
            kind: "mustang_part",
            isSuper: pr.isSuper,
            life: 65,
          });
        }
      }
      state.projectiles.splice(i, 1);
      continue;
    }

    if (pr.y >= GROUND_Y + 6) {
      if (pr.trapGround) {
        pr.y = GROUND_Y - 12;
        pr.vx = 0;
        pr.vy = 0;
        pr.gravity = 0;
        if (!pr.trapArmed) {
          pr.trapArmed = true;
          pr.life = Math.min(pr.life, 185);
          emitSfx(state, "block");
          spawnParticles(state, rng, pr.x, GROUND_Y, "#38bdf8", 10, 4.5);
        }
        if (pr.life <= 0) state.projectiles.splice(i, 1);
        continue;
      }
      if (pr.bouncesLeft && pr.bouncesLeft > 0) {
        pr.y = GROUND_Y + 4;
        pr.vy = -Math.max(6.2, Math.abs(pr.vy) * 0.8);
        pr.bouncesLeft--;
        emitSfx(state, "block");
        spawnParticles(state, rng, pr.x, GROUND_Y, "#facc15", 8, 4.5);
        continue;
      }
      const groundColor =
        pr.kind === "poop"
          ? "#78350f"
          : pr.kind === "pelegao_fish"
            ? "#38bdf8"
            : pr.kind === "shopee_box"
              ? "#fb923c"
              : "#f97316";
      spawnParticles(state, rng, pr.x, GROUND_Y, groundColor, 14, 6);
      if (pr.kind === "shopee_box" || pr.kind === "poop") {
        addFloatingText(
          state,
          pr.x,
          GROUND_Y - 46,
          pr.text,
          pr.kind === "poop" ? "#d97706" : "#fb923c",
          14,
        );
      }
      state.projectiles.splice(i, 1);
      continue;
    }

    if (pr.life <= 0 || pr.x < -130 || pr.x > STAGE_WIDTH + 130) {
      state.projectiles.splice(i, 1);
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    if (!pt) continue;
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vy += 0.24;
    pt.life--;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  for (let i = state.hitBursts.length - 1; i >= 0; i--) {
    const hb = state.hitBursts[i];
    if (!hb) continue;
    hb.life--;
    if (hb.life <= 0) state.hitBursts.splice(i, 1);
  }

  for (let i = state.afterimages.length - 1; i >= 0; i--) {
    const ai = state.afterimages[i];
    if (!ai) continue;
    ai.life--;
    if (ai.life <= 0) state.afterimages.splice(i, 1);
  }

  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    if (!ft) continue;
    ft.y -= 1.0;
    ft.life--;
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }

  for (let i = state.speechBubbles.length - 1; i >= 0; i--) {
    const sb = state.speechBubbles[i];
    if (!sb) continue;
    sb.life--;
    if (sb.life <= 0) state.speechBubbles.splice(i, 1);
  }
}

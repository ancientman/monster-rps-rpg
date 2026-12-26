/**
 * 60fps Portrait 9:16 HTML5 Canvas Battle Arena Renderer for 4v4 Squads.
 * Left (Ally cyan) vs Right (Enemy crimson) formations, active-caster halo, rune/enrage auras & hit/crit VFX.
 */
import { ELEMENT_META, getRpsAdvantage } from "../data/elements.js";

const STATUS_BADGES = Object.freeze({
  BURN: { code: "BRN", bg: "#5d1f1a", fg: "#ffab91", border: "#ff7043" },
  POISON: { code: "PSN", bg: "#3b1b47", fg: "#e1bee7", border: "#ab47bc" },
  REGEN: { code: "RGN", bg: "#173f26", fg: "#a5d6a7", border: "#4caf50" },
  SPD_DOWN: { code: "SPD-", bg: "#14354d", fg: "#81d4fa", border: "#29b6f6" },
  DEF_DOWN: { code: "DEF-", bg: "#4a2c11", fg: "#ffcc80", border: "#ffa726" },
  ATK_UP: { code: "ATK+", bg: "#4a3b10", fg: "#ffe082", border: "#ffd54f" },
});
const RPS_PILL_STYLE = Object.freeze({
  ADVANTAGE: { label: "ADVANTAGE +50%", bg: "rgba(18,56,34,0.94)", fg: "#69f0ae", border: "#69f0ae" },
  DISADVANTAGE: { label: "WEAK -25%", bg: "rgba(64,22,26,0.94)", fg: "#ff8a80", border: "#ff8a80" },
  NEUTRAL: { label: "NEUTRAL", bg: "rgba(22,32,46,0.94)", fg: "#cfd8dc", border: "#90a4ae" },
});
const RUNE_AURA_COLORS = Object.freeze({ MYTHIC: "#ffd54f", LEGENDARY: "#ffca28", EPIC: "#ce93d8", RARE: "#4fc3f7", COMMON: "#80cbc4" });
const RUNE_RARITY_RANK = Object.freeze({ COMMON: 1, RARE: 2, EPIC: 3, MYTHIC: 4, LEGENDARY: 5 });
const PLAYER_SLOTS = [{ x: 0.34, y: 0.44 }, { x: 0.34, y: 0.64 }, { x: 0.15, y: 0.35 }, { x: 0.15, y: 0.56 }];
const ENEMY_SLOTS = [{ x: 0.66, y: 0.44 }, { x: 0.66, y: 0.64 }, { x: 0.85, y: 0.35 }, { x: 0.85, y: 0.56 }];

export class ArenaRenderer {
  constructor(canvas, vfx) {
    this.canvas = canvas; this.ctx = canvas.getContext("2d"); this.vfx = vfx;
    this.imageCache = new Map(); this.time = 0; this.hitBoxes = [];
    this.lungeAnim = null; this.unitFx = new Map(); this.critFlashTimer = 0;
  }

  loadImage(src) {
    if (!src) return null;
    if (this.imageCache.has(src)) return this.imageCache.get(src);
    const img = new Image(); img.src = src;
    const entry = { img, loaded: false, failed: false };
    img.onload = () => { entry.loaded = true; }; img.onerror = () => { entry.failed = true; };
    this.imageCache.set(src, entry); return entry;
  }

  triggerLunge(actorUid, targetX, targetY) { this.lungeAnim = { uid: actorUid, targetX, targetY, t: 0, duration: 0.28 }; }

  getSlotScreenPos(side, slot, w, h) {
    const norm = (side === "PLAYER" ? PLAYER_SLOTS : ENEMY_SLOTS)[slot] || PLAYER_SLOTS[0];
    return { x: norm.x * w, y: norm.y * h };
  }

  pickMonsterAt(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left, y = clientY - rect.top;
    for (let i = this.hitBoxes.length - 1; i >= 0; i--) {
      if (Math.hypot(x - this.hitBoxes[i].x, y - this.hitBoxes[i].y) <= this.hitBoxes[i].r) return this.hitBoxes[i];
    }
    return null;
  }

  render(dt, state, selectedTargetUid, inspectedUid = null) {
    this.time += dt; this.vfx.update(dt);
    this.critFlashTimer = Math.max(0, this.critFlashTimer - dt);
    if (this.lungeAnim && (this.lungeAnim.t += dt) >= this.lungeAnim.duration) this.lungeAnim = null;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) { this.canvas.width = w * dpr; this.canvas.height = h * dpr; }

    const ctx = this.ctx;
    ctx.save(); ctx.scale(dpr, dpr);
    if (this.vfx.shakeTimer > 0) {
      const mag = this.vfx.shakeIntensity * (this.vfx.shakeTimer / 0.25);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    this.drawBackground(ctx, w, h, state?.background);
    this.hitBoxes = [];

    if (state) {
      this.drawSideHeaders(ctx, w);
      const all = [...state.enemyTeam, ...state.playerTeam];
      const activeActor = all.find((u) => u.uid === state.activeActorUid) || null;
      const isPlayerTurn = Boolean(activeActor && activeActor.side === "PLAYER" && state.status === "IN_PROGRESS");
      if (this.unitFx.size > 24) {
        const liveIds = new Set(all.map((u) => u.uid));
        for (const k of this.unitFx.keys()) if (!liveIds.has(k)) this.unitFx.delete(k);
      }

      const ordered = all.filter((m) => m.stats.hp > 0)
        .sort((a, b) => this.getSlotScreenPos(a.side, a.slot, w, h).y - this.getSlotScreenPos(b.side, b.slot, w, h).y);

      let targetOverlay = null;
      for (const m of ordered) {
        const isTarget = m.uid === selectedTargetUid;
        const pos = this.drawMonsterUnit(ctx, m, w, h, m.uid === state.activeActorUid, isTarget, m.uid === inspectedUid, dt);
        if (isPlayerTurn && isTarget && m.side === "ENEMY") {
          targetOverlay = { x: pos.x, y: pos.topY - 10, relation: getRpsAdvantage(activeActor.element, m.element).relation };
        }
      }
      if (targetOverlay) this.drawRpsPill(ctx, targetOverlay.x, Math.max(114, targetOverlay.y), targetOverlay.relation);
    }

    this.vfx.render(ctx);
    if (this.critFlashTimer > 0) {
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.2, w * 0.5, h * 0.48, h * 0.65);
      vig.addColorStop(0, "rgba(255,213,79,0)");
      vig.addColorStop(1, `rgba(255,193,7,${((this.critFlashTimer / 0.24) * 0.2).toFixed(3)})`);
      ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  drawSideHeaders(ctx, w) {
    ctx.save(); ctx.font = "900 9px system-ui, sans-serif"; ctx.textBaseline = "middle";
    const drawTag = (text, x, align, bg, border, fg) => {
      const tw = Math.ceil(ctx.measureText(text).width) + 14, rx = align === "left" ? x : x - tw;
      ctx.fillStyle = bg; ctx.strokeStyle = border; ctx.lineWidth = 1.2; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(rx, 114, tw, 17, 8); else ctx.rect(rx, 114, tw, 17);
      ctx.fill(); ctx.stroke(); ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.fillText(text, rx + tw / 2, 123);
    };
    drawTag("◀ ALLY SQUAD", 12, "left", "rgba(10,36,54,0.82)", "#38bdf8", "#7dd3fc");
    drawTag("ENEMY FORCES ▶", w - 12, "right", "rgba(56,14,18,0.82)", "#ef5350", "#fca5a5");
    ctx.restore();
  }

  drawBackground(ctx, w, h, bgSrc) {
    const entry = this.loadImage(bgSrc);
    if (entry?.loaded) { ctx.drawImage(entry.img, 0, 0, w, h); return; }
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#132620"); grad.addColorStop(0.45, "#233d31"); grad.addColorStop(1, "#111b24");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  }

  getRuneAura(m, fallbackColor) {
    if (m.enraged) return { count: 3, color: "#ff5252" };
    const raw = Array.isArray(m.equippedRunes) ? m.equippedRunes : Array.isArray(m.runes) ? m.runes : [];
    const filled = raw.filter(Boolean), count = Math.min(3, Math.max(filled.length, m.runeBonuses?.count || 0));
    if (count <= 0) return null;
    let best = m.runeBonuses?.highestRarity || null;
    for (const r of filled) if (r?.rarity && (RUNE_RARITY_RANK[String(r.rarity).toUpperCase()] || 0) > (RUNE_RARITY_RANK[best] || 0)) best = String(r.rarity).toUpperCase();
    return { count, color: RUNE_AURA_COLORS[best] || fallbackColor };
  }

  syncUnitFx(m, hit, dt) {
    let fx = this.unitFx.get(m.uid);
    if (!fx) { fx = { lastHp: m.stats.hp, trailHp: m.stats.hp, flashT: 0, critT: 0 }; this.unitFx.set(m.uid, fx); }
    const drop = fx.lastHp - m.stats.hp;
    if (drop > 0) {
      fx.flashT = 0.22;
      if (hit?.heavy || drop >= m.stats.maxHp * 0.22) { fx.critT = 0.34; this.critFlashTimer = Math.max(this.critFlashTimer, 0.24); }
    } else if (hit && hit.p > 0.72) {
      fx.flashT = Math.max(fx.flashT, 0.18);
      if (hit.heavy) { fx.critT = Math.max(fx.critT, 0.3); this.critFlashTimer = Math.max(this.critFlashTimer, 0.22); }
    }
    fx.lastHp = m.stats.hp;
    fx.trailHp = m.stats.hp > fx.trailHp ? m.stats.hp : fx.trailHp + (m.stats.hp - fx.trailHp) * Math.min(1, dt * 6);
    fx.flashT = Math.max(0, fx.flashT - dt); fx.critT = Math.max(0, fx.critT - dt);
    return fx;
  }

  drawRuneAura(ctx, x, y, radius, aura, slot) {
    if (!aura) return;
    const pulse = 0.28 + 0.14 * Math.sin(this.time * 2.6 + slot), rx = radius * 1.22, ry = 15;
    ctx.save(); ctx.globalAlpha = pulse; ctx.strokeStyle = aura.color; ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]); ctx.lineDashOffset = -this.time * 18;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = Math.min(0.88, pulse + 0.35); ctx.fillStyle = aura.color;
    for (let i = 0; i < aura.count; i++) {
      const ang = this.time * 1.45 + (i * Math.PI * 2) / aura.count + slot;
      ctx.beginPath(); ctx.arc(x + Math.cos(ang) * rx, y + Math.sin(ang) * ry, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawCritJuice(ctx, x, y, radius, critT) {
    const p = 1 - critT / 0.34, alpha = Math.max(0, 1 - p), starR = radius * (0.7 + p * 0.5) * alpha;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = `rgba(255,224,130,${(alpha * 0.85).toFixed(3)})`; ctx.lineWidth = 3 * (1 - p * 0.7);
    ctx.beginPath(); ctx.arc(x, y, radius * (0.45 + p * 1.15), 0, Math.PI * 2); ctx.stroke();
    ctx.translate(x, y); ctx.rotate(p * 0.8);
    ctx.fillStyle = `rgba(255,250,210,${(alpha * 0.9).toFixed(3)})`; ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? starR : starR * 0.22, a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  drawMonsterUnit(ctx, m, w, h, isActive, isTarget, isInspected, dt) {
    const base = this.getSlotScreenPos(m.side, m.slot, w, h);
    const hit = this.vfx.getUnitHitState?.(m.uid), fx = this.syncUnitFx(m, hit, dt);
    let x = base.x + (hit ? hit.ox : 0), y = base.y + Math.sin(this.time * 3.2 + m.slot) * 2.5 + (hit ? hit.oy : 0);
    let sx = 1, sy = 1;
    if (hit) { const s = Math.sin(hit.p * Math.PI); sx = 1 + 0.11 * s; sy = 1 - 0.1 * s; }
    if (this.lungeAnim?.uid === m.uid) {
      const p = Math.sin((this.lungeAnim.t / this.lungeAnim.duration) * Math.PI);
      x += (this.lungeAnim.targetX - base.x) * p * 0.44; y += (this.lungeAnim.targetY - base.y) * p * 0.44; sx = sy = 1 + 0.14 * p;
    }

    const radius = m.isBoss ? 34 : m.slot < 2 ? 31 : 27;
    this.hitBoxes.push({ uid: m.uid, side: m.side, x, y, r: radius + 14 });
    const elem = ELEMENT_META[m.element] || ELEMENT_META.PYRO, isAlly = m.side === "PLAYER", groundY = y + radius * 0.88;

    this.drawRuneAura(ctx, x, groundY, radius, this.getRuneAura(m, elem.color), m.slot);
    ctx.fillStyle = isAlly ? "rgba(56,189,248,0.24)" : "rgba(239,68,68,0.28)";
    ctx.strokeStyle = isAlly ? "rgba(56,189,248,0.78)" : "rgba(239,83,80,0.82)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(x, groundY, radius * 0.96, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    if (isActive) {
      const ap = 0.55 + 0.45 * Math.sin(this.time * 6), cy = y - radius * 1.28 + Math.sin(this.time * 5.5) * 3;
      ctx.save(); ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, groundY, radius * 1.16, 14, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = ap * 0.6; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(x, groundY, radius * (1.28 + 0.12 * ap), 17, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = "#ffd54f"; ctx.beginPath();
      ctx.moveTo(x - 6, cy - 6); ctx.lineTo(x + 6, cy - 6); ctx.lineTo(x, cy + 2); ctx.closePath(); ctx.fill(); ctx.restore();
    } else if (isTarget) {
      ctx.strokeStyle = "#ff5252"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(x, groundY, radius * 1.12, 13.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (isInspected) {
      ctx.save(); ctx.strokeStyle = "#fff59d"; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(x, y, radius * 1.15, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    const spriteEntry = this.loadImage(m.sprite);
    if (spriteEntry?.loaded) {
      const bw = radius * 2.3 * sx, bh = radius * 2.3 * sy;
      ctx.drawImage(spriteEntry.img, x - bw / 2, y - bh / 2, bw, bh);
    } else {
      ctx.fillStyle = elem.color; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = "#f4f6f9"; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "700 11px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(m.name.slice(0, 3).toUpperCase(), x, y + 4);
    }

    const flashP = Math.max(fx.flashT / 0.22, hit && hit.p > 0.3 ? (hit.p - 0.3) / 0.7 : 0);
    if (flashP > 0) {
      const isHeavy = Boolean(hit?.heavy || fx.critT > 0);
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(x, y, 2, x, y, radius * 1.05);
      g.addColorStop(0, isHeavy ? `rgba(255,252,220,${(flashP * 0.72).toFixed(3)})` : `rgba(255,255,255,${(flashP * 0.55).toFixed(3)})`);
      g.addColorStop(1, isHeavy ? "rgba(255,193,7,0)" : "rgba(255,90,90,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, radius * 1.05, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (fx.critT > 0) this.drawCritJuice(ctx, x, y, radius, fx.critT);
    this.drawUnitPlate(ctx, m, x, y + radius + 12, elem.color, fx.trailHp);
    return { x, y, topY: y - radius * 1.18 };
  }

  drawRpsPill(ctx, x, y, relation) {
    const cfg = RPS_PILL_STYLE[relation] || RPS_PILL_STYLE.NEUTRAL;
    ctx.save(); ctx.font = "800 9.5px system-ui, sans-serif";
    const pillW = Math.ceil(ctx.measureText(cfg.label).width) + 14, pillH = 17;
    const cx = Math.max(pillW / 2 + 6, Math.min(this.canvas.clientWidth - pillW / 2 - 6, x));
    ctx.fillStyle = cfg.bg; ctx.strokeStyle = cfg.border; ctx.lineWidth = 1.4; ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx - pillW / 2, y - pillH / 2, pillW, pillH, 9); else ctx.rect(cx - pillW / 2, y - pillH / 2, pillW, pillH);
    ctx.fill(); ctx.stroke(); ctx.fillStyle = cfg.fg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(cfg.label, cx, y + 0.5); ctx.restore();
  }

  drawUnitPlate(ctx, m, x, y, elemColor, trailHp = m.stats.hp) {
    const barW = 66, hpRatio = Math.max(0, m.stats.hp / m.stats.maxHp), trailRatio = Math.max(hpRatio, Math.min(1, trailHp / m.stats.maxHp));
    const isAlly = m.side === "PLAYER";
    ctx.font = "800 10px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = isAlly ? "#e0f2fe" : "#fee2e2";
    ctx.fillText(`${m.name.slice(0, 11)} Lv.${m.level}`, x, y - 4);
    ctx.fillStyle = "rgba(10,14,20,0.88)"; ctx.fillRect(x - barW / 2, y, barW, 6.5);
    if (trailRatio > hpRatio + 0.005) { ctx.fillStyle = "#ffe082"; ctx.fillRect(x - barW / 2 + 1, y + 1, (barW - 2) * trailRatio, 4.5); }
    ctx.fillStyle = isAlly ? (hpRatio > 0.35 ? "#22c55e" : "#f59e0b") : (hpRatio > 0.35 ? "#ef4444" : "#f97316");
    ctx.fillRect(x - barW / 2 + 1, y + 1, (barW - 2) * hpRatio, 4.5);

    if (isAlly) {
      const pipW = (barW - 6) / m.maxEnergy;
      for (let i = 0; i < m.maxEnergy; i++) {
        ctx.fillStyle = i < m.energy ? "#ffd54f" : "rgba(255,255,255,0.18)";
        ctx.fillRect(x - barW / 2 + i * (pipW + 2), y + 8, pipW, 3.5);
      }
    }
    ctx.fillStyle = elemColor; ctx.beginPath(); ctx.arc(x - barW / 2 - 6, y + 3, 4, 0, Math.PI * 2); ctx.fill();

    if (m.statuses?.length) {
      const badgeY = isAlly ? y + 14 : y + 9;
      ctx.save(); ctx.font = "800 8px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const items = m.statuses.slice(0, 3).map((st) => {
        const meta = STATUS_BADGES[st.type] || { code: st.type.slice(0, 3), bg: "#1c2836", fg: "#fff", border: "#607d8b" };
        const text = `${meta.code} ${st.turns}`;
        return { meta, text, w: Math.ceil(ctx.measureText(text).width) + 7 };
      });
      let curX = x - (items.reduce((s, it) => s + it.w, 0) + 2.5 * (items.length - 1)) / 2;
      for (const it of items) {
        ctx.fillStyle = it.meta.bg; ctx.strokeStyle = it.meta.border; ctx.lineWidth = 1; ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(curX, badgeY, it.w, 11, 4); else ctx.rect(curX, badgeY, it.w, 11);
        ctx.fill(); ctx.stroke(); ctx.fillStyle = it.meta.fg; ctx.fillText(it.text, curX + it.w / 2, badgeY + 6);
        curX += it.w + 2.5;
      }
      ctx.restore();
    }
  }
}

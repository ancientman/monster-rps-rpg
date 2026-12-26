/**
 * 2D Battle VFX manager: elemental fight animation sprites (Pyro/Tide/Verdant/Crit/Heal),
 * energy projectiles, particle sparks, hit-recoil states, and floating combat callouts.
 */

const VFX_SPRITES = Object.freeze({
  PYRO: "./assets/vfx/pyro_slash.png",
  TIDE: "./assets/vfx/tide_surge.png",
  VERDANT: "./assets/vfx/verdant_strike.png",
  CRIT: "./assets/vfx/crit_burst.png",
  HEAL: "./assets/vfx/heal_aura.png",
});

const SPARK_PALETTES = Object.freeze({
  PYRO: ["#FF4500", "#FFD700"],
  TIDE: ["#00BFFF", "#1E90FF"],
  VERDANT: ["#00FF7F", "#32CD32"],
  CRIT: ["#FFD54F", "#FFF59D"],
  HEAL: ["#69F0AE", "#FFE082"],
});

export class VfxManager {
  constructor() {
    this.popups = [];
    this.sprites = [];
    this.projectiles = [];
    this.particles = [];
    this.rings = [];
    this.hitStates = new Map();
    this.imageCache = new Map();
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
  }

  getSprite(key) {
    const src = VFX_SPRITES[key];
    if (!src || typeof Image === "undefined") return null;
    if (this.imageCache.has(src)) return this.imageCache.get(src);
    const img = new Image();
    img.src = src;
    const entry = { img, loaded: false };
    img.onload = () => { entry.loaded = true; };
    this.imageCache.set(src, entry);
    return entry;
  }

  preloadAll() {
    for (const key of Object.keys(VFX_SPRITES)) this.getSprite(key);
  }

  triggerShake(intensity = 6, duration = 0.22) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  triggerHit(uid, dirY = -1, heavy = false) {
    const dur = heavy ? 0.34 : 0.24;
    this.hitStates.set(uid, {
      dirX: (Math.random() - 0.5) * 10,
      dirY: dirY * (heavy ? 14 : 9),
      life: dur,
      maxLife: dur,
      heavy,
    });
  }

  getUnitHitState(uid) {
    const st = this.hitStates.get(uid);
    if (!st) return null;
    const p = st.life / st.maxLife;
    const jolt = Math.sin(p * Math.PI);
    return { ox: st.dirX * jolt, oy: st.dirY * jolt, p, heavy: st.heavy };
  }

  spawnCastFlash(x, y, element = "PYRO", isSpecial = false) {
    const colors = SPARK_PALETTES[element] || SPARK_PALETTES.PYRO;
    const dur = isSpecial ? 0.38 : 0.24;
    this.rings.push({ x, y: y + 14, r0: 14, r1: isSpecial ? 68 : 44, color: colors[0], life: dur, maxLife: dur });
    if (isSpecial) {
      this.spawnSparks(x, y, element, 10, 95);
      this.triggerShake(4, 0.16);
    }
  }

  spawnProjectile(fromX, fromY, toX, toY, element = "PYRO", isSpecial = false) {
    const colors = SPARK_PALETTES[element] || SPARK_PALETTES.PYRO;
    this.projectiles.push({
      fromX, fromY, toX, toY,
      color: colors[0], coreColor: colors[1],
      size: isSpecial ? 13 : 9, t: 0, duration: 0.15,
    });
  }

  spawnAttackImpact(x, y, { element = "PYRO", isSpecial = false, isCrit = false } = {}) {
    this.preloadAll();
    const delay = 0.09;
    if (isCrit || isSpecial) {
      this.sprites.push({
        key: "CRIT", x, y, size: isCrit ? 168 : 142,
        rot: Math.random() * Math.PI, rotVel: -2.4,
        scale0: 0.35, scale1: 1.35, delay, life: 0.44, maxLife: 0.44, riseVy: 0,
      });
    }
    const dur = isSpecial ? 0.5 : 0.38;
    this.sprites.push({
      key: VFX_SPRITES[element] ? element : "PYRO",
      x, y, size: isSpecial ? 158 : 118,
      rot: (Math.random() - 0.5) * 0.7, rotVel: element === "TIDE" ? 3.2 : 1.5,
      scale0: 0.48, scale1: isSpecial ? 1.32 : 1.15, delay, life: dur, maxLife: dur, riseVy: 0,
    });
    this.rings.push({
      x, y, r0: 12, r1: isCrit || isSpecial ? 74 : 50,
      color: (SPARK_PALETTES[element] || SPARK_PALETTES.PYRO)[0], life: 0.32, maxLife: 0.32,
    });
    this.spawnSparks(x, y, isCrit ? "CRIT" : element, isSpecial || isCrit ? 18 : 11, isSpecial ? 165 : 120);
    this.triggerShake(isCrit ? 8 : isSpecial ? 6 : 3.5, isCrit ? 0.28 : 0.18);
  }

  spawnHealAura(x, y) {
    this.preloadAll();
    this.sprites.push({
      key: "HEAL", x, y: y + 8, size: 132, rot: 0, rotVel: 0.9,
      scale0: 0.65, scale1: 1.18, delay: 0.04, life: 0.65, maxLife: 0.65, riseVy: -14,
    });
    this.spawnSparks(x, y + 10, "HEAL", 12, 75, -65);
  }

  spawnSparks(x, y, paletteKey, count = 12, speed = 120, biasVy = 0) {
    const colors = SPARK_PALETTES[paletteKey] || SPARK_PALETTES.PYRO;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = speed * (0.55 + Math.random() * 0.65);
      const life = 0.32 + Math.random() * 0.24;
      this.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd + biasVy,
        r: 2.2 + Math.random() * 2.8, color: colors[i % colors.length], life, maxLife: life,
      });
    }
  }

  spawnDamage(x, y, amount, { isCrit = false, rpsRelation = "NEUTRAL", isGuarded = false } = {}) {
    const color = isCrit ? "#ffd54f" : rpsRelation === "ADVANTAGE" ? "#69f0ae" : "#ffffff";
    this.popups.push({
      x, y: y - 26, vy: -58,
      text: isCrit ? `CRITICAL! ${amount.toLocaleString()}` : `${amount.toLocaleString()}`,
      color, scale: isCrit ? 1.28 : 1.0, alpha: 1, life: 1.05, maxLife: 1.05,
    });
    if (rpsRelation === "ADVANTAGE") {
      this.popups.push({ x, y: y + 14, vy: -32, text: "+50% RPS ADVANTAGE!", color: "#69f0ae", scale: 0.78, alpha: 1, life: 1.1, maxLife: 1.1 });
    } else if (isGuarded) {
      this.popups.push({ x, y: y + 14, vy: -28, text: "GUARDED -10%", color: "#90caf9", scale: 0.72, alpha: 1, life: 0.9, maxLife: 0.9 });
    }
  }

  spawnHeal(x, y, amount) {
    this.popups.push({ x, y: y - 22, vy: -46, text: `+${amount.toLocaleString()}`, color: "#69f0ae", scale: 1.08, alpha: 1, life: 1.0, maxLife: 1.0 });
  }

  spawnStatusTick(x, y, status, amount) {
    const isHeal = status === "REGEN";
    this.spawnSparks(x, y, status === "BURN" ? "PYRO" : isHeal ? "HEAL" : "VERDANT", 7, 55, isHeal ? -45 : -20);
    this.popups.push({
      x, y: y - 18, vy: -38,
      text: isHeal ? `RGN +${amount}` : `${status === "BURN" ? "BRN" : "PSN"} -${amount}`,
      color: isHeal ? "#69f0ae" : status === "BURN" ? "#ffab91" : "#ce93d8",
      scale: 0.85, alpha: 1, life: 0.9, maxLife: 0.9,
    });
  }

  update(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakeIntensity = 0;
    }
    for (const [uid, st] of this.hitStates.entries()) {
      st.life -= dt;
      if (st.life <= 0) this.hitStates.delete(uid);
    }
    for (const pr of this.projectiles) pr.t += dt;
    this.projectiles = this.projectiles.filter((pr) => pr.t < pr.duration);

    for (const sp of this.sprites) {
      if (sp.delay > 0) { sp.delay -= dt; continue; }
      sp.life -= dt;
      sp.rot += sp.rotVel * dt;
      sp.y += sp.riseVy * dt;
    }
    this.sprites = this.sprites.filter((sp) => sp.life > 0);

    for (const rg of this.rings) rg.life -= dt;
    this.rings = this.rings.filter((rg) => rg.life > 0);

    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.92;
      pt.vy = pt.vy * 0.92 + 55 * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);

    for (const p of this.popups) {
      p.y += p.vy * dt;
      p.vy *= 0.96;
      p.life -= dt;
      p.alpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.45)));
    }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  render(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const rg of this.rings) {
      const p = 1 - rg.life / rg.maxLife;
      ctx.globalAlpha = (1 - p) * 0.75;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 3 * (1 - p * 0.5);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r0 + (rg.r1 - rg.r0) * p, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const pr of this.projectiles) {
      const p = Math.min(1, pr.t / pr.duration);
      const cx = pr.fromX + (pr.toX - pr.fromX) * p;
      const cy = pr.fromY + (pr.toY - pr.fromY) * p;
      const tx = pr.fromX + (pr.toX - pr.fromX) * Math.max(0, p - 0.28);
      const ty = pr.fromY + (pr.toY - pr.fromY) * Math.max(0, p - 0.28);
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = pr.size;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.fillStyle = pr.coreColor;
      ctx.beginPath();
      ctx.arc(cx, cy, pr.size * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const sp of this.sprites) {
      if (sp.delay > 0) continue;
      const p = 1 - sp.life / sp.maxLife;
      const scale = sp.scale0 + (sp.scale1 - sp.scale0) * (1 - Math.pow(1 - p, 2.2));
      const alpha = p < 0.2 ? p / 0.2 : Math.max(0, (1 - p) / 0.8);
      const entry = this.getSprite(sp.key);
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot);
      ctx.globalAlpha = Math.min(1, alpha * 1.15);
      if (entry && entry.loaded) {
        const s = sp.size * scale;
        ctx.drawImage(entry.img, -s / 2, -s / 2, s, s);
      } else {
        ctx.strokeStyle = (SPARK_PALETTES[sp.key] || SPARK_PALETTES.PYRO)[0];
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 24 * scale, -0.9, 1.5);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const pt of this.particles) {
      const p = pt.life / pt.maxLife;
      ctx.globalAlpha = p;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * p, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    for (const p of this.popups) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.font = `800 ${Math.round(18 * p.scale)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(10, 14, 22, 0.9)";
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }
}

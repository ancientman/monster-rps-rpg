/**
 * Pure deterministic combat math for 4v4 squad battles:
 * RPS damage, squad synergy, frontline guard, skill ranks, equipped rune stats/procs, crits, and turn order.
 */
import { getRpsAdvantage } from "../data/elements.js";

export const ACTION_GAUGE_THRESHOLD = 1000;
export const TEAM_SIZE = 4;
export const COMBAT_DAMAGE_SCALE = 1.65;

const RUNE_RARITY_RANK = Object.freeze({ COMMON: 1, RARE: 2, EPIC: 3, MYTHIC: 4, LEGENDARY: 5 });
const FLAT_KEY = Object.freeze({ hpFlat: "hp", flatHp: "hp", atkFlat: "atk", flatAtk: "atk", defFlat: "def", flatDef: "def", spdFlat: "spd", flatSpd: "spd" });
const PCT_KEY = Object.freeze({
  hpPct: "hp", maxHpPct: "hp", atkPct: "atk", defPct: "def", spdPct: "spd",
  critRate: "critRate", crit: "critRate", critDmg: "critDmg", critDamage: "critDmg",
  statusChance: "statusChance", procChance: "statusChance", effectHit: "statusChance",
  healPct: "healPct", healBonus: "healPct", dmgReduction: "dmgReduction", damageReduction: "dmgReduction",
  bonusDmg: "bonusDmg", dmgPct: "bonusDmg", lifesteal: "lifesteal", leech: "lifesteal", thorns: "thorns", reflect: "thorns",
});
const toPct = (v) => (Math.abs(v) > 1 ? v / 100 : v);

export function getSkillTierKey(skill) {
  if (!skill) return "basic";
  const type = (skill.type || "").toUpperCase();
  if (skill.tier === 3 || type === "ADVANCED" || type === "SPECIAL") return "advanced";
  if (skill.tier === 2 || type === "MEDIUM") return "medium";
  return "basic";
}

export function getSkillRankFor(attacker, skill) {
  const key = getSkillTierKey(skill);
  const ranks = attacker?.skillRanks;
  if (!ranks) return 1;
  return key === "advanced" ? Math.max(1, ranks.advanced || 1, ranks.special || 1) : Math.max(1, ranks[key] || 1);
}

export function getEffectiveSkillPower(attacker, skill) {
  return (skill?.power ?? 1.0) * (1 + 0.1 * (getSkillRankFor(attacker, skill) - 1));
}

function applyRuneStatMap(flat, pct, map, isPctHint = false) {
  if (!map || typeof map !== "object") return;
  for (const [k, raw] of Object.entries(map)) {
    if (typeof raw !== "number" || !Number.isFinite(raw) || raw === 0) continue;
    if (FLAT_KEY[k]) flat[FLAT_KEY[k]] += raw;
    else if (PCT_KEY[k]) pct[PCT_KEY[k]] += toPct(raw);
    else if (k === "hp" || k === "maxHp" || k === "atk" || k === "def" || k === "spd") {
      const s = k === "maxHp" ? "hp" : k;
      if (isPctHint || Math.abs(raw) < 1) pct[s] += raw;
      else flat[s] += raw;
    }
  }
}

/**
 * Aggregates flat/percent stat bonuses and combat procs from equipped runes or precomputed runeBonuses.
 */
export function getRuneModifiers(monster) {
  const flat = { hp: 0, atk: 0, def: 0, spd: 0 };
  const pct = { hp: 0, atk: 0, def: 0, spd: 0, critRate: 0, critDmg: 0, statusChance: 0, healPct: 0, dmgReduction: 0, bonusDmg: 0, lifesteal: 0, thorns: 0 };
  const procs = [];
  if (!monster) return { flat, pct, procs, count: 0, highestRarity: null };

  const pre = monster.runeBonuses || monster.runeSummary;
  if (pre && typeof pre === "object") {
    applyRuneStatMap(flat, pct, pre, false);
    applyRuneStatMap(flat, pct, pre.flat, false);
    applyRuneStatMap(flat, pct, pre.pct, true);
    if (Array.isArray(pre.procs)) procs.push(...pre.procs);
  }

  const list = Array.isArray(monster.equippedRunes) ? monster.equippedRunes : Array.isArray(monster.runes) ? monster.runes : [];
  const tagCounts = {};
  let count = 0;
  let highestRarity = pre?.highestRarity || null;

  for (const r of list) {
    if (!r || typeof r !== "object") continue;
    count += 1;
    applyRuneStatMap(flat, pct, r.stats, false);
    applyRuneStatMap(flat, pct, r.bonuses, false);
    applyRuneStatMap(flat, pct, r.flatStats, false);
    applyRuneStatMap(flat, pct, r.pctStats, true);
    if (r.stat && typeof r.value === "number") applyRuneStatMap(flat, pct, { [r.stat]: r.value }, Boolean(r.isPct || r.mode === "PCT"));
    if (r.stat && typeof r.flat === "number") applyRuneStatMap(flat, pct, { [`${r.stat}Flat`]: r.flat }, false);
    for (const st of [r.mainStat, r.subStat, ...(Array.isArray(r.subStats) ? r.subStats : [])]) {
      if (st?.stat && typeof st.value === "number") applyRuneStatMap(flat, pct, { [st.stat]: st.value }, Boolean(st.isPct));
    }
    if (r.proc?.type) procs.push({ type: r.proc.type, chance: toPct(r.proc.chance ?? 0.2), value: toPct(r.proc.value ?? 0.15) });

    const rarity = String(r.rarity || "COMMON").toUpperCase();
    if ((RUNE_RARITY_RANK[rarity] || 0) > (RUNE_RARITY_RANK[highestRarity] || 0)) highestRarity = rarity;

    const tag = String(r.synergyTag || r.classId || r.runeClass || r.set || r.element || "").toUpperCase();
    if (tag) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      if (tag === monster.element || tag === monster.category) { pct.atk += 0.03; pct.statusChance += 0.02; }
    }
  }

  for (const [tag, n] of Object.entries(tagCounts)) {
    if (n < 2) continue;
    if (/PYRO|FURY|WRATH|EMBER|STRIKE|ATTACK|CRIMSON|VANGUARD/.test(tag)) {
      procs.push({ type: "RUNE_SURGE", chance: n >= 3 ? 0.35 : 0.22, value: n >= 3 ? 0.22 : 0.15 });
    } else if (/VERDANT|VITAL|LIFE|REGEN|BLOOM|SUPPORT|SANCTUARY/.test(tag)) {
      pct.healPct += n >= 3 ? 0.18 : 0.1;
      procs.push({ type: "RUNE_LEECH", chance: n >= 3 ? 0.45 : 0.3, value: n >= 3 ? 0.14 : 0.09 });
    } else if (/TIDE|SWIFT|TEMPEST|CONTROL|FOCUS|ARCANE|FLOW/.test(tag)) {
      pct.statusChance += n >= 3 ? 0.12 : 0.06;
      procs.push({ type: "RUNE_TEMPO", chance: n >= 3 ? 0.35 : 0.22, value: n >= 3 ? 160 : 110 });
    } else if (/GUARD|AEGIS|BASTION|IRON|TANK|WARD|STONE/.test(tag)) {
      pct.dmgReduction += n >= 3 ? 0.08 : 0.04;
      procs.push({ type: "RUNE_WARD", chance: n >= 3 ? 0.32 : 0.2, value: n >= 3 ? 0.22 : 0.15 });
      procs.push({ type: "RUNE_THORNS", chance: n >= 3 ? 0.25 : 0.15, value: 0.12 });
    }
  }
  return { flat, pct, procs, count: Math.max(count, pre?.count || 0), highestRarity };
}

export function getEffectiveStatusChance(attacker, skill) {
  const baseChance = skill?.effect?.chance ?? 0;
  if (baseChance <= 0) return 0;
  const rank = getSkillRankFor(attacker, skill);
  return Math.min(1.0, baseChance + 0.02 * (rank - 1) + getRuneModifiers(attacker).pct.statusChance);
}

export function getTeamSynergy(team) {
  const living = (team || []).filter(Boolean);
  const counts = { PYRO: 0, VERDANT: 0, TIDE: 0 };
  const cats = new Set();
  for (const m of living) {
    if (counts[m.element] !== undefined) counts[m.element] += 1;
    if (m.category) cats.add(m.category);
  }
  const hasHarmony = counts.PYRO >= 1 && counts.VERDANT >= 1 && counts.TIDE >= 1;
  const hasPair = Object.values(counts).some((c) => c >= 2);
  const hasRoleSynergy = cats.size >= 3;
  return {
    hasHarmony, hasPair, hasRoleSynergy,
    atkMult: (hasHarmony ? 1.1 : 1.0) * (hasRoleSynergy ? 1.08 : 1.0),
    spdMult: hasHarmony ? 1.05 : 1.0,
    defMult: hasPair ? 1.05 : 1.0,
    hpMult: hasPair ? 1.08 : 1.0,
    critBonus: hasRoleSynergy ? 0.05 : 0,
  };
}

export function getEffectiveStat(monster, statName, synergy = null) {
  const runeKey = statName === "maxHp" ? "hp" : statName;
  const runes = getRuneModifiers(monster);
  const baked = Boolean(monster.runeStatsBaked);
  const base = (monster.stats[statName] ?? 0) + (baked ? 0 : runes.flat[runeKey] || 0);
  let mult = baked ? 1.0 : 1.0 + (runes.pct[runeKey] || 0);

  if (synergy) {
    if (statName === "atk") mult *= synergy.atkMult;
    if (statName === "spd") mult *= synergy.spdMult;
    if (statName === "def") mult *= synergy.defMult;
    if (statName === "maxHp" || statName === "hp") mult *= synergy.hpMult;
  }
  if (monster.enraged) {
    if (statName === "atk") mult *= 1.2;
    if (statName === "spd") mult *= 1.1;
  }
  for (const st of monster.statuses || []) {
    if (statName === "spd" && st.type === "SPD_DOWN") mult -= st.value;
    if (statName === "def" && st.type === "DEF_DOWN") mult -= st.value;
    if (statName === "atk" && st.type === "ATK_UP") mult += st.value;
  }
  return Math.max(1, base * Math.max(0.25, mult));
}

export function hasFrontlineGuard(defender, alliedTeam = []) {
  if ((defender.slot ?? 0) < 2) return false;
  return alliedTeam.some((ally) => ally && ally.stats.hp > 0 && (ally.slot ?? 0) < 2);
}

export function calculateDamage(attacker, defender, skill, rng = Math.random, attackerSynergy = null, defenderSynergy = null, defenderTeam = []) {
  const atkRunes = getRuneModifiers(attacker);
  const defRunes = getRuneModifiers(defender);
  const atk = getEffectiveStat(attacker, "atk", attackerSynergy);
  const def = getEffectiveStat(defender, "def", defenderSynergy);
  const skillPower = getEffectiveSkillPower(attacker, skill);
  const { multiplier: rpsMult, relation } = getRpsAdvantage(skill.element || attacker.element, defender.element);

  const mitigation = atk / (atk + def);
  const guardMult = hasFrontlineGuard(defender, defenderTeam) ? 0.9 : 1.0;
  const variance = 0.95 + rng() * 0.1;
  const critRate = Math.min(0.85, (attacker.stats.critRate || 0) + (attackerSynergy?.critBonus || 0) + atkRunes.pct.critRate);
  const isCrit = rng() < critRate;
  const critMult = isCrit ? (attacker.stats.critDmg || 1.5) + atkRunes.pct.critDmg : 1.0;

  let runeDmgMult = (1 + atkRunes.pct.bonusDmg) * (1 - Math.min(0.3, defRunes.pct.dmgReduction));
  let leechRatio = atkRunes.pct.lifesteal;
  let thornsRatio = defRunes.pct.thorns;
  let runeGaugeGain = 0;
  const runeProcs = [];

  for (const p of atkRunes.procs) {
    if (rng() >= (p.chance || 0)) continue;
    if (p.type === "RUNE_SURGE") { runeDmgMult *= 1 + (p.value || 0.15); runeProcs.push("RUNE_SURGE"); }
    else if (p.type === "RUNE_LEECH") { leechRatio += p.value || 0.1; runeProcs.push("RUNE_LEECH"); }
    else if (p.type === "RUNE_TEMPO") { runeGaugeGain += p.value || 110; runeProcs.push("RUNE_TEMPO"); }
  }
  for (const p of defRunes.procs) {
    if (rng() >= (p.chance || 0)) continue;
    if (p.type === "RUNE_WARD") { runeDmgMult *= 1 - Math.min(0.3, p.value || 0.15); runeProcs.push("RUNE_WARD"); }
    else if (p.type === "RUNE_THORNS") { thornsRatio += p.value || 0.12; runeProcs.push("RUNE_THORNS"); }
  }

  const finalDamage = Math.max(1, Math.round(COMBAT_DAMAGE_SCALE * skillPower * atk * mitigation * rpsMult * guardMult * critMult * runeDmgMult * variance));
  return {
    damage: finalDamage, isCrit, isGuarded: guardMult < 1.0,
    rpsRelation: relation, rpsBonusPercent: Math.round((rpsMult - 1) * 100),
    runeProcs,
    runeHeal: leechRatio > 0 ? Math.max(1, Math.round(finalDamage * leechRatio)) : 0,
    runeReflect: thornsRatio > 0 ? Math.max(1, Math.round(finalDamage * thornsRatio)) : 0,
    runeGaugeGain,
  };
}

export function calculateHeal(caster, skill, rng = Math.random, casterSynergy = null) {
  const atk = getEffectiveStat(caster, "atk", casterSynergy);
  const healMult = 1 + getRuneModifiers(caster).pct.healPct;
  return Math.max(1, Math.round(atk * getEffectiveSkillPower(caster, skill) * healMult * (0.95 + rng() * 0.1)));
}

export function advanceTurnOrder(combatants, synergiesBySide = {}) {
  const alive = combatants.filter((m) => m.stats.hp > 0);
  if (alive.length === 0) return null;
  let minTicks = Infinity;
  for (const m of alive) {
    const ticks = Math.max(0, ACTION_GAUGE_THRESHOLD - m.actionGauge) / getEffectiveStat(m, "spd", synergiesBySide[m.side]);
    if (ticks < minTicks) minTicks = ticks;
  }
  for (const m of alive) m.actionGauge += getEffectiveStat(m, "spd", synergiesBySide[m.side]) * minTicks;
  alive.sort((a, b) => b.actionGauge - a.actionGauge || b.stats.spd - a.stats.spd);
  alive[0].actionGauge = Math.max(0, alive[0].actionGauge - ACTION_GAUGE_THRESHOLD);
  return alive[0].uid;
}

export function previewTurnTimeline(combatants, count = 6, synergiesBySide = {}) {
  const clones = combatants.filter((m) => m.stats.hp > 0).map((m) => ({
    uid: m.uid, speciesId: m.speciesId, element: m.element, side: m.side, slot: m.slot, actionGauge: m.actionGauge,
    stats: { ...m.stats }, statuses: [...(m.statuses || [])],
    equippedRunes: m.equippedRunes, runes: m.runes, runeBonuses: m.runeBonuses, runeStatsBaked: m.runeStatsBaked,
  }));
  if (clones.length === 0) return [];
  const timeline = [];
  for (let i = 0; i < count; i++) {
    const nextUid = advanceTurnOrder(clones, synergiesBySide);
    if (!nextUid) break;
    const f = clones.find((c) => c.uid === nextUid);
    timeline.push({ uid: f.uid, speciesId: f.speciesId, element: f.element, side: f.side, slot: f.slot });
  }
  return timeline;
}

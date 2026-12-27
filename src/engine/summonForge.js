/**
 * Headless Summon & Monster Forge engine:
 * - Shard Summon (1x / 5x) with hard pity at 10 pulls (soft pity at 7+)
 * - Unlocks new species into the active roster on first pull, or banks spare copies for fodder training
 * - Monster-to-Monster Training & Star/Rank Ascension
 * Zero DOM or Canvas globals.
 */

import { MONSTER_SPECIES } from "../data/monsters.js";
import { autoSave, grantXpToMonster, recalculateMonsterStats, unlockSpeciesIntoRoster } from "./progression.js";

export const SUMMON_CONFIG = Object.freeze({
  singleCost: 30,
  multiCost: 135,
  multiCount: 5,
  pityThreshold: 10,
  softPityStart: 6,
  rareSoftStart: 2,
  rareHardCap: 4,
  epicSoftStart: 3,
  epicHardCap: 7,
  baseRates: Object.freeze({ COMMON: 0.48, RARE: 0.3, EPIC: 0.14, MYTHIC: 0.08 }),
  maxStars: 5,
  starStatBonusPct: 0.12,
});

const MYTHIC_POOL = ["garuda", "kaliya", "yali", "makara", "vajraketu", "nidhira", "vanaheimr_stag", "agnirok", "emberknight", "tidecaller", "sylvana", "magmaolith"];
const ALL_SPECIES = Object.keys(MONSTER_SPECIES);
const STANDARD_POOL = ALL_SPECIES.filter((id) => !MYTHIC_POOL.includes(id));

export function ensureSummonState(saveData) {
  if (!saveData) return saveData;
  if (!saveData.summonState || typeof saveData.summonState !== "object") {
    saveData.summonState = { pity: 0, rareDryPulls: 0, epicDryPulls: 0, mythicDryPulls: 0, totalPulls: 0 };
  }
  const s = saveData.summonState;
  s.pity = Math.max(0, s.pity || 0);
  s.mythicDryPulls = Math.max(s.pity, s.mythicDryPulls || 0);
  s.pity = s.mythicDryPulls;
  s.epicDryPulls = Math.max(0, s.epicDryPulls || 0);
  s.rareDryPulls = Math.max(0, s.rareDryPulls || 0);
  s.totalPulls = Math.max(0, s.totalPulls || 0);
  if (!Array.isArray(saveData.spareMonsters)) saveData.spareMonsters = [];
  if (Array.isArray(saveData.roster)) {
    for (const m of saveData.roster) m.stars = Math.max(1, Math.min(SUMMON_CONFIG.maxStars, m.stars || 1));
  }
  return saveData;
}

export function getDynamicSummonRates(summonState = {}) {
  const c = SUMMON_CONFIG;
  const dryR = Math.max(0, summonState.rareDryPulls || 0);
  const dryE = Math.max(0, summonState.epicDryPulls || 0);
  const dryM = Math.max(0, summonState.mythicDryPulls ?? summonState.pity ?? 0);
  if (dryM + 1 >= c.pityThreshold) return { COMMON: 0, RARE: 0, EPIC: 0, MYTHIC: 1 };
  const w = { ...c.baseRates };
  const take = (amt, order) => {
    let rem = amt;
    for (const k of order) {
      const d = Math.min(w[k], rem);
      w[k] -= d;
      rem -= d;
    }
    return amt - rem;
  };
  const mBoost = dryM + 1 >= c.softPityStart ? Math.min(0.6, (dryM + 2 - c.softPityStart) * 0.13) : 0;
  const eBoost = dryE + 1 >= c.epicSoftStart ? Math.min(0.35, (dryE + 2 - c.epicSoftStart) * 0.08) : 0;
  const rBoost = dryR + 1 >= c.rareSoftStart ? Math.min(0.4, (dryR + 2 - c.rareSoftStart) * 0.12) : 0;
  if (mBoost > 0) w.MYTHIC += take(mBoost, ["COMMON", "RARE", "EPIC"]);
  if (eBoost > 0) w.EPIC += take(eBoost, ["COMMON", "RARE"]);
  if (rBoost > 0) w.RARE += take(rBoost, ["COMMON"]);
  if (dryE + 1 >= c.epicHardCap) { w.EPIC += w.COMMON + w.RARE; w.COMMON = 0; w.RARE = 0; }
  else if (dryR + 1 >= c.rareHardCap && w.COMMON > 0) { w.RARE += w.COMMON; w.COMMON = 0; }
  const sum = w.COMMON + w.RARE + w.EPIC + w.MYTHIC || 1;
  return {
    COMMON: Number((w.COMMON / sum).toFixed(4)),
    RARE: Number((w.RARE / sum).toFixed(4)),
    EPIC: Number((w.EPIC / sum).toFixed(4)),
    MYTHIC: Number((w.MYTHIC / sum).toFixed(4)),
  };
}

export function getStarAscensionCost(currentStars = 1) {
  return 40 * Math.max(1, currentStars);
}

function bumpLowestSkillRank(monster) {
  if (!monster.skillRanks) monster.skillRanks = { basic: 1, medium: 1, advanced: 1, special: 1 };
  const keys = ["basic", "medium", "advanced"];
  keys.sort((a, b) => (monster.skillRanks[a] || 1) - (monster.skillRanks[b] || 1));
  const chosen = keys[0];
  monster.skillRanks[chosen] = (monster.skillRanks[chosen] || 1) + 1;
  if (chosen === "advanced") monster.skillRanks.special = monster.skillRanks.advanced;
  return { slot: chosen, newRank: monster.skillRanks[chosen] };
}

function rollSingleSummon(saveData, rng) {
  const s = saveData.summonState;
  const rates = getDynamicSummonRates(s);
  const nextPity = (s.mythicDryPulls || 0) + 1;
  s.totalPulls += 1;

  const roll = rng();
  let rarity = "COMMON";
  if (roll < rates.MYTHIC) rarity = "MYTHIC";
  else if (roll < rates.MYTHIC + rates.EPIC) rarity = "EPIC";
  else if (roll < rates.MYTHIC + rates.EPIC + rates.RARE) rarity = "RARE";

  let stars = 1;
  let tierLabel = "COMMON";
  let pool = STANDARD_POOL;
  if (rarity === "MYTHIC") {
    stars = 3;
    tierLabel = "MYTHIC";
    pool = MYTHIC_POOL;
    s.mythicDryPulls = 0;
    s.epicDryPulls = 0;
    s.rareDryPulls = 0;
  } else if (rarity === "EPIC") {
    stars = 2;
    tierLabel = "ELITE";
    pool = MYTHIC_POOL;
    s.mythicDryPulls = nextPity;
    s.epicDryPulls = 0;
    s.rareDryPulls = 0;
  } else if (rarity === "RARE") {
    stars = 2;
    tierLabel = "ELITE";
    pool = ALL_SPECIES;
    s.mythicDryPulls = nextPity;
    s.epicDryPulls += 1;
    s.rareDryPulls = 0;
  } else {
    s.mythicDryPulls = nextPity;
    s.epicDryPulls += 1;
    s.rareDryPulls += 1;
  }
  s.pity = s.mythicDryPulls;

  const speciesId = pool[Math.floor(rng() * pool.length) % pool.length];
  const spec = MONSTER_SPECIES[speciesId];
  return {
    uid: `spare_${speciesId}_${Math.floor(rng() * 1e7).toString(36)}`,
    speciesId: spec.id,
    name: spec.name,
    element: spec.element,
    category: spec.category,
    sprite: spec.sprite,
    stars,
    rarity,
    tierLabel,
    isPityHit: rarity === "MYTHIC" && nextPity >= SUMMON_CONFIG.pityThreshold,
  };
}

export function summonMonsters(saveData, count = 1, rng = Math.random) {
  ensureSummonState(saveData);
  const pulls = count >= SUMMON_CONFIG.multiCount ? SUMMON_CONFIG.multiCount : 1;
  const cost = pulls === SUMMON_CONFIG.multiCount ? SUMMON_CONFIG.multiCost : SUMMON_CONFIG.singleCost;
  if ((saveData.shards || 0) < cost) {
    return { ok: false, reason: "INSUFFICIENT_SHARDS", cost };
  }

  saveData.shards -= cost;
  const results = [];
  for (let i = 0; i < pulls; i++) {
    const spare = rollSingleSummon(saveData, rng);
    const unlockedRosterUnit = unlockSpeciesIntoRoster(saveData, spare.speciesId, 1);
    if (unlockedRosterUnit) {
      if ((spare.stars || 1) > (unlockedRosterUnit.stars || 1)) {
        unlockedRosterUnit.stars = Math.min(SUMMON_CONFIG.maxStars, spare.stars);
        recalculateMonsterStats(unlockedRosterUnit);
      }
      spare.isNewUnlock = true;
    } else {
      saveData.spareMonsters.push(spare);
    }
    results.push(spare);
  }
  autoSave(saveData);
  return {
    ok: true,
    cost,
    pulls,
    results,
    pity: saveData.summonState.pity,
    nextRates: getDynamicSummonRates(saveData.summonState),
  };
}

export function previewSacrificeGain(target, spare) {
  if (!target || !spare) return { xp: 0, bonusSkill: false, bonusStar: false, dustBonus: 0 };
  const exactDup = target.speciesId === spare.speciesId;
  const sameElem = target.element === spare.element;
  const baseXp = 220 * (spare.stars || 1);
  const xp = Math.round(baseXp * (exactDup ? 1.6 : sameElem ? 1.3 : 1.0));
  const bonusStar = exactDup && (target.stars || 1) < SUMMON_CONFIG.maxStars;
  const bonusSkill = exactDup || sameElem;
  const dustBonus = !bonusSkill ? 20 * (spare.stars || 1) : 10;
  return { xp, bonusSkill, bonusStar, dustBonus, exactDup, sameElem };
}

export function sacrificeMonsterForTraining(saveData, targetUid, spareUid) {
  ensureSummonState(saveData);
  const target = saveData.roster?.find((m) => m.uid === targetUid);
  const spareIdx = saveData.spareMonsters.findIndex((s) => s.uid === spareUid);
  if (!target || spareIdx === -1) return { ok: false, reason: "NOT_FOUND" };

  const spare = saveData.spareMonsters[spareIdx];
  const gain = previewSacrificeGain(target, spare);
  saveData.spareMonsters.splice(spareIdx, 1);

  const levelUp = grantXpToMonster(target, gain.xp);
  let skillUp = null;
  let starUp = false;
  if (gain.bonusSkill) skillUp = bumpLowestSkillRank(target);
  if (gain.bonusStar) {
    target.stars = Math.min(SUMMON_CONFIG.maxStars, (target.stars || 1) + 1);
    recalculateMonsterStats(target);
    starUp = true;
  }
  saveData.runeDust = (saveData.runeDust || 0) + gain.dustBonus;
  autoSave(saveData);

  return {
    ok: true,
    targetUid: target.uid,
    targetName: target.name,
    spareName: spare.name,
    xpGranted: gain.xp,
    levelUp,
    skillUp,
    starUp,
    newStars: target.stars || 1,
    dustBonus: gain.dustBonus,
  };
}

export function ascendMonsterStar(saveData, monsterUid) {
  ensureSummonState(saveData);
  const monster = saveData.roster?.find((m) => m.uid === monsterUid);
  if (!monster) return { ok: false, reason: "NOT_FOUND" };
  const currentStars = monster.stars || 1;
  if (currentStars >= SUMMON_CONFIG.maxStars) return { ok: false, reason: "MAX_STARS" };

  const cost = getStarAscensionCost(currentStars);
  if ((saveData.shards || 0) < cost) return { ok: false, reason: "INSUFFICIENT_SHARDS", cost };

  saveData.shards -= cost;
  monster.stars = currentStars + 1;
  recalculateMonsterStats(monster);
  const skillUp = bumpLowestSkillRank(monster);
  autoSave(saveData);
  return { ok: true, uid: monster.uid, name: monster.name, newStars: monster.stars, cost, skillUp, stats: { ...monster.stats } };
}

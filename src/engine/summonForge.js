/**
 * Headless Summon & Monster Forge engine:
 * - Shard Summon (1x / 5x) with hard pity at 10 pulls (soft pity at 7+)
 * - Unlocks new species into the active roster on first pull, or banks spare copies for fodder training
 * - Monster-to-Monster Training & Star/Rank Ascension
 * Zero DOM or Canvas globals.
 */

import { MONSTER_SPECIES } from "../data/monsters.js";
import { grantXpToMonster, recalculateMonsterStats, unlockSpeciesIntoRoster } from "./progression.js";

export const SUMMON_CONFIG = Object.freeze({
  singleCost: 30,
  multiCost: 135,
  multiCount: 5,
  pityThreshold: 10,
  softPityStart: 7,
  maxStars: 5,
  starStatBonusPct: 0.12,
});

const MYTHIC_POOL = ["garuda", "kaliya", "yali", "makara", "emberknight", "tidecaller", "sylvana", "magmaolith"];
const ALL_SPECIES = Object.keys(MONSTER_SPECIES);
const STANDARD_POOL = ALL_SPECIES.filter((id) => !MYTHIC_POOL.includes(id));

export function ensureSummonState(saveData) {
  if (!saveData) return saveData;
  if (!saveData.summonState || typeof saveData.summonState !== "object") {
    saveData.summonState = { pity: 0, totalPulls: 0 };
  }
  if (!Array.isArray(saveData.spareMonsters)) saveData.spareMonsters = [];
  if (Array.isArray(saveData.roster)) {
    for (const m of saveData.roster) m.stars = Math.max(1, Math.min(SUMMON_CONFIG.maxStars, m.stars || 1));
  }
  return saveData;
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
  saveData.summonState.pity += 1;
  saveData.summonState.totalPulls += 1;
  const pity = saveData.summonState.pity;
  const softBonus = pity >= SUMMON_CONFIG.softPityStart ? (pity - SUMMON_CONFIG.softPityStart + 1) * 0.14 : 0;
  const isPityMythic = pity >= SUMMON_CONFIG.pityThreshold || rng() < 0.12 + softBonus;

  let stars = 1;
  let tierLabel = "COMMON";
  let pool = STANDARD_POOL;
  if (isPityMythic) {
    stars = 3;
    tierLabel = "MYTHIC";
    pool = MYTHIC_POOL;
    saveData.summonState.pity = 0;
  } else if (rng() < 0.35) {
    stars = 2;
    tierLabel = "ELITE";
    pool = ALL_SPECIES;
  }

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
    tierLabel,
    isPityHit: isPityMythic && pity >= SUMMON_CONFIG.pityThreshold,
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
      spare.isNewUnlock = true;
    } else {
      saveData.spareMonsters.push(spare);
    }
    results.push(spare);
  }
  return { ok: true, cost, pulls, results, pity: saveData.summonState.pity };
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
  return { ok: true, uid: monster.uid, name: monster.name, newStars: monster.stars, cost, skillUp, stats: { ...monster.stats } };
}

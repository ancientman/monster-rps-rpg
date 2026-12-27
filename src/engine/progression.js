/**
 * Player profile, progressive monster/feature unlocks, 4-monster squad presets,
 * post-battle XP/level-up scaling, bench resonance, and LocalStorage auto-save.
 */

import { MONSTER_SPECIES, createMonsterInstance } from "../data/monsters.js";
import { QUESTS, MAX_TEAM_SIZE } from "../data/quests.js";
import { DUNGEON_RAIDS } from "../data/dungeons.js";
import {
  ensureRuneAndQuestState, rollBattleRuneDrop, forgeSacrificeRunes, equipRune, unequipRune,
  getMonsterRuneBonuses, applyRuneBonusesToUnit, recordMiniQuestProgress, claimMiniQuestReward, autoClaimCompletedMiniQuests,
} from "./runeForge.js";

export {
  ensureRuneAndQuestState, rollBattleRuneDrop, forgeSacrificeRunes, equipRune, unequipRune,
  getMonsterRuneBonuses, recordMiniQuestProgress, claimMiniQuestReward, autoClaimCompletedMiniQuests,
};

const STORAGE_KEY = "monster_rps_rpg_save_v1";

export const STARTER_SPECIES = Object.freeze(["ignisaur", "tidalfang", "floramoth"]);

export const PIECE_THRESHOLDS = Object.freeze({ unlock: 10, star2: 10, star3: 20, star4: 35, star5: 50 });

export const DROP_PITY_CONFIG = Object.freeze({
  rareSoftStart: 1, rareStep: 0.12, rareHardCap: 4,
  epicSoftStart: 2, epicStep: 0.08, epicHardCap: 8,
  mythicSoftStart: 5, mythicStep: 0.05, mythicHardCap: 15,
});

export const PROFILE_MILESTONES = Object.freeze([
  { id: "unlock_recruit_1", label: "Chapter 1-1 Clear", desc: "Unlock Coralisk, Pyroclaw & Thornbeast", questId: "q_1_1", species: ["coralisk", "pyroclaw", "thornbeast"] },
  { id: "unlock_recruit_2", label: "Chapter 2-1 Clear", desc: "Unlock Pyrehawk, Abysshell & Johnny Fever", questId: "q_2_1", species: ["pyrehawk", "abysshell", "johnny_fever"] },
  { id: "unlock_runes", label: "Chapter 2-1 / Lv.3", desc: "Unlock Rune Altar & Forge", minLevel: 3, questId: "q_2_1", feature: "RUNES" },
  { id: "unlock_recruit_3", label: "Chapter 3-1 Clear", desc: "Unlock Emberknight, Bramblegor, Tidecaller, Sylvana & Batla Varun", questId: "q_3_1", species: ["emberknight", "bramblegor", "tidecaller", "sylvana", "batla_varun"] },
  { id: "unlock_summon", label: "Chapter 3-1 / Lv.4", desc: "Unlock Summon & Fusion Altar", minLevel: 4, questId: "q_3_1", feature: "SUMMON" },
  { id: "unlock_recruit_4", label: "Chapter 4-3 Clear", desc: "Unlock Tidewing, Ferncrest & Pothro Ananya", questId: "q_4_3", species: ["tidewing", "ferncrest", "pothro_ananya"] },
  { id: "unlock_recruit_5", label: "Chapter 5-1 Clear", desc: "Unlock Mossolith, Magmaolith & Haklasur", questId: "q_5_1", species: ["mossolith", "magmaolith", "haklasur"] },
  { id: "unlock_recruit_6", label: "Chapter 6-1 Clear", desc: "Unlock Mythic Guardians (Yali, Makara, Garuda, Kaliya)", questId: "q_6_1", species: ["yali", "makara", "garuda", "kaliya"] },
  { id: "unlock_bolly_overlords", label: "Sanctum Mastery / Lv.8", desc: "Unlock Bollywood Overlords (Mogambo Rex, Kokila Matriarch, Gabbar Fiend, Shakaal Dread)", minLevel: 8, questId: "q_6_1", species: ["mogambo_rex", "kokila_matriarch", "gabbar_fiend", "shakaal_dread"] },
  { id: "unlock_raid_1", label: "RAID-1 Clear", desc: "Recruit Agnirok (Caldera Molten Behemoth)", questId: "raid_magma_leviathan", species: ["agnirok"] },
  { id: "unlock_raid_2", label: "RAID-2 Clear", desc: "Recruit Vanaheimr Stag (Worldtree Antler Warden)", questId: "raid_verdant_titan", species: ["vanaheimr_stag"] },
  { id: "unlock_raid_3", label: "RAID-3 Clear", desc: "Recruit Nidhira (Abyssal Jewel Serpent)", questId: "raid_celestial_naga", species: ["nidhira"] },
  { id: "unlock_raid_4", label: "RAID-4 Clear", desc: "Recruit Vajraketu (Thunderbanner Sovereign)", questId: "raid_vajraketu_storm", species: ["vajraketu"] },
]);

export const getXpForNextLevel = (level) => Math.round(100 * Math.pow(level, 1.35));
export const getPlayerXpForNextLevel = (level) => Math.round(120 * Math.pow(Math.max(1, level), 1.4));

function normalizeSkillSlot(slotType = "basic") {
  const s = String(slotType).toLowerCase();
  return s === "medium" ? "medium" : (s === "advanced" || s === "special") ? "advanced" : "basic";
}

function hydrateMonster(m) {
  const spec = MONSTER_SPECIES[m.speciesId] || {};
  const advRank = Math.max(1, m.skillRanks?.advanced || 1, m.skillRanks?.special || 1);
  m.category = m.category || spec.category || "ATTACK";
  m.title = m.title || spec.title || "";
  m.lore = m.lore || spec.lore || "";
  m.sprite = m.sprite || spec.sprite || "";
  m.basicSkillId = m.basicSkillId || spec.basicSkillId;
  m.mediumSkillId = m.mediumSkillId || spec.mediumSkillId;
  m.advancedSkillId = m.advancedSkillId || spec.advancedSkillId || m.specialSkillId;
  m.specialSkillId = m.specialSkillId || spec.specialSkillId || m.advancedSkillId;
  m.stars = Math.max(1, Math.min(5, m.stars || 1));
  m.skillRanks = {
    basic: Math.max(1, m.skillRanks?.basic || 1),
    medium: Math.max(1, m.skillRanks?.medium || 1),
    advanced: advRank,
    special: advRank,
  };
  return m;
}

export function ensurePlayerProfile(saveData) {
  if (!saveData) return saveData;
  if (!saveData.profile || typeof saveData.profile !== "object") {
    saveData.profile = {
      name: "Warden",
      title: "Fledgling Keeper",
      level: 1,
      xp: 0,
      battlesWon: 0,
      totalDamageDealt: 0,
      createdAt: new Date().toISOString(),
      lastSavedAt: new Date().toISOString(),
    };
  }
  saveData.profile.level = Math.max(1, saveData.profile.level || 1);
  saveData.profile.xp = Math.max(0, saveData.profile.xp || 0);
  saveData.profile.battlesWon = Math.max(0, saveData.profile.battlesWon || 0);
  if (!saveData.pieces || typeof saveData.pieces !== "object") saveData.pieces = {};
  if (typeof saveData.lastIdleClaimAt !== "number" || !Number.isFinite(saveData.lastIdleClaimAt)) saveData.lastIdleClaimAt = Date.now();
  if (!("activeIdleNodeId" in saveData)) saveData.activeIdleNodeId = null;
  if (!saveData.dropPity || typeof saveData.dropPity !== "object") {
    saveData.dropPity = { clearsSinceRare: 0, clearsSinceEpic: 0, clearsSinceMythic: 0, totalClears: 0 };
  }
  if (!Array.isArray(saveData.unlockedSpecies)) {
    const fromRoster = Array.isArray(saveData.roster) && saveData.roster.length
      ? saveData.roster.map((m) => m.speciesId)
      : [...STARTER_SPECIES];
    saveData.unlockedSpecies = [...new Set([...STARTER_SPECIES, ...fromRoster])];
  }
  if (!saveData.unlockedFeatures || typeof saveData.unlockedFeatures !== "object") {
    const cleared = new Set(saveData.completedQuests || []);
    const lv = saveData.profile.level;
    saveData.unlockedFeatures = {
      RUNES: true,
      SUMMON: cleared.has("q_3_1") || lv >= 4 || (saveData.spareMonsters || []).length > 0,
      RAIDS: cleared.has("q_3_1") || lv >= 4,
      BATCH_FARM: cleared.size > 0,
    };
  }
  return saveData;
}

function getWardenTitleForLevel(level) {
  if (level >= 12) return "Mythic Sovereign";
  if (level >= 8) return "Sanctum Champion";
  if (level >= 5) return "Elemental Tactician";
  if (level >= 3) return "Squad Warden";
  return "Fledgling Keeper";
}

export function grantPlayerProfileXp(saveData, xpAmount) {
  ensurePlayerProfile(saveData);
  const gain = Math.max(0, Math.round(xpAmount || 0));
  if (gain <= 0) return null;
  const p = saveData.profile;
  const oldLevel = p.level;
  p.xp += gain;
  while (p.xp >= getPlayerXpForNextLevel(p.level)) {
    p.xp -= getPlayerXpForNextLevel(p.level);
    p.level += 1;
  }
  if (p.level > oldLevel) {
    p.title = getWardenTitleForLevel(p.level);
    const newlyUnlocked = syncProfileUnlocks(saveData);
    return { oldLevel, newLevel: p.level, title: p.title, newlyUnlocked };
  }
  return null;
}

export function unlockSpeciesIntoRoster(saveData, speciesId, startLevel = 1) {
  ensurePlayerProfile(saveData);
  if (!MONSTER_SPECIES[speciesId]) return null;
  if (!saveData.unlockedSpecies.includes(speciesId)) {
    saveData.unlockedSpecies.push(speciesId);
  }
  const existing = saveData.roster.find((m) => m.speciesId === speciesId);
  if (existing) return null;
  const slot = saveData.roster.length % MAX_TEAM_SIZE;
  const inst = hydrateMonster(createMonsterInstance(speciesId, Math.max(1, startLevel), slot, `p_${speciesId}`));
  saveData.roster.push(inst);
  return inst;
}

export function syncProfileUnlocks(saveData) {
  ensurePlayerProfile(saveData);
  const cleared = new Set(saveData.completedQuests || []);
  const lv = saveData.profile.level;
  const unlocks = [];

  if (!saveData.unlockedFeatures.BATCH_FARM && cleared.size > 0) {
    saveData.unlockedFeatures.BATCH_FARM = true;
    unlocks.push({ type: "FEATURE", key: "BATCH_FARM", label: "x3 Auto-Farm Unlocked" });
  }
  if (!saveData.unlockedFeatures.RUNES && (cleared.has("q_2_1") || lv >= 3)) {
    saveData.unlockedFeatures.RUNES = true;
    unlocks.push({ type: "FEATURE", key: "RUNES", label: "Rune Altar & Forge Unlocked" });
  }
  if (!saveData.unlockedFeatures.SUMMON && (cleared.has("q_3_1") || lv >= 4)) {
    saveData.unlockedFeatures.SUMMON = true;
    saveData.unlockedFeatures.RAIDS = true;
    unlocks.push({ type: "FEATURE", key: "SUMMON", label: "Summon Altar & Dungeon Raids Unlocked" });
  }

  for (const ms of PROFILE_MILESTONES) {
    const met = (ms.questId && cleared.has(ms.questId)) || (ms.minLevel && lv >= ms.minLevel);
    if (!met || !Array.isArray(ms.species)) continue;
    const recruitLv = Math.max(1, Math.min(lv, 4));
    for (const spId of ms.species) {
      const added = unlockSpeciesIntoRoster(saveData, spId, recruitLv);
      if (added) unlocks.push({ type: "MONSTER", speciesId: spId, name: added.name });
    }
  }
  return unlocks;
}

export function getSkillRank(monster, slotType = "basic") {
  const key = normalizeSkillSlot(slotType);
  const ranks = monster?.skillRanks;
  if (!ranks) return 1;
  if (key === "advanced") return Math.max(1, ranks.advanced || 1, ranks.special || 1);
  return Math.max(1, ranks[key] || 1);
}

export const getSkillUpgradeCost = (rank = 1) => 25 * Math.max(1, rank);
export const getScaledSkillPower = (basePower, rank = 1) => Number((basePower * (1 + 0.1 * (Math.max(1, rank) - 1))).toFixed(3));

export function upgradeMonsterSkill(saveData, monsterUid, slotType = "basic") {
  const key = normalizeSkillSlot(slotType);
  const monster = saveData?.roster?.find((m) => m.uid === monsterUid);
  if (!monster) return { ok: false, reason: "NOT_FOUND" };

  hydrateMonster(monster);
  const currentRank = getSkillRank(monster, key);
  const cost = getSkillUpgradeCost(currentRank);
  if ((saveData.shards || 0) < cost) {
    return { ok: false, reason: "INSUFFICIENT_SHARDS", cost };
  }

  saveData.shards -= cost;
  monster.skillRanks[key] = currentRank + 1;
  if (key === "advanced") monster.skillRanks.special = monster.skillRanks.advanced;
  autoSave(saveData);
  return { ok: true, uid: monster.uid, slot: key, newRank: monster.skillRanks[key], cost };
}

export function getPiecesNeededForMonster(saveData, speciesId) {
  const existing = saveData?.roster?.find((m) => m.speciesId === speciesId);
  if (!existing) return PIECE_THRESHOLDS.unlock;
  const stars = Math.max(1, existing.stars || 1);
  if (stars >= 5) return 0;
  return stars === 1 ? PIECE_THRESHOLDS.star2 : stars === 2 ? PIECE_THRESHOLDS.star3 : stars === 3 ? PIECE_THRESHOLDS.star4 : PIECE_THRESHOLDS.star5;
}

export function awardMonsterPieces(saveData, speciesId, amount = 1) {
  ensurePlayerProfile(saveData);
  const spec = MONSTER_SPECIES[speciesId];
  const gain = Math.max(0, Math.round(amount || 0));
  if (!spec || gain <= 0) return null;
  saveData.pieces[speciesId] = (saveData.pieces[speciesId] || 0) + gain;
  const total = saveData.pieces[speciesId];
  const needed = getPiecesNeededForMonster(saveData, speciesId);
  return { speciesId, name: spec.name, sprite: spec.sprite, element: spec.element, amount: gain, total, needed, canRedeem: needed > 0 && total >= needed };
}

export function redeemMonsterPieces(saveData, speciesId) {
  ensurePlayerProfile(saveData);
  const needed = getPiecesNeededForMonster(saveData, speciesId);
  if (needed <= 0) return { ok: false, reason: "MAX_STARS" };
  const owned = saveData.pieces[speciesId] || 0;
  if (owned < needed) return { ok: false, reason: "INSUFFICIENT_PIECES", needed, owned };
  saveData.pieces[speciesId] = owned - needed;
  const existing = saveData.roster.find((m) => m.speciesId === speciesId);
  if (!existing) {
    const unlocked = unlockSpeciesIntoRoster(saveData, speciesId, 1);
    autoSave(saveData);
    return { ok: true, action: "UNLOCK", speciesId, monster: unlocked, newStars: unlocked?.stars || 1, spent: needed, remaining: saveData.pieces[speciesId] };
  }
  existing.stars = Math.min(5, (existing.stars || 1) + 1);
  recalculateMonsterStats(existing);
  autoSave(saveData);
  return { ok: true, action: "ASCEND", speciesId, monster: existing, newStars: existing.stars, spent: needed, remaining: saveData.pieces[speciesId] };
}

export function getDynamicRuneDropWeights(baseWeights = {}, dropPity = {}) {
  const c = DROP_PITY_CONFIG;
  const dryR = Math.max(0, dropPity.clearsSinceRare || 0);
  const dryE = Math.max(0, dropPity.clearsSinceEpic || 0);
  const dryM = Math.max(0, dropPity.clearsSinceMythic || 0);
  const w = {
    COMMON: Math.max(0, Number(baseWeights.COMMON ?? 0.55)),
    RARE: Math.max(0, Number(baseWeights.RARE ?? 0.35)),
    EPIC: Math.max(0, Number(baseWeights.EPIC ?? 0.08)),
    MYTHIC: Math.max(0, Number(baseWeights.MYTHIC ?? 0.02)),
  };
  if (dryM >= c.mythicHardCap) return { COMMON: 0, RARE: 0, EPIC: 0, MYTHIC: 1 };
  const shiftFromLower = (amt, targets) => {
    let rem = amt;
    for (const k of targets) {
      const take = Math.min(w[k], rem);
      w[k] -= take;
      rem -= take;
    }
    return amt - rem;
  };
  const mBoost = dryM >= c.mythicSoftStart ? Math.min(0.35, (dryM - c.mythicSoftStart + 1) * c.mythicStep) : 0;
  const eBoost = dryE >= c.epicSoftStart ? Math.min(0.4, (dryE - c.epicSoftStart + 1) * c.epicStep) : 0;
  const rBoost = dryR >= c.rareSoftStart ? Math.min(0.45, (dryR - c.rareSoftStart + 1) * c.rareStep) : 0;
  if (mBoost > 0) w.MYTHIC += shiftFromLower(mBoost, ["COMMON", "RARE", "EPIC"]);
  if (eBoost > 0) w.EPIC += shiftFromLower(eBoost, ["COMMON", "RARE"]);
  if (rBoost > 0) w.RARE += shiftFromLower(rBoost, ["COMMON"]);
  if (dryE >= c.epicHardCap) { w.EPIC += w.COMMON + w.RARE; w.COMMON = 0; w.RARE = 0; }
  else if (dryR >= c.rareHardCap && w.COMMON > 0) { w.RARE += w.COMMON; w.COMMON = 0; }
  const sum = w.COMMON + w.RARE + w.EPIC + w.MYTHIC || 1;
  return {
    COMMON: Number((w.COMMON / sum).toFixed(4)),
    RARE: Number((w.RARE / sum).toFixed(4)),
    EPIC: Number((w.EPIC / sum).toFixed(4)),
    MYTHIC: Number((w.MYTHIC / sum).toFixed(4)),
  };
}

export function rollDynamicBattleRuneDrops(saveData, quest, rng = Math.random) {
  ensurePlayerProfile(saveData);
  const baseTable = quest?.runeDropTable || {
    guaranteedDrops: 1, bonusDropChance: 0.2,
    rarityWeights: { COMMON: 0.55, RARE: 0.33, EPIC: 0.1, MYTHIC: 0.02 },
    classWeights: { PYRO_FURY: 0.12, TIDE_AEGIS: 0.12, VERDANT_WARD: 0.12, CRIT_EDGE: 0.1, SWIFT_RUNE: 0.1, VAJRA_SIGIL: 0.09, SUDARSHANA_CHAKRA: 0.09, AGNI_KUND: 0.08, KALPA_LOTUS: 0.08, NAGA_KAVACH: 0.08 },
  };
  const effectiveRarityWeights = getDynamicRuneDropWeights(baseTable.rarityWeights, saveData.dropPity);
  const tunedQuest = {
    ...quest,
    runeDropTable: { ...baseTable, guaranteedDrops: Math.max(1, baseTable.guaranteedDrops || 1), rarityWeights: effectiveRarityWeights },
  };
  const drop = rollBattleRuneDrop(tunedQuest, rng);
  const runes = Array.isArray(drop.runes) && drop.runes.length ? drop.runes : (drop.dropped && drop.rune ? [drop.rune] : []);
  const hitMythic = runes.some((r) => r.rarity === "MYTHIC");
  const hitEpic = hitMythic || runes.some((r) => r.rarity === "EPIC");
  const hitRare = hitEpic || runes.some((r) => r.rarity === "RARE");
  const p = saveData.dropPity;
  p.totalClears += 1;
  p.clearsSinceMythic = hitMythic ? 0 : p.clearsSinceMythic + 1;
  p.clearsSinceEpic = hitEpic ? 0 : p.clearsSinceEpic + 1;
  p.clearsSinceRare = hitRare ? 0 : p.clearsSinceRare + 1;
  const dustEarned = Math.max(drop.dustEarned || 0, quest?.rewards?.runeDust || 16);
  return { dustEarned, runes, effectiveRarityWeights, pityState: { ...p } };
}

function rollMonsterPieceDrop(saveData, quest, rng = Math.random) {
  const cfg = quest?.pieceDrops;
  const waveSpecies = (quest?.waves || []).flat().map((e) => e.speciesId).filter((id) => Boolean(MONSTER_SPECIES[id]));
  const pool = cfg?.pool?.length ? cfg.pool : (waveSpecies.length ? [...new Set(waveSpecies)] : [...STARTER_SPECIES]);
  const min = cfg?.min ?? 2;
  const max = cfg?.max ?? 4;
  const chosenId = (cfg?.bossSpeciesId && rng() < (cfg.bossChance ?? 0.7))
    ? cfg.bossSpeciesId
    : pool[Math.floor(rng() * pool.length) % pool.length];
  const qty = min + Math.floor(rng() * Math.max(1, max - min + 1));
  return awardMonsterPieces(saveData, chosenId, qty);
}

export function grantXpToMonster(monster, xpAmount) {
  if (!monster) return null;
  const gain = Math.max(0, Math.round(xpAmount || 0));
  if (gain <= 0) return null;
  const oldLevel = monster.level;
  monster.xp += gain;
  while (monster.xp >= getXpForNextLevel(monster.level)) {
    monster.xp -= getXpForNextLevel(monster.level);
    monster.level += 1;
  }
  if (monster.level > oldLevel) {
    recalculateMonsterStats(monster);
    return {
      uid: monster.uid,
      name: monster.name,
      oldLevel,
      newLevel: monster.level,
      stats: { ...monster.stats },
    };
  }
  return null;
}

export function applyQuestRewardsWithBench(saveData, questOrId, deployedUids = [], survivingUids = deployedUids, rng = Math.random) {
  ensurePlayerProfile(saveData);
  ensureRuneAndQuestState(saveData);
  const quest = typeof questOrId === "string"
    ? QUESTS.find((q) => q.id === questOrId) || DUNGEON_RAIDS.find((r) => r.id === questOrId) || { id: questOrId, rewards: { xp: 0, shards: 0 } }
    : questOrId;
  const mult = quest?.xpMultiplier || 1;
  const baseShare = Math.round(((quest?.rewards?.xp || 0) * mult) / Math.max(1, deployedUids.length));
  const survivorXp = Math.round(baseShare * 1.15);
  const benchShare = Math.round(baseShare * 0.25);
  const isRepeat = Boolean(quest?.id && saveData.completedQuests.includes(quest.id));
  const rawShards = quest?.rewards?.shards || 0;
  const repeatFactor = quest?.mode === "XP_FARM" ? 0.75 : 0.5;
  const shardsEarned = rawShards <= 0 ? 0 : isRepeat ? Math.max(1, Math.round(rawShards * repeatFactor)) : rawShards;
  const levelUps = [];

  saveData.shards = (saveData.shards || 0) + shardsEarned;
  saveData.profile.battlesWon += 1;
  if (quest?.id && !saveData.completedQuests.includes(quest.id)) saveData.completedQuests.push(quest.id);

  const playerXpEarned = Math.max(25, Math.round((quest?.rewards?.xp || 80) * (isRepeat ? 0.45 : 0.85)));
  const profileLevelUp = grantPlayerProfileXp(saveData, playerXpEarned);
  const newUnlocks = syncProfileUnlocks(saveData);
  if (profileLevelUp?.newlyUnlocked?.length) {
    for (const u of profileLevelUp.newlyUnlocked) {
      if (!newUnlocks.some((x) => x.label === u.label && x.speciesId === u.speciesId)) newUnlocks.push(u);
    }
  }

  const drop = rollDynamicBattleRuneDrops(saveData, quest, rng);
  saveData.runeDust = (saveData.runeDust || 0) + drop.dustEarned;
  const droppedList = drop.runes;
  for (const r of droppedList) saveData.runes.push(r);

  const pieceDrop = rollMonsterPieceDrop(saveData, quest, rng);
  const pieceDrops = pieceDrop ? [pieceDrop] : [];

  const deployedSet = new Set(deployedUids);
  const survivingSet = new Set(survivingUids);
  for (const m of saveData.roster) {
    const isDeployed = deployedSet.has(m.uid);
    const up = grantXpToMonster(m, isDeployed ? (survivingSet.has(m.uid) ? survivorXp : baseShare) : benchShare);
    if (up) levelUps.push({ ...up, isBench: !isDeployed });
  }

  const drops = [
    { type: "XP", label: "Squad XP", amount: survivorXp, benchAmount: benchShare, playerXp: playerXpEarned, icon: "⭐", rarity: "COMMON" },
    ...(shardsEarned > 0 ? [{ type: "SHARDS", label: "Shards", amount: shardsEarned, icon: "✦", rarity: "RARE" }] : []),
    ...(drop.dustEarned > 0 ? [{ type: "RUNE_DUST", label: "Rune Dust", amount: drop.dustEarned, icon: "✧", rarity: "COMMON" }] : []),
    ...droppedList.map((r) => ({ type: "RUNE", label: r.name, rarity: r.rarity, classId: r.classId, icon: r.icon, color: r.color, rune: r })),
    ...pieceDrops.map((pd) => ({ type: "PIECE", speciesId: pd.speciesId, label: `${pd.name} Pieces`, amount: pd.amount, total: pd.total, needed: pd.needed, canRedeem: pd.canRedeem, sprite: pd.sprite, icon: "🧩", rarity: pd.needed >= 20 ? "EPIC" : "RARE" })),
  ];

  autoSave(saveData);

  return {
    xpPerMonster: baseShare,
    survivorXp,
    benchShare,
    shardsEarned,
    dustEarned: drop.dustEarned,
    runeDrop: droppedList[0] || null,
    runeDrops: droppedList,
    pieceDrops,
    drops,
    dropPityState: drop.pityState,
    effectiveRuneWeights: drop.effectiveRarityWeights,
    isRepeat,
    levelUps,
    playerXpEarned,
    profileLevelUp,
    newUnlocks,
  };
}

export function spendShardsForXp(saveData, monsterUid, shardCost = 20, xpGrant = 180) {
  if ((saveData.shards || 0) < shardCost) {
    return { ok: false, reason: "INSUFFICIENT_SHARDS", cost: shardCost };
  }
  const monster = saveData.roster.find((m) => m.uid === monsterUid);
  if (!monster) return { ok: false, reason: "NOT_FOUND" };

  saveData.shards -= shardCost;
  const levelUp = grantXpToMonster(monster, xpGrant);
  grantPlayerProfileXp(saveData, 10);
  autoSave(saveData);
  return { ok: true, uid: monster.uid, xpGrant, levelUp, cost: shardCost };
}

function createStarterCommonRunes() {
  const mk = (classWeights, seed) => {
    const res = rollBattleRuneDrop({
      runeDropTable: { guaranteedDrops: 1, bonusDropChance: 0, rarityWeights: { COMMON: 1, RARE: 0, EPIC: 0, MYTHIC: 0 }, classWeights },
    }, () => seed);
    return res.runes?.[0] || res.rune || null;
  };
  return [mk({ PYRO_FURY: 1 }, 0.11), mk({ TIDE_AEGIS: 1 }, 0.27)].filter(Boolean);
}

/**
 * Fresh starter profile: Warden Lv.1, 3 starter monsters (Ignisaur, Tidalfang, Floramoth),
 * 2 Common Runes, 40 Shards, and progressive chapter/piece unlocks.
 */
export function createDefaultSaveData() {
  const roster = [
    createMonsterInstance("ignisaur", 1, 0, "p_ignisaur"),
    createMonsterInstance("tidalfang", 1, 1, "p_tidalfang"),
    createMonsterInstance("floramoth", 1, 2, "p_floramoth"),
  ].map(hydrateMonster);

  return ensurePlayerProfile(ensureRuneAndQuestState({
    version: 3,
    profile: {
      name: "Warden",
      title: "Fledgling Keeper",
      level: 1,
      xp: 0,
      battlesWon: 0,
      totalDamageDealt: 0,
      createdAt: new Date().toISOString(),
      lastSavedAt: new Date().toISOString(),
    },
    unlockedSpecies: [...STARTER_SPECIES],
    unlockedFeatures: {
      RUNES: true,
      SUMMON: false,
      RAIDS: false,
      BATCH_FARM: false,
    },
    shards: 40,
    runeDust: 40,
    runes: createStarterCommonRunes(),
    pieces: {},
    lastIdleClaimAt: Date.now(),
    activeIdleNodeId: null,
    dropPity: { clearsSinceRare: 0, clearsSinceEpic: 0, clearsSinceMythic: 0, totalClears: 0 },
    completedQuests: [],
    summonState: { pity: 0, rareDryPulls: 0, epicDryPulls: 0, mythicDryPulls: 0, totalPulls: 0 },
    spareMonsters: [],
    roster,
    activePresetIndex: 0,
    squadPresets: [
      { name: "Starter Vanguard", slots: ["p_ignisaur", "p_tidalfang", "p_floramoth", null] },
      { name: "Squad II", slots: ["p_ignisaur", "p_tidalfang", "p_floramoth", null] },
      { name: "Squad III", slots: ["p_ignisaur", "p_tidalfang", "p_floramoth", null] },
      { name: "Squad IV", slots: ["p_ignisaur", "p_tidalfang", "p_floramoth", null] },
    ],
  }));
}

export function getDeployedSquad(saveData, presetIndex = saveData.activePresetIndex) {
  ensurePlayerProfile(saveData);
  ensureRuneAndQuestState(saveData);
  const preset = saveData.squadPresets[presetIndex] || saveData.squadPresets[0];
  const squad = [];
  for (let slot = 0; slot < MAX_TEAM_SIZE; slot++) {
    const monster = saveData.roster.find((m) => m.uid === preset.slots[slot]);
    if (monster) {
      hydrateMonster(monster);
      squad.push(applyRuneBonusesToUnit({
        ...monster,
        slot,
        skillRanks: { ...monster.skillRanks },
        stats: { ...monster.stats, hp: monster.stats.maxHp },
        statuses: [],
      }, saveData.runes));
    }
  }
  return squad;
}

export function assignSquadSlot(saveData, presetIndex, slot, monsterUid) {
  if (slot < 0 || slot >= MAX_TEAM_SIZE) return;
  const preset = saveData.squadPresets[presetIndex];
  if (!preset) return;

  const existingIdx = preset.slots.indexOf(monsterUid);
  if (existingIdx !== -1) {
    preset.slots[existingIdx] = preset.slots[slot] || null;
  }
  preset.slots[slot] = monsterUid;
  autoSave(saveData);
}

export function applyQuestRewards(saveData, questId, deployedUids, rewards) {
  const shareCount = Math.max(1, deployedUids.length);
  const xpPerMonster = Math.round((rewards.xp || 0) / shareCount);
  const levelUps = [];

  saveData.shards = (saveData.shards || 0) + (rewards.shards || 0);
  if (questId && !saveData.completedQuests.includes(questId)) {
    saveData.completedQuests.push(questId);
  }

  for (const uid of deployedUids) {
    const monster = saveData.roster.find((m) => m.uid === uid);
    if (!monster) continue;
    const up = grantXpToMonster(monster, xpPerMonster);
    if (up) levelUps.push(up);
  }

  return { xpPerMonster, shardsEarned: rewards.shards || 0, levelUps };
}

export function recalculateMonsterStats(monster) {
  const spec = MONSTER_SPECIES[monster.speciesId];
  if (!spec) return;
  const lvlOffset = Math.max(0, monster.level - 1);
  const starMult = 1 + 0.12 * Math.max(0, (monster.stars || 1) - 1);

  monster.stats.maxHp = Math.round((spec.baseStats.maxHp + spec.growth.maxHp * lvlOffset) * starMult);
  monster.stats.hp = monster.stats.maxHp;
  monster.stats.atk = Math.round((spec.baseStats.atk + spec.growth.atk * lvlOffset) * starMult);
  monster.stats.def = Math.round((spec.baseStats.def + spec.growth.def * lvlOffset) * starMult);
  monster.stats.spd = Math.round((spec.baseStats.spd + spec.growth.spd * lvlOffset) * starMult);
}

export const AUTO_BACKUP_KEY = "monster_dhamasha_auto_backup_v1";
const AUTO_BACKUP_INTERVAL_MS = 5 * 60 * 1000;

let _activeSaveRef = null;
let _lifecycleBound = false;
let _backupTimerId = null;
let _lastBackupMs = 0;
let _lastMilestoneSig = "";
const _seededStorages = new WeakSet();

function getMilestoneSignature(saveData) {
  const wins = saveData?.profile?.battlesWon || 0;
  const pulls = saveData?.summonState?.totalPulls || 0;
  const runes = saveData?.runes?.length || 0;
  const cleared = saveData?.completedQuests?.length || 0;
  return `${wins}|${pulls}|${runes}|${cleared}`;
}

export function writeAutoBackupSnapshot(saveData, reason = "periodic", storage = globalThis.localStorage) {
  if (!saveData || !storage) return null;
  try {
    const savedAt = new Date().toISOString();
    const payload = {
      version: 1,
      savedAt,
      reason,
      level: saveData.profile?.level || 1,
      rosterCount: saveData.roster?.length || 0,
      battlesWon: saveData.profile?.battlesWon || 0,
      data: saveData,
    };
    storage.setItem(AUTO_BACKUP_KEY, JSON.stringify(payload));
    _lastBackupMs = Date.now();
    _lastMilestoneSig = getMilestoneSignature(saveData);
    return { ok: true, savedAt, reason };
  } catch {
    return null;
  }
}

export function getAutoBackupMeta(storage = globalThis.localStorage) {
  if (!storage) return { exists: false };
  try {
    const raw = storage.getItem(AUTO_BACKUP_KEY);
    if (!raw) return { exists: false };
    const snap = JSON.parse(raw);
    if (!snap?.data || !Array.isArray(snap.data.roster)) return { exists: false };
    return {
      exists: true,
      savedAt: snap.savedAt || snap.data.profile?.lastSavedAt || null,
      reason: snap.reason || "auto",
      level: snap.level || snap.data.profile?.level || 1,
      rosterCount: snap.rosterCount || snap.data.roster.length,
      battlesWon: snap.battlesWon || snap.data.profile?.battlesWon || 0,
    };
  } catch {
    return { exists: false };
  }
}

export function restoreAutoBackupInPlace(targetSave, storage = globalThis.localStorage) {
  if (!targetSave || !storage) return { ok: false, error: "Auto-backup storage unavailable." };
  try {
    const raw = storage.getItem(AUTO_BACKUP_KEY);
    if (!raw) return { ok: false, error: "No auto-backup snapshot saved yet." };
    const snap = JSON.parse(raw);
    if (!snap?.data || !Array.isArray(snap.data.roster) || !Array.isArray(snap.data.squadPresets)) {
      return { ok: false, error: "Auto-backup snapshot is invalid." };
    }
    replaceSaveDataInPlace(targetSave, snap.data, storage);
    return {
      ok: true,
      savedAt: snap.savedAt || null,
      reason: snap.reason || "auto",
      level: targetSave.profile?.level || 1,
      rosterCount: targetSave.roster.length,
    };
  } catch {
    return { ok: false, error: "Failed to restore auto-backup snapshot." };
  }
}

function maybeWriteMilestoneOrPeriodicBackup(saveData, storage) {
  if (!saveData || !storage) return;
  const sig = getMilestoneSignature(saveData);
  const now = Date.now();
  if (!_lastMilestoneSig) {
    _lastMilestoneSig = sig;
    if (!storage.getItem(AUTO_BACKUP_KEY)) writeAutoBackupSnapshot(saveData, "initial", storage);
    return;
  }
  if (sig !== _lastMilestoneSig) {
    const [pw, pp, pr] = _lastMilestoneSig.split("|").map(Number);
    const [cw, cp, cr] = sig.split("|").map(Number);
    const reason = cw > pw ? "battle_win" : cp > pp ? "summon" : cr !== pr ? "rune_forge" : "milestone";
    writeAutoBackupSnapshot(saveData, reason, storage);
  } else if (now - _lastBackupMs >= AUTO_BACKUP_INTERVAL_MS) {
    writeAutoBackupSnapshot(saveData, "periodic", storage);
  }
}

export function saveGame(saveData, storage = globalThis.localStorage, { force = false } = {}) {
  if (!saveData) return;
  _activeSaveRef = saveData;
  if (!storage) return;
  if (!force && _seededStorages.has(storage) && storage.getItem(STORAGE_KEY) === null) return;
  ensurePlayerProfile(saveData);
  saveData.profile.lastSavedAt = new Date().toISOString();
  storage.setItem(STORAGE_KEY, JSON.stringify(saveData));
  _seededStorages.add(storage);
  maybeWriteMilestoneOrPeriodicBackup(saveData, storage);
}

export function autoSave(saveData, storage = globalThis.localStorage) {
  if (!saveData) return;
  _activeSaveRef = saveData;
  if (storage) saveGame(saveData, storage);
}

export function registerAutoSaveLifecycle(getSaveData = () => _activeSaveRef, host = globalThis, storage = globalThis.localStorage) {
  if (_lifecycleBound || typeof host?.addEventListener !== "function") return false;
  const flush = () => {
    const data = typeof getSaveData === "function" ? getSaveData() : _activeSaveRef;
    if (data && storage) saveGame(data, storage);
  };
  host.addEventListener("pagehide", flush);
  host.addEventListener("beforeunload", flush);
  if (!_backupTimerId && typeof host.setInterval === "function") {
    _backupTimerId = host.setInterval(() => {
      const data = typeof getSaveData === "function" ? getSaveData() : _activeSaveRef;
      if (data && storage && storage.getItem(STORAGE_KEY) !== null) {
        writeAutoBackupSnapshot(data, "periodic", storage);
      }
    }, AUTO_BACKUP_INTERVAL_MS);
  }
  _lifecycleBound = true;
  return true;
}

export function replaceSaveDataInPlace(targetSave, incomingSave, storage = globalThis.localStorage) {
  if (!targetSave || !incomingSave || typeof incomingSave !== "object") return false;
  const copy = JSON.parse(JSON.stringify(incomingSave));
  if (Array.isArray(copy.roster)) {
    for (const m of copy.roster) hydrateMonster(m);
  }
  if (!copy.summonState) copy.summonState = { pity: 0, rareDryPulls: 0, epicDryPulls: 0, mythicDryPulls: 0, totalPulls: 0 };
  if (!Array.isArray(copy.spareMonsters)) copy.spareMonsters = [];
  ensurePlayerProfile(copy);
  ensureRuneAndQuestState(copy);
  syncProfileUnlocks(copy);
  for (const k of Object.keys(targetSave)) delete targetSave[k];
  Object.assign(targetSave, copy);
  saveGame(targetSave, storage, { force: true });
  return true;
}

export function loadGame(storage = globalThis.localStorage) {
  if (!storage) {
    const fresh = createDefaultSaveData();
    _activeSaveRef = fresh;
    return fresh;
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultSaveData();
      saveGame(fresh, storage, { force: true });
      registerAutoSaveLifecycle(() => _activeSaveRef, globalThis, storage);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.roster)) {
      for (const m of parsed.roster) hydrateMonster(m);
    }
    if (!parsed.summonState) parsed.summonState = { pity: 0, rareDryPulls: 0, epicDryPulls: 0, mythicDryPulls: 0, totalPulls: 0 };
    if (!Array.isArray(parsed.spareMonsters)) parsed.spareMonsters = [];
    ensurePlayerProfile(parsed);
    ensureRuneAndQuestState(parsed);
    syncProfileUnlocks(parsed);
    _activeSaveRef = parsed;
    _seededStorages.add(storage);
    registerAutoSaveLifecycle(() => _activeSaveRef, globalThis, storage);
    return parsed;
  } catch {
    const fallback = createDefaultSaveData();
    _activeSaveRef = fallback;
    return fallback;
  }
}

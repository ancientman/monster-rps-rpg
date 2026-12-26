/**
 * Headless Rune Forge, Equipment, Raid Drop Roll, and Mini-Quest Progression Engine.
 * Strictly zero DOM, Window, or Canvas globals.
 */
import {
  RUNE_CLASSES, RUNE_CLASS_IDS, RUNE_RARITIES, RUNE_RARITY_ORDER,
  RUNE_FORGE_CONFIG, RUNE_DROP_TABLES, MAX_RUNE_SLOTS,
} from "../data/runes.js";
import { MINI_QUESTS } from "../data/miniQuests.js";

const LEGACY_CLASS_MAP = Object.freeze({
  IRON_BASTION: "TIDE_AEGIS", AEGIS_WARD: "TIDE_AEGIS",
  VERDANT_BLOOM: "VERDANT_WARD", VITAL_BLOOM: "VERDANT_WARD",
  APEX_STRIKE: "CRIT_EDGE", EMBER_FURY: "PYRO_FURY",
  GALE_SWIFT: "SWIFT_RUNE", ARCANE_FOCUS: "SWIFT_RUNE",
});

function pickWeighted(weights, rng = Math.random) {
  const entries = Object.entries(weights || {}).filter(([, w]) => w > 0);
  if (!entries.length) return null;
  let roll = rng() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of entries) if ((roll -= w) <= 0) return k;
  return entries[entries.length - 1][0];
}

function splitAndScaleStats(baseStats, mult) {
  const stats = {};
  const flatStats = {};
  for (const [k, v] of Object.entries(baseStats || {})) {
    if (typeof v !== "number") continue;
    if (k.endsWith("Flat")) flatStats[k] = Math.round(v * mult);
    else stats[k] = Number((v * mult).toFixed(3));
  }
  return { stats, flatStats };
}

export function formatRuneStatsSummary(stats = {}, flatStats = {}) {
  const p = [];
  if (stats.atkPct) p.push(`ATK +${Math.round(stats.atkPct * 100)}%`);
  if (flatStats.atkFlat) p.push(`+${flatStats.atkFlat} ATK`);
  if (stats.defPct) p.push(`DEF +${Math.round(stats.defPct * 100)}%`);
  if (flatStats.defFlat) p.push(`+${flatStats.defFlat} DEF`);
  if (stats.hpPct) p.push(`HP +${Math.round(stats.hpPct * 100)}%`);
  if (flatStats.hpFlat) p.push(`+${flatStats.hpFlat} HP`);
  if (stats.spdPct) p.push(`SPD +${Math.round(stats.spdPct * 100)}%`);
  if (flatStats.spdFlat) p.push(`+${flatStats.spdFlat} SPD`);
  if (stats.critRate) p.push(`CRIT +${Math.round(stats.critRate * 100)}%`);
  if (stats.critDmg) p.push(`CDMG +${Math.round(stats.critDmg * 100)}%`);
  if (stats.statusChance) p.push(`PROC +${Math.round(stats.statusChance * 100)}%`);
  if (stats.healPct) p.push(`HEAL +${Math.round(stats.healPct * 100)}%`);
  if (stats.dmgReduction) p.push(`MIT +${Math.round(stats.dmgReduction * 100)}%`);
  return p.slice(0, 3).join(" · ") || "Stat Boost";
}

export function createRune(classId = "PYRO_FURY", rarity = "COMMON", rng = Math.random) {
  const normClass = RUNE_CLASSES[classId] ? classId : LEGACY_CLASS_MAP[classId] || RUNE_CLASS_IDS[0];
  const cls = RUNE_CLASSES[normClass];
  const rar = RUNE_RARITIES[rarity] || RUNE_RARITIES.COMMON;
  const { stats, flatStats } = splitAndScaleStats(cls.baseStats, rar.mult);
  return {
    uid: `rune_${Date.now().toString(36)}_${Math.floor(rng() * 1e6).toString(36)}`,
    classId: cls.id, runeClass: cls.id, rarity: rar.id,
    name: `${rar.name} ${cls.name}`, icon: cls.icon, color: rar.color,
    synergyTag: cls.synergyTag, element: cls.element,
    stats, flatStats, summary: formatRuneStatsSummary(stats, flatStats), equippedBy: null,
  };
}

function hydrateRune(r) {
  const rawClass = r.classId || r.runeClass || r.classKey || r.type;
  const cls = RUNE_CLASSES[rawClass] || RUNE_CLASSES[LEGACY_CLASS_MAP[rawClass]] || RUNE_CLASSES[RUNE_CLASS_IDS[0]];
  const rar = RUNE_RARITIES[r.rarity] || RUNE_RARITIES.COMMON;
  const { stats, flatStats } = splitAndScaleStats(cls.baseStats, rar.mult);
  Object.assign(r, {
    classId: cls.id, runeClass: cls.id, rarity: rar.id,
    name: `${rar.name} ${cls.name}`, icon: cls.icon, color: rar.color,
    synergyTag: cls.synergyTag, element: cls.element,
    stats, flatStats, summary: formatRuneStatsSummary(stats, flatStats),
  });
  return r;
}

function syncMiniQuestStores(saveData) {
  const validIds = new Set(MINI_QUESTS.map((q) => q.id));
  const legacy = saveData.miniQuestState || {};
  const cur = saveData.miniQuests || {};
  const progress = { ...(legacy.progress || {}), ...(cur.progress || {}) };
  const rawClaimed = [
    ...(Array.isArray(legacy.claimed) ? legacy.claimed : []),
    ...(Array.isArray(legacy.claimedIds) ? legacy.claimedIds : []),
    ...(Array.isArray(cur.claimed) ? cur.claimed : []),
    ...(Array.isArray(cur.claimedIds) ? cur.claimedIds : []),
  ];
  const claimed = [...new Set(rawClaimed.filter((id) => validIds.has(id)))];
  saveData.miniQuests = { progress, claimed, claimedIds: claimed };
  saveData.miniQuestState = saveData.miniQuests;
}

export function ensureRuneAndQuestState(saveData) {
  if (!saveData || typeof saveData !== "object") return saveData;
  if (typeof saveData.runeDust !== "number") saveData.runeDust = 120;
  if (!Array.isArray(saveData.runes)) saveData.runes = [];
  if (saveData.runes.length === 0) {
    saveData.runes.push(
      createRune("PYRO_FURY", "COMMON", () => 0.11),
      createRune("TIDE_AEGIS", "COMMON", () => 0.22),
      createRune("VERDANT_WARD", "RARE", () => 0.33),
    );
  } else {
    for (const r of saveData.runes) hydrateRune(r);
  }

  const validUids = new Set(saveData.runes.map((r) => r.uid));
  for (const r of saveData.runes) r.equippedBy = null;
  for (const m of saveData.roster || []) {
    if (!Array.isArray(m.equippedRuneIds)) m.equippedRuneIds = [null, null, null];
    while (m.equippedRuneIds.length < MAX_RUNE_SLOTS) m.equippedRuneIds.push(null);
    m.equippedRuneIds = m.equippedRuneIds.slice(0, MAX_RUNE_SLOTS).map((id) => {
      if (!id || !validUids.has(id)) return null;
      const found = saveData.runes.find((r) => r.uid === id);
      if (found) found.equippedBy = m.uid;
      return id;
    });
  }
  syncMiniQuestStores(saveData);
  return saveData;
}

export function rollBattleRuneDrop(quest, rng = Math.random) {
  if (quest?.runeDropTable) {
    const tbl = quest.runeDropTable;
    const drops = [];
    const rolls = (tbl.guaranteedDrops || 1) + (rng() < (tbl.bonusDropChance || 0) ? 1 : 0);
    for (let i = 0; i < rolls; i++) {
      drops.push(createRune(pickWeighted(tbl.classWeights, rng) || RUNE_CLASS_IDS[0], pickWeighted(tbl.rarityWeights, rng) || "RARE", rng));
    }
    return { dropped: drops.length > 0, rune: drops[0] || null, runes: drops, dustEarned: quest.rewards?.runeDust || 40 };
  }

  const key = quest?.mode === "XP_FARM" ? "XP_FARM" : (quest?.chapter || 1) >= 5 ? "LATE" : (quest?.chapter || 1) >= 3 ? "MID" : "EARLY";
  const tbl = RUNE_DROP_TABLES[key] || RUNE_DROP_TABLES.DEFAULT;
  const dustEarned = Math.round(tbl.dustMin + rng() * (tbl.dustMax - tbl.dustMin));
  if (rng() > tbl.dropChance) return { dropped: false, rune: null, runes: [], dustEarned };
  const rune = createRune(RUNE_CLASS_IDS[Math.floor(rng() * RUNE_CLASS_IDS.length) % RUNE_CLASS_IDS.length], pickWeighted(tbl.weights, rng) || "COMMON", rng);
  return { dropped: true, rune, runes: [rune], dustEarned };
}

export function equipRune(saveData, monsterUid, socketIdx, runeUid) {
  ensureRuneAndQuestState(saveData);
  const idx = Number(socketIdx);
  if (idx < 0 || idx >= MAX_RUNE_SLOTS) return { ok: false, reason: "INVALID_SOCKET" };
  const monster = saveData.roster.find((m) => m.uid === monsterUid);
  const rune = saveData.runes.find((r) => r.uid === runeUid);
  if (!monster || !rune) return { ok: false, reason: "NOT_FOUND" };

  if (rune.equippedBy) {
    const prev = saveData.roster.find((m) => m.uid === rune.equippedBy);
    if (prev) prev.equippedRuneIds = prev.equippedRuneIds.map((id) => (id === rune.uid ? null : id));
  }
  const oldId = monster.equippedRuneIds[idx];
  if (oldId) { const old = saveData.runes.find((r) => r.uid === oldId); if (old) old.equippedBy = null; }
  monster.equippedRuneIds[idx] = rune.uid;
  rune.equippedBy = monster.uid;
  return { ok: true, monsterUid, socketIdx: idx, runeUid };
}

export function unequipRune(saveData, monsterUid, socketIdx) {
  ensureRuneAndQuestState(saveData);
  const monster = saveData.roster.find((m) => m.uid === monsterUid);
  const prevId = monster?.equippedRuneIds?.[socketIdx];
  if (!monster || !prevId) return { ok: false, reason: "EMPTY" };
  monster.equippedRuneIds[socketIdx] = null;
  const rune = saveData.runes.find((r) => r.uid === prevId);
  if (rune) rune.equippedBy = null;
  return { ok: true, unequippedUid: prevId };
}

export function forgeSacrificeRunes(saveData, runeUids = [], rng = Math.random) {
  ensureRuneAndQuestState(saveData);
  const uniqueIds = [...new Set(runeUids)];
  if (uniqueIds.length !== RUNE_FORGE_CONFIG.sacrificeCount) return { ok: false, reason: "NEED_THREE_RUNES" };
  const chosen = uniqueIds.map((id) => saveData.runes.find((r) => r.uid === id)).filter(Boolean);
  if (chosen.length !== 3) return { ok: false, reason: "RUNE_NOT_FOUND" };

  const rarity = chosen[0].rarity;
  if (!chosen.every((r) => r.rarity === rarity)) return { ok: false, reason: "RARITY_MISMATCH" };
  const nextRarity = RUNE_RARITIES[rarity]?.nextRarity;
  if (!nextRarity) return { ok: false, reason: "MAX_RARITY" };

  const dustCost = RUNE_FORGE_CONFIG.dustCostByRarity[rarity] || 0;
  if ((saveData.runeDust || 0) < dustCost) return { ok: false, reason: "INSUFFICIENT_DUST", cost: dustCost };

  saveData.runeDust -= dustCost;
  const sacSet = new Set(uniqueIds);
  for (const m of saveData.roster || []) m.equippedRuneIds = (m.equippedRuneIds || []).map((id) => (sacSet.has(id) ? null : id));
  saveData.runes = saveData.runes.filter((r) => !sacSet.has(r.uid));

  const counts = {};
  for (const r of chosen) counts[r.classId] = (counts[r.classId] || 0) + 1;
  const dom = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const resClass = (counts[dom] >= 2 && rng() < RUNE_FORGE_CONFIG.sameClassMatchBonus)
    ? dom
    : RUNE_CLASS_IDS[Math.floor(rng() * RUNE_CLASS_IDS.length) % RUNE_CLASS_IDS.length];

  const forged = createRune(resClass, nextRarity, rng);
  saveData.runes.push(forged);
  return { ok: true, forgedRune: forged, forged, rune: forged, dustCost, dustSpent: dustCost, nextRarity };
}

export function getMonsterRuneBonuses(monster, allRunes = []) {
  const flat = { hp: 0, atk: 0, def: 0, spd: 0 };
  const pct = { hp: 0, atk: 0, def: 0, spd: 0, critRate: 0, critDmg: 0, statusChance: 0, healPct: 0, dmgReduction: 0, bonusDmg: 0 };
  const equipped = [];
  let highestRarity = null, bestTier = 0;

  for (const id of monster?.equippedRuneIds || []) {
    const r = allRunes.find((x) => x.uid === id);
    if (!r) continue;
    equipped.push(r);
    const tier = RUNE_RARITY_ORDER.indexOf(r.rarity) + 1;
    if (tier > bestTier) { bestTier = tier; highestRarity = r.rarity; }
    const st = r.stats || {}, fl = r.flatStats || {};
    flat.hp += (fl.hpFlat || st.hpFlat || 0); flat.atk += (fl.atkFlat || st.atkFlat || 0);
    flat.def += (fl.defFlat || st.defFlat || 0); flat.spd += (fl.spdFlat || st.spdFlat || 0);
    pct.hp += st.hpPct || 0; pct.atk += st.atkPct || 0; pct.def += st.defPct || 0; pct.spd += st.spdPct || 0;
    pct.critRate += st.critRate || 0; pct.critDmg += st.critDmg || 0;
    pct.statusChance += st.statusChance || 0; pct.healPct += st.healPct || 0;
    pct.dmgReduction += st.dmgReduction || 0; pct.bonusDmg += st.bonusDmg || 0;
  }
  const tagCounts = {};
  for (const r of equipped) if (r.synergyTag) tagCounts[r.synergyTag] = (tagCounts[r.synergyTag] || 0) + 1;
  const activeTags = Object.entries(tagCounts).filter(([, n]) => n >= 2).map(([t, n]) => `${n}× ${t}`);
  return {
    flat, pct, equipped, count: equipped.length, highestRarity, activeTags,
    summaryText: formatRuneStatsSummary(pct, { hpFlat: flat.hp, atkFlat: flat.atk, defFlat: flat.def, spdFlat: flat.spd }),
  };
}

export function applyRuneBonusesToUnit(unit, allRunes = []) {
  const b = getMonsterRuneBonuses(unit, allRunes);
  unit.equippedRunes = b.equipped.map((r) => ({ ...r, stats: { ...r.stats }, flatStats: { ...(r.flatStats || {}) } }));
  unit.runeBonuses = b;
  if (b.count > 0) {
    unit.stats.maxHp = Math.round((unit.stats.maxHp + b.flat.hp) * (1 + b.pct.hp));
    unit.stats.hp = unit.stats.maxHp;
    unit.stats.atk = Math.round((unit.stats.atk + b.flat.atk) * (1 + b.pct.atk));
    unit.stats.def = Math.round((unit.stats.def + b.flat.def) * (1 + b.pct.def));
    unit.stats.spd = Math.round((unit.stats.spd + b.flat.spd) * (1 + b.pct.spd));
    unit.runeStatsBaked = true;
  }
  return unit;
}

export function recordMiniQuestProgress(saveData, deltas = {}) {
  ensureRuneAndQuestState(saveData);
  const prog = saveData.miniQuests.progress;
  for (const [k, v] of Object.entries(deltas)) if (typeof v === "number" && v > 0) prog[k] = (prog[k] || 0) + v;
}

export function claimMiniQuestReward(saveData, miniQuestId, rng = Math.random) {
  ensureRuneAndQuestState(saveData);
  const mq = MINI_QUESTS.find((q) => q.id === miniQuestId);
  if (!mq) return { ok: false, reason: "NOT_FOUND" };
  if (saveData.miniQuests.claimed.includes(mq.id)) return { ok: false, reason: "ALREADY_CLAIMED" };
  if ((saveData.miniQuests.progress[mq.metric] || 0) < mq.target) return { ok: false, reason: "INCOMPLETE" };

  saveData.miniQuests.claimed.push(mq.id);
  saveData.miniQuests.claimedIds = saveData.miniQuests.claimed;
  saveData.shards = (saveData.shards || 0) + (mq.rewards.shards || 0);
  saveData.runeDust = (saveData.runeDust || 0) + (mq.rewards.runeDust || 0);
  const rune = mq.rewards.runeRarity ? createRune(mq.rewards.runeClassId || RUNE_CLASS_IDS[0], mq.rewards.runeRarity, rng) : null;
  if (rune) saveData.runes.push(rune);
  return { ok: true, miniQuest: mq, shards: mq.rewards.shards || 0, runeDust: mq.rewards.runeDust || 0, rune };
}

export function autoClaimCompletedMiniQuests(saveData) {
  ensureRuneAndQuestState(saveData);
  return MINI_QUESTS.filter(
    (q) => !saveData.miniQuests.claimed.includes(q.id) && (saveData.miniQuests.progress[q.metric] || 0) >= q.target
  );
}

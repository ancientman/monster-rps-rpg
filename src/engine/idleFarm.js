/**
 * Offline & real-time Idle Expedition engine using `lastIdleClaimAt` timestamps.
 * Players assign any cleared Campaign chapter or Dungeon Raid as their active
 * expedition node to earn scaled XP, Monster Pieces, Rune Dust, Shards, and Runes
 * per minute (capped at 8 hours offline, boosted by squad power & Warden level).
 * Strictly headless: zero DOM or Canvas dependencies.
 */

import { QUESTS } from "../data/quests.js";
import { DUNGEON_RAIDS } from "../data/dungeons.js";
import {
  autoSave,
  awardMonsterPieces,
  ensurePlayerProfile,
  ensureRuneAndQuestState,
  getDeployedSquad,
  grantPlayerProfileXp,
  grantXpToMonster,
  rollDynamicBattleRuneDrops,
} from "./progression.js";

export const IDLE_FARM_CONFIG = Object.freeze({
  maxOfflineHours: 8,
  maxOfflineMinutes: 480,
  maxOfflineMs: 8 * 60 * 60 * 1000,
  minClaimMinutes: 1,
  maxRunesPerClaim: 6,
});

const ALL_NODES = Object.freeze([...QUESTS, ...DUNGEON_RAIDS]);

export function getExpeditionNodeById(nodeId) {
  return ALL_NODES.find((n) => n.id === nodeId) || null;
}

export function getClearedExpeditionNodes(state) {
  const cleared = new Set(state?.completedQuests || []);
  return ALL_NODES.filter((n) => cleared.has(n.id));
}

function resolveActiveNode(state) {
  const clearedNodes = getClearedExpeditionNodes(state);
  if (!clearedNodes.length) return null;
  const preferred = state?.activeIdleNodeId
    ? clearedNodes.find((n) => n.id === state.activeIdleNodeId)
    : null;
  if (preferred) return preferred;
  return [...clearedNodes].sort((a, b) => (b.recommendedLevel || 1) - (a.recommendedLevel || 1))[0];
}

export function ensureIdleState(state, now = Date.now()) {
  if (!state) return state;
  ensurePlayerProfile(state);
  ensureRuneAndQuestState(state);
  if (typeof state.lastIdleClaimAt !== "number" || !Number.isFinite(state.lastIdleClaimAt) || state.lastIdleClaimAt <= 0) {
    state.lastIdleClaimAt = now;
  }
  if (!state.idleStats || typeof state.idleStats !== "object") {
    state.idleStats = { totalClaims: 0, totalMinutesClaimed: 0 };
  }
  const active = resolveActiveNode(state);
  state.activeIdleNodeId = active ? active.id : null;
  return state;
}

export function setActiveIdleNode(state, nodeId, now = Date.now()) {
  ensureIdleState(state, now);
  const clearedNodes = getClearedExpeditionNodes(state);
  const node = clearedNodes.find((n) => n.id === nodeId);
  if (!node) return { ok: false, reason: "NODE_NOT_CLEARED" };
  state.activeIdleNodeId = node.id;
  if (!state.lastIdleClaimAt) state.lastIdleClaimAt = now;
  autoSave(state);
  return { ok: true, node, lastIdleClaimAt: state.lastIdleClaimAt };
}

export function computeSquadPower(state) {
  const squad = getDeployedSquad(state);
  let total = 0;
  for (const u of squad) {
    const st = u.stats || {};
    total += (st.maxHp || 0) * 0.25 + (st.atk || 0) * 1.4 + (st.def || 0) * 1.1 + (st.spd || 0) * 0.9;
  }
  return Math.round(total);
}

export function getIdleRatesPerMinute(state, node) {
  const squadPower = computeSquadPower(state);
  const wardenLevel = Math.max(1, state?.profile?.level || 1);
  const powerMult = 1 + Math.min(1.5, squadPower / 1800);
  const wardenMult = 1 + 0.06 * (wardenLevel - 1);
  const totalMult = Number((powerMult * wardenMult).toFixed(3));

  const rew = node?.rewards || { xp: 140, shards: 15, runeDust: 18 };
  const isRaid = Boolean(node?.bossSpeciesId);
  const recLv = Math.max(1, node?.recommendedLevel || 1);

  const xpPerMin = Math.max(4, Math.round(rew.xp * 0.085 * totalMult));
  const playerXpPerMin = Math.max(1, Math.round(rew.xp * 0.025 * wardenMult));
  const dustPerMin = Number((Math.max(16, rew.runeDust || 18) * 0.06 * totalMult).toFixed(2));
  const shardsPerMin = Number((Math.max(12, rew.shards || 15) * 0.035 * totalMult).toFixed(2));
  const piecesPerMin = Number(((0.08 + recLv * 0.012) * powerMult).toFixed(3));
  const runesPerHour = Number(((isRaid ? 0.55 : 0.35) * Math.min(1.6, totalMult)).toFixed(2));

  return {
    squadPower,
    wardenLevel,
    powerMult: Number(powerMult.toFixed(3)),
    wardenMult: Number(wardenMult.toFixed(3)),
    totalMult,
    xpPerMin,
    playerXpPerMin,
    dustPerMin,
    shardsPerMin,
    piecesPerMin,
    runesPerHour,
  };
}

export function getIdlePreview(state, now = Date.now()) {
  const node = resolveActiveNode(state);
  const lastClaim = typeof state?.lastIdleClaimAt === "number" && Number.isFinite(state.lastIdleClaimAt) && state.lastIdleClaimAt > 0
    ? state.lastIdleClaimAt
    : now;
  const rawElapsedMs = Math.max(0, now - lastClaim);
  const clampedMs = Math.min(IDLE_FARM_CONFIG.maxOfflineMs, rawElapsedMs);
  const elapsedSeconds = Math.floor(clampedMs / 1000);
  const elapsedMinutes = clampedMs / 60000;
  const capped = rawElapsedMs >= IDLE_FARM_CONFIG.maxOfflineMs;
  const progressPct = Math.min(100, Math.round((clampedMs / IDLE_FARM_CONFIG.maxOfflineMs) * 100));

  if (!node) {
    return {
      ok: false,
      reason: "NO_CLEARED_NODES",
      canClaim: false,
      node: null,
      clearedNodes: [],
      lastIdleClaimAt: lastClaim,
      elapsedSeconds,
      elapsedMinutes: Number(elapsedMinutes.toFixed(2)),
      maxOfflineMinutes: IDLE_FARM_CONFIG.maxOfflineMinutes,
      capped,
      progressPct,
      ratesPerMinute: null,
      pending: { squadXp: 0, playerXp: 0, runeDust: 0, shards: 0, pieceCount: 0, expectedRunes: 0 },
    };
  }

  const rates = getIdleRatesPerMinute(state, node);
  const mins = Math.floor(elapsedMinutes);
  const squadXp = Math.round(rates.xpPerMin * elapsedMinutes);
  const playerXp = Math.round(rates.playerXpPerMin * elapsedMinutes);
  const runeDust = Math.round(rates.dustPerMin * elapsedMinutes);
  const shards = Math.round(rates.shardsPerMin * elapsedMinutes);
  const pieceCount = Math.floor(rates.piecesPerMin * elapsedMinutes);
  const expectedRunes = Math.min(IDLE_FARM_CONFIG.maxRunesPerClaim, Math.floor((elapsedMinutes / 60) * rates.runesPerHour));

  return {
    ok: true,
    canClaim: elapsedMinutes >= IDLE_FARM_CONFIG.minClaimMinutes,
    node: { id: node.id, code: node.code, title: node.title, isRaid: Boolean(node.bossSpeciesId), recommendedLevel: node.recommendedLevel || 1 },
    clearedNodes: getClearedExpeditionNodes(state).map((n) => ({ id: n.id, code: n.code, title: n.title, isRaid: Boolean(n.bossSpeciesId) })),
    lastIdleClaimAt: lastClaim,
    nextCapAt: lastClaim + IDLE_FARM_CONFIG.maxOfflineMs,
    elapsedSeconds,
    elapsedMinutes: Number(elapsedMinutes.toFixed(2)),
    wholeMinutes: mins,
    maxOfflineMinutes: IDLE_FARM_CONFIG.maxOfflineMinutes,
    capped,
    progressPct,
    ratesPerMinute: rates,
    piecePool: node.pieceDrops?.pool ? [...node.pieceDrops.pool] : [],
    pending: { squadXp, playerXp, runeDust, shards, pieceCount, expectedRunes },
  };
}

function distributeIdlePieces(state, node, totalPieces, rng) {
  if (totalPieces <= 0) return [];
  const cfg = node?.pieceDrops;
  const pool = cfg?.pool?.length ? cfg.pool : ["ignisaur", "tidalfang", "floramoth"];
  const counts = {};
  for (let i = 0; i < totalPieces; i++) {
    const spId = (cfg?.bossSpeciesId && rng() < (cfg.bossChance ?? 0.65))
      ? cfg.bossSpeciesId
      : pool[Math.floor(rng() * pool.length) % pool.length];
    counts[spId] = (counts[spId] || 0) + 1;
  }
  const results = [];
  for (const [speciesId, qty] of Object.entries(counts)) {
    const res = awardMonsterPieces(state, speciesId, qty);
    if (res) results.push(res);
  }
  return results;
}

export function claimIdleRewards(state, now = Date.now(), rng = Math.random) {
  ensureIdleState(state, now);
  const preview = getIdlePreview(state, now);
  if (!preview.ok || !preview.node) return { ok: false, reason: "NO_CLEARED_NODES", preview };
  if (!preview.canClaim) {
    return { ok: false, reason: "TOO_SOON", remainingSeconds: Math.max(1, 60 - preview.elapsedSeconds), preview };
  }

  const node = getExpeditionNodeById(preview.node.id);
  const { squadXp, playerXp, runeDust, shards, pieceCount, expectedRunes } = preview.pending;

  state.shards = (state.shards || 0) + shards;
  state.runeDust = (state.runeDust || 0) + runeDust;
  const profileLevelUp = grantPlayerProfileXp(state, playerXp);

  const deployed = getDeployedSquad(state);
  const deployedSet = new Set(deployed.map((u) => u.uid));
  const perUnitXp = Math.round(squadXp / Math.max(1, deployed.length));
  const benchXp = Math.round(perUnitXp * 0.25);
  const levelUps = [];
  for (const m of state.roster || []) {
    const isDeployed = deployedSet.has(m.uid);
    const up = grantXpToMonster(m, isDeployed ? perUnitXp : benchXp);
    if (up) levelUps.push({ ...up, isBench: !isDeployed });
  }

  const pieceDrops = distributeIdlePieces(state, node, pieceCount, rng);
  const runeDrops = [];
  for (let i = 0; i < expectedRunes; i++) {
    const roll = rollDynamicBattleRuneDrops(state, {
      ...node,
      runeDropTable: { ...(node.runeDropTable || {}), guaranteedDrops: 1, bonusDropChance: 0 },
    }, rng);
    for (const r of roll.runes) {
      state.runes.push(r);
      runeDrops.push(r);
    }
  }

  state.lastIdleClaimAt = now;
  state.idleStats.totalClaims += 1;
  state.idleStats.totalMinutesClaimed = Number((state.idleStats.totalMinutesClaimed + preview.elapsedMinutes).toFixed(1));

  const drops = [
    ...(squadXp > 0 ? [{ type: "XP", label: "Expedition XP", amount: squadXp, perUnitXp, benchXp, playerXp, icon: "⭐", rarity: "COMMON" }] : []),
    ...(shards > 0 ? [{ type: "SHARDS", label: "Shards", amount: shards, icon: "✦", rarity: "RARE" }] : []),
    ...(runeDust > 0 ? [{ type: "RUNE_DUST", label: "Rune Dust", amount: runeDust, icon: "✧", rarity: "COMMON" }] : []),
    ...runeDrops.map((r) => ({ type: "RUNE", label: r.name, rarity: r.rarity, classId: r.classId, icon: r.icon, color: r.color, rune: r })),
    ...pieceDrops.map((pd) => ({ type: "PIECE", speciesId: pd.speciesId, label: `${pd.name} Pieces`, amount: pd.amount, total: pd.total, needed: pd.needed, canRedeem: pd.canRedeem, sprite: pd.sprite, icon: "🧩", rarity: pd.needed >= 20 ? "EPIC" : "RARE" })),
  ];

  autoSave(state);

  return {
    ok: true,
    node: preview.node,
    elapsedMinutes: preview.elapsedMinutes,
    capped: preview.capped,
    squadXp,
    perUnitXp,
    benchXp,
    playerXp,
    shardsEarned: shards,
    dustEarned: runeDust,
    runeDrops,
    pieceDrops,
    drops,
    levelUps,
    profileLevelUp,
    lastIdleClaimAt: now,
  };
}

/**
 * App Bootstrap & Game Loop Controller:
 * Connects headless 4v4 battleState, Canvas ArenaRenderer, BattleHud, MetaScreens,
 * and Warden Player Profile progressive unlocks + auto-save.
 */

import { SKILLS } from "./data/skills.js";
import { QUESTS } from "./data/quests.js";
import { DUNGEON_RAIDS } from "./data/dungeons.js";
import { createBattleState, getActiveActor, canUseSkill, executeTurnAction, chooseAiAction } from "./engine/battleState.js";
import {
  loadGame,
  saveGame,
  getDeployedSquad,
  applyQuestRewardsWithBench,
  recordMiniQuestProgress,
  autoClaimCompletedMiniQuests,
  getPlayerXpForNextLevel,
  getPiecesNeededForMonster,
} from "./engine/progression.js";
import { getIdlePreview } from "./engine/idleFarm.js";
import { VfxManager } from "./render/vfx.js";
import { ArenaRenderer } from "./render/arenaCanvas.js";
import { BattleHud } from "./ui/hud.js";
import { MetaScreens } from "./ui/screens.js";
import { scheduleDebouncedDriveUpload } from "./cloud/driveSync.js";

const saveData = loadGame();
let battleState = null;
let selectedTargetUid = null;
let inspectedUnitUid = null;
let aiTimer = null;
let splashActive = true;
let audioEnabled = localStorage.getItem("monster_rps_audio") !== "off";
let resetArmedTimer = null;

const canvas = document.getElementById("arena-canvas"), hudRoot = document.getElementById("battle-hud");
const screensRoot = document.getElementById("meta-screens"), dockRoot = document.getElementById("rpg-dock");
const headerRoot = document.getElementById("rpg-header"), splashEl = document.getElementById("splash-screen");
const audioBtn = document.getElementById("btn-audio-toggle"), resetBtn = document.getElementById("btn-reset-save");

function playTone(freq = 520, dur = 0.08) {
  if (!audioEnabled || typeof AudioContext === "undefined") return;
  try {
    const ctx = new AudioContext(), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "triangle"; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + dur);
    setTimeout(() => ctx.close().catch(() => {}), dur * 1000 + 60);
  } catch {}
}

const vfx = new VfxManager(); vfx.preloadAll();
const renderer = new ArenaRenderer(canvas, vfx);
const screens = new MetaScreens(screensRoot, {
  onStartQuest: (questId) => startQuest(questId),
  onStartRaid: (raidId) => startRaid(raidId),
  onBatchFarm: (questId, runs = 3) => runBatchFarm(questId, runs),
  onSaveChanged: () => { saveGame(saveData); scheduleDebouncedDriveUpload(saveData); syncChrome(); },
});

function syncChrome() {
  const showHubChrome = !splashActive && !battleState;
  dockRoot?.classList.toggle("hidden", !showHubChrome);
  headerRoot?.classList.toggle("hidden", !showHubChrome);
  const deployed = getDeployedSquad(saveData);
  const unlocked = saveData.unlockedFeatures || {};
  const rarCounts = (saveData.runes || []).reduce((acc, r) => (r.rarity !== "MYTHIC" && (acc[r.rarity] = (acc[r.rarity] || 0) + 1), acc), {});
  const canRedeemPieces = Object.entries(saveData.pieces || {}).some(([sp, n]) => {
    const need = getPiecesNeededForMonster(saveData, sp);
    return need > 0 && n >= need;
  });
  const idleReady = getIdlePreview(saveData).canClaim;
  const pips = {
    HOME: idleReady,
    QUESTS: idleReady || QUESTS.some((q) => !saveData.completedQuests?.includes(q.id)),
    SQUAD: Boolean(unlocked.RUNES) && deployed.some((m) => (m.equippedRuneIds || []).some((id) => !id)) && (saveData.runes || []).some((r) => !r.equippedBy),
    RUNES: Boolean(unlocked.RUNES) && (autoClaimCompletedMiniQuests(saveData).length > 0 || Object.values(rarCounts).some((n) => n >= 3)),
    SUMMON: canRedeemPieces || (saveData.shards || 0) >= 30 || (saveData.spareMonsters?.length || 0) > 0,
  };
  dockRoot?.querySelectorAll("[data-dock-tab]").forEach((btn) => {
    const tab = btn.getAttribute("data-dock-tab");
    const locked = tab === "RUNES" && !unlocked.RUNES;
    btn.classList.toggle("active", tab === screens.activeTab);
    btn.classList.toggle("has-pip", Boolean(pips[tab]));
    btn.classList.toggle("is-locked", locked);
  });
  const prof = saveData.profile || { name: "Warden", level: 1, xp: 0 };
  const lvEl = document.getElementById("hdr-player-lv"), shEl = document.getElementById("hdr-shards"), duEl = document.getElementById("hdr-dust");
  const lblEl = headerRoot?.querySelector(".hdr-lv-label");
  if (lblEl) lblEl.textContent = (prof.name || "WARDEN").toUpperCase();
  if (lvEl) {
    lvEl.textContent = `Lv.${prof.level}`;
    lvEl.title = `${prof.title || "Keeper"} · XP ${prof.xp}/${getPlayerXpForNextLevel(prof.level)}`;
  }
  if (shEl) shEl.textContent = `${saveData.shards || 0}`;
  if (duEl) duEl.textContent = `${saveData.runeDust || 0}`;
  if (audioBtn) { audioBtn.textContent = audioEnabled ? "🔊" : "🔇"; audioBtn.classList.toggle("muted", !audioEnabled); }
}

function dismissSplash() {
  if (!splashActive) return;
  splashActive = false; playTone(660, 0.14);
  splashEl?.classList.add("splash-out"); setTimeout(() => splashEl?.classList.add("hidden"), 360);
  syncChrome();
}
splashEl?.addEventListener("click", dismissSplash);
splashEl?.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); dismissSplash(); } });
audioBtn?.addEventListener("click", () => {
  audioEnabled = !audioEnabled; localStorage.setItem("monster_rps_audio", audioEnabled ? "on" : "off");
  syncChrome(); if (audioEnabled) playTone(580, 0.08);
});
resetBtn?.addEventListener("click", () => {
  if (resetArmedTimer) { clearTimeout(resetArmedTimer); localStorage.removeItem("monster_rps_rpg_save_v1"); location.reload(); return; }
  resetBtn.textContent = "✓?"; resetBtn.title = "Tap again to reset profile"; resetBtn.classList.add("armed");
  resetArmedTimer = setTimeout(() => { resetArmedTimer = null; resetBtn.textContent = "↺"; resetBtn.title = "Reset Progress"; resetBtn.classList.remove("armed"); }, 3000);
});
dockRoot?.querySelectorAll("[data-dock-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (battleState) return;
    const tab = btn.getAttribute("data-dock-tab");
    const unlocked = saveData.unlockedFeatures || {};
    if (tab === "RUNES" && !unlocked.RUNES) {
      playTone(260, 0.1);
      screens.activeTab = "HOME";
      screens.profileNotice = "Clear Chapter 2-1 or reach Warden Lv.3 to unlock the Rune Altar.";
      screens.showHub(saveData);
      syncChrome();
      return;
    }
    screens.profileNotice = "";
    playTone(480, 0.06);
    screens.activeTab = tab;
    screens.showHub(saveData);
    syncChrome();
  });
});
screensRoot.addEventListener("click", () => queueMicrotask(syncChrome));
window.addEventListener("beforeunload", () => saveGame(saveData));
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") saveGame(saveData);
});

const hud = new BattleHud(hudRoot, {
  onUseSkill: (skillId) => handlePlayerSkill(skillId),
  onToggleAuto: () => { hud.render(battleState, inspectedUnitUid); scheduleTurnIfNeeded(); },
  onToggleSpeed: () => hud.render(battleState, inspectedUnitUid),
  onCloseInspect: () => { inspectedUnitUid = null; hud.render(battleState, null); },
  onQuit: () => { clearTimeout(aiTimer); battleState = null; inspectedUnitUid = null; hud.render(null); screens.showHub(saveData); syncChrome(); },
});

function startQuest(questId) {
  battleState = createBattleState(questId, getDeployedSquad(saveData));
  selectedTargetUid = battleState.enemyTeam[0]?.uid || null;
  inspectedUnitUid = null;
  screens.hide(); syncChrome(); syncUiAndTurns();
}

function startRaid(raidId) {
  if (!saveData.unlockedFeatures?.RAIDS) {
    screens.profileNotice = "Clear Chapter 3-1 or reach Warden Lv.4 to unlock Dungeon Raids.";
    screens.activeTab = "HOME";
    screens.showHub(saveData);
    syncChrome();
    return;
  }
  startQuest(raidId);
}

function runBatchFarm(questId, runs = 3) {
  const quest = QUESTS.find((q) => q.id === questId);
  if (!quest || !saveData.completedQuests.includes(questId)) return;

  const levelUpMap = new Map();
  const runeDrops = [];
  const pieceMap = new Map();
  const allUnlocks = [];
  let totalXp = 0, totalSurvivorXp = 0, totalBenchXp = 0, totalShards = 0, totalDust = 0, totalPlayerXp = 0, wins = 0;

  for (let i = 0; i < runs; i++) {
    const squad = getDeployedSquad(saveData);
    if (!squad.length) break;
    const sim = createBattleState(questId, squad);
    let rpsHits = 0, specialCasts = 0;
    for (let s = 0; sim.status === "IN_PROGRESS" && s < 400; s++) {
      const actor = getActiveActor(sim);
      const move = chooseAiAction(sim);
      if (!move) break;
      const out = executeTurnAction(sim, move.skillId, move.targetUid);
      if (actor?.side === "PLAYER") {
        if ((out.tier || 1) >= 3) specialCasts += 1;
        rpsHits += out.results.filter((r) => r.rpsRelation === "ADVANTAGE").length;
      }
    }
    recordMiniQuestProgress(saveData, { rpsAdvantageHits: rpsHits, specialCasts });
    if (sim.status !== "VICTORY") continue;
    wins += 1;
    const res = applyQuestRewardsWithBench(saveData, quest, squad.map((m) => m.uid), sim.playerTeam.filter((m) => m.stats.hp > 0).map((m) => m.uid));
    totalXp += res.xpPerMonster; totalSurvivorXp += res.survivorXp; totalBenchXp += res.benchShare;
    totalShards += res.shardsEarned; totalDust += res.dustEarned || 0; totalPlayerXp += res.playerXpEarned || 0;
    if (res.runeDrops?.length) runeDrops.push(...res.runeDrops);
    else if (res.runeDrop) runeDrops.push(res.runeDrop);
    for (const pd of res.pieceDrops || []) {
      const prev = pieceMap.get(pd.speciesId);
      pieceMap.set(pd.speciesId, prev ? { ...pd, amount: prev.amount + pd.amount } : pd);
    }
    if (res.newUnlocks?.length) allUnlocks.push(...res.newUnlocks);
    recordMiniQuestProgress(saveData, { battleVictories: 1, farmClears: quest.mode === "XP_FARM" ? 1 : 0 });
    for (const lu of res.levelUps) {
      const prev = levelUpMap.get(lu.uid);
      levelUpMap.set(lu.uid, prev ? { ...lu, oldLevel: prev.oldLevel } : lu);
    }
  }

  const miniQuestsClaimed = autoClaimCompletedMiniQuests(saveData);
  saveGame(saveData);
  scheduleDebouncedDriveUpload(saveData);
  syncChrome();
  screens.showBattleResult(
    wins > 0 ? "VICTORY" : "DEFEAT",
    wins > 0 ? {
      xpPerMonster: totalXp, survivorXp: totalSurvivorXp, benchShare: totalBenchXp,
      shardsEarned: totalShards, dustEarned: totalDust, playerXpEarned: totalPlayerXp,
      newUnlocks: allUnlocks, runeDrops, pieceDrops: [...pieceMap.values()], miniQuestsClaimed, levelUps: [...levelUpMap.values()], batchRuns: runs, batchWins: wins,
    } : null,
    () => { screens.showHub(saveData); syncChrome(); },
    saveData
  );
}

function syncUiAndTurns() {
  if (!battleState) return;
  const aliveEnemies = battleState.enemyTeam.filter((m) => m.stats.hp > 0);
  if (!aliveEnemies.some((e) => e.uid === selectedTargetUid)) selectedTargetUid = aliveEnemies[0]?.uid || null;
  hud.render(battleState, inspectedUnitUid);
  if (battleState.status !== "IN_PROGRESS") { handleBattleEnd(); return; }
  scheduleTurnIfNeeded();
}

function scheduleTurnIfNeeded() {
  clearTimeout(aiTimer);
  if (!battleState || battleState.status !== "IN_PROGRESS") return;
  const actor = getActiveActor(battleState);
  if (!actor) return;
  if (actor.side === "ENEMY" || hud.autoMode) {
    aiTimer = setTimeout(() => {
      const aiMove = chooseAiAction(battleState);
      if (aiMove) performAction(aiMove.skillId, aiMove.targetUid);
    }, hud.speedMultiplier > 1 ? 380 : 750);
  }
}

function handlePlayerSkill(skillId) {
  const actor = getActiveActor(battleState);
  if (!actor || actor.side !== "PLAYER" || !canUseSkill(actor, SKILLS[skillId])) return;
  inspectedUnitUid = null;
  performAction(skillId, selectedTargetUid);
}

function performAction(skillId, targetUid) {
  const actor = getActiveActor(battleState);
  if (!actor) return;

  const skill = SKILLS[skillId] || SKILLS[actor.basicSkillId];
  const isSpecial = (skill?.tier || 1) >= 3 || skill?.type === "ADVANCED" || skill?.type === "SPECIAL";
  const elem = skill?.element || actor.element;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const actorPos = renderer.getSlotScreenPos(actor.side, actor.slot, w, h);
  vfx.spawnCastFlash(actorPos.x, actorPos.y, elem, isSpecial);

  const allUnits = [...battleState.enemyTeam, ...battleState.playerTeam];
  const targetObj = allUnits.find((m) => m.uid === targetUid);
  if (skill?.target === "ALL_ENEMIES") {
    renderer.triggerLunge(actor.uid, actor.side === "PLAYER" ? w * 0.72 : w * 0.28, h * 0.5);
  } else if (targetObj && skill?.target !== "ALL_ALLIES") {
    const tPos = renderer.getSlotScreenPos(targetObj.side, targetObj.slot, w, h);
    renderer.triggerLunge(actor.uid, tPos.x, tPos.y);
  }

  const outcome = executeTurnAction(battleState, skillId, targetUid);
  if (actor.side === "PLAYER") {
    recordMiniQuestProgress(saveData, {
      rpsAdvantageHits: outcome.results.filter((r) => r.rpsRelation === "ADVANTAGE").length,
      specialCasts: isSpecial ? 1 : 0,
    });
  }
  const updatedUnits = [...battleState.enemyTeam, ...battleState.playerTeam];
  for (const res of outcome.results) {
    const unit = updatedUnits.find((m) => m.uid === res.targetUid);
    if (!unit) continue;
    const pos = renderer.getSlotScreenPos(unit.side, unit.slot, w, h);
    if (res.heal) { vfx.spawnHealAura(pos.x, pos.y); vfx.spawnHeal(pos.x, pos.y, res.heal); }
    else if (res.damage !== undefined) {
      vfx.spawnProjectile(actorPos.x, actorPos.y, pos.x, pos.y, elem, isSpecial);
      vfx.spawnAttackImpact(pos.x, pos.y, { element: elem, isSpecial, isCrit: res.isCrit });
      vfx.triggerHit(unit.uid, unit.side === "ENEMY" ? -1 : 1, res.isCrit || isSpecial);
      vfx.spawnDamage(pos.x, pos.y, res.damage, res);
    }
  }
  for (const ev of outcome.nextTurn?.events || []) {
    const unit = updatedUnits.find((m) => m.uid === ev.targetUid);
    if (unit) { const pos = renderer.getSlotScreenPos(unit.side, unit.slot, w, h); vfx.spawnStatusTick(pos.x, pos.y, ev.status, ev.amount); }
  }
  syncUiAndTurns();
}

function handleBattleEnd() {
  clearTimeout(aiTimer);
  let rewardSummary = null;
  if (battleState.status === "VICTORY") {
    const quest = QUESTS.find((q) => q.id === battleState.questId) || DUNGEON_RAIDS.find((r) => r.id === battleState.questId) || { id: battleState.questId, rewards: battleState.rewards };
    const deployedUids = battleState.playerTeam.map((m) => m.uid);
    const survivingUids = battleState.playerTeam.filter((m) => m.stats.hp > 0).map((m) => m.uid);
    rewardSummary = applyQuestRewardsWithBench(saveData, quest, deployedUids, survivingUids);
    rewardSummary.storyOutro = quest.storyOutro || "";
    recordMiniQuestProgress(saveData, { battleVictories: 1, farmClears: quest.mode === "XP_FARM" ? 1 : 0 });
    rewardSummary.miniQuestsClaimed = autoClaimCompletedMiniQuests(saveData);
    saveGame(saveData);
    scheduleDebouncedDriveUpload(saveData);
  }

  setTimeout(() => {
    screens.showBattleResult(battleState.status, rewardSummary, () => {
      battleState = null;
      hud.render(null);
      screens.showHub(saveData);
      syncChrome();
    }, saveData);
  }, 650);
}

canvas.addEventListener("pointerdown", (e) => {
  if (!battleState || battleState.status !== "IN_PROGRESS") return;
  const hit = renderer.pickMonsterAt(e.clientX, e.clientY);
  if (hit) {
    if (hit.side === "ENEMY") selectedTargetUid = hit.uid;
    inspectedUnitUid = inspectedUnitUid === hit.uid ? null : hit.uid;
  } else {
    inspectedUnitUid = null;
  }
  hud.render(battleState, inspectedUnitUid);
});

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  renderer.render(dt, battleState, selectedTargetUid, inspectedUnitUid);
  requestAnimationFrame(loop);
}

screens.showHub(saveData);
syncChrome();
setInterval(() => {
  if (!battleState && !splashActive && !screens.drawerUid && !screens.runeModalUid && !screens.intelModalId && (screens.activeTab === "HOME" || screens.activeTab === "QUESTS")) {
    screens.showHub(saveData);
    syncChrome();
  }
}, 30000);
requestAnimationFrame(loop);

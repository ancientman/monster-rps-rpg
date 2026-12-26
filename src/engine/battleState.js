/**
 * Headless 4v4 turn-based battle state machine: multi-wave quests & Dungeon Raids,
 * 3-tier skills, equipped rune proc effects, Raid boss enrage/mechanics & drops, and AI.
 */
import { SKILLS } from "../data/skills.js";
import { QUESTS, MAX_TEAM_SIZE } from "../data/quests.js";
import { DUNGEON_RAIDS } from "../data/dungeons.js";
import { MONSTER_SPECIES, createMonsterInstance } from "../data/monsters.js";
import { getRpsAdvantage } from "../data/elements.js";
import { rollBattleRuneDrop } from "./runeForge.js";
import {
  getTeamSynergy, getSkillTierKey, getEffectiveSkillPower, getEffectiveStatusChance,
  calculateDamage, calculateHeal, advanceTurnOrder, previewTurnTimeline,
} from "./combatMath.js";

function normalizeUnitSkills(m, fallbackRank = 1) {
  const spec = MONSTER_SPECIES[m.speciesId] || {};
  const advRank = Math.max(fallbackRank, m.skillRanks?.advanced || 1, m.skillRanks?.special || 1);
  return {
    category: m.category || spec.category || "ATTACK",
    title: m.title || spec.title || "", lore: m.lore || spec.lore || "",
    basicSkillId: m.basicSkillId || spec.basicSkillId,
    mediumSkillId: m.mediumSkillId || spec.mediumSkillId,
    advancedSkillId: m.advancedSkillId || spec.advancedSkillId || m.specialSkillId,
    specialSkillId: m.specialSkillId || spec.specialSkillId || spec.advancedSkillId,
    turnsTaken: 0, cooldowns: { basic: 0, medium: 0, advanced: 0 },
    skillRanks: {
      basic: Math.max(fallbackRank, m.skillRanks?.basic || 1),
      medium: Math.max(fallbackRank, m.skillRanks?.medium || 1),
      advanced: advRank, special: advRank,
    },
  };
}

function applyPairHpBonus(team) {
  const syn = getTeamSynergy(team);
  if (syn.hpMult <= 1) return;
  for (const m of team) { m.stats.maxHp = Math.round(m.stats.maxHp * syn.hpMult); m.stats.hp = m.stats.maxHp; }
}

export function createBattleState(questId, playerSquad) {
  const raid = DUNGEON_RAIDS.find((r) => r.id === questId);
  const quest = raid || QUESTS.find((q) => q.id === questId);
  if (!quest) throw new Error(`Unknown quest or raid: ${questId}`);

  const playerTeam = playerSquad.slice(0, MAX_TEAM_SIZE).map((m, idx) => ({
    ...m, ...normalizeUnitSkills(m, 1), side: "PLAYER", slot: m.slot ?? idx,
    actionGauge: 0, energy: 1, statuses: [], stats: { ...m.stats, hp: m.stats.maxHp },
  }));

  const state = {
    questId: quest.id, questCode: quest.code, questTitle: quest.title,
    isRaid: Boolean(raid), bossMechanics: raid?.bossMechanics || [],
    runeDropTable: raid?.runeDropTable || null,
    background: quest.background, rewards: { ...quest.rewards },
    waveIndex: 0, totalWaves: quest.waves.length, waves: quest.waves,
    playerTeam, enemyTeam: [], activeActorUid: null, status: "IN_PROGRESS", turnCount: 0, log: [],
  };
  loadWave(state, 0);
  return state;
}

export function loadWave(state, waveIndex) {
  state.waveIndex = waveIndex;
  const waveSpecs = state.waves[waveIndex] || [];
  const isTwoWave = state.totalWaves <= 2;

  state.enemyTeam = waveSpecs.slice(0, MAX_TEAM_SIZE).map((spec, idx) => {
    const m = createMonsterInstance(spec.speciesId, spec.level, spec.slot ?? idx, `enemy_w${waveIndex}_${idx}`);
    const isFinalWave = waveIndex === state.totalWaves - 1;
    if (spec.isBoss) {
      m.isBoss = true; m.enraged = false;
      m.name = `★ ${state.questTitle.split(" ")[0]} Boss`;
      m.stats.maxHp = Math.round(m.stats.maxHp * (spec.hpScale || 1.75));
      m.stats.atk = Math.round(m.stats.atk * (spec.atkScale || 1.2));
    } else {
      m.stats.maxHp = Math.round(m.stats.maxHp * (isTwoWave ? (isFinalWave ? 0.95 : 0.84) : (isFinalWave ? 0.81 : 0.7)));
      m.stats.atk = Math.round(m.stats.atk * (isTwoWave ? (isFinalWave ? 0.95 : 0.9) : (isFinalWave ? 0.86 : 0.8)));
    }
    m.stats.hp = m.stats.maxHp;
    return { ...m, ...normalizeUnitSkills(m, Math.max(1, 1 + Math.floor((spec.level - 1) / 3))), side: "ENEMY" };
  });

  if (waveIndex === 0) applyPairHpBonus(state.playerTeam);
  else for (const m of state.playerTeam) if (m.stats.hp > 0) m.stats.hp = Math.min(m.stats.maxHp, m.stats.hp + Math.round(m.stats.maxHp * 0.16));
  applyPairHpBonus(state.enemyTeam);
  for (const m of state.playerTeam) if (m.stats.hp > 0) m.actionGauge = 0;
  return advanceToNextTurn(state);
}

export const getAllCombatants = (state) => [...state.playerTeam, ...state.enemyTeam];
export const getSynergiesBySide = (state) => ({ PLAYER: getTeamSynergy(state.playerTeam), ENEMY: getTeamSynergy(state.enemyTeam) });
export const getActiveActor = (state) => getAllCombatants(state).find((m) => m.uid === state.activeActorUid) || null;
export const getTimeline = (state, count = 6) => previewTurnTimeline(getAllCombatants(state), count, getSynergiesBySide(state));

export function getUnitSkills(unit) {
  return unit ? [unit.basicSkillId, unit.mediumSkillId, unit.advancedSkillId || unit.specialSkillId].map((id) => SKILLS[id]).filter(Boolean) : [];
}
export function getSkillCooldownRemaining(unit, skill) {
  return !unit || !skill ? 0 : Math.max(0, unit.cooldowns?.[getSkillTierKey(skill)] || 0);
}
export function canUseSkill(unit, skill) {
  return Boolean(unit && skill && (unit.energy || 0) >= (skill.energyCost || 0) && getSkillCooldownRemaining(unit, skill) === 0);
}

function tickUnitCooldowns(actor) {
  if (!actor.cooldowns) actor.cooldowns = { basic: 0, medium: 0, advanced: 0 };
  for (const key of ["basic", "medium", "advanced"]) if (actor.cooldowns[key] > 0) actor.cooldowns[key] -= 1;
}

export function advanceToNextTurn(state, rng = Math.random) {
  if (state.status !== "IN_PROGRESS") return null;
  state.activeActorUid = advanceTurnOrder(getAllCombatants(state), getSynergiesBySide(state));
  state.turnCount += 1;
  const actor = getActiveActor(state);
  if (!actor) return null;

  tickUnitCooldowns(actor);
  const events = tickStartOfTurnStatuses(state, actor);
  if (actor.isBoss && actor.stats.hp > 0 && actor.turnsTaken > 0 && actor.turnsTaken % 4 === 0) {
    actor.energy = Math.min(actor.maxEnergy, (actor.energy || 0) + 1);
    pushStatus(actor, { type: "ATK_UP", value: 0.2, turns: 2 });
    events.push({ type: "BOSS_ENRAGE_PULSE", targetUid: actor.uid, status: "ATK_UP", amount: 20 });
  }
  if (actor.stats.hp <= 0) {
    const waveOutcome = checkWaveOrBattleEnd(state, rng);
    return waveOutcome.status === "IN_PROGRESS" ? advanceToNextTurn(state, rng) : { actor: null, events, ...waveOutcome };
  }
  return { actor, events, status: state.status };
}

function tickStartOfTurnStatuses(state, actor) {
  const events = [], remaining = [];
  for (const st of actor.statuses) {
    if (st.type === "BURN" || st.type === "POISON") {
      const dmg = Math.max(1, Math.round(actor.stats.maxHp * st.value));
      actor.stats.hp = Math.max(0, actor.stats.hp - dmg);
      events.push({ type: "DOT", targetUid: actor.uid, status: st.type, amount: dmg });
    } else if (st.type === "REGEN" && actor.stats.hp > 0) {
      const heal = Math.max(1, Math.round(actor.stats.maxHp * st.value));
      actor.stats.hp = Math.min(actor.stats.maxHp, actor.stats.hp + heal);
      events.push({ type: "HOT", targetUid: actor.uid, status: "REGEN", amount: heal });
    }
    if (st.turns - 1 > 0) remaining.push({ ...st, turns: st.turns - 1 });
  }
  actor.statuses = remaining;
  return events;
}

function applyBossHitMechanics(state, actor, target, res, enemies) {
  if (!target.isBoss || target.stats.hp <= 0) return [];
  const mechIds = new Set((state.bossMechanics || []).map((m) => m.id));
  const triggered = [];
  if (!target.enraged && target.stats.hp <= target.stats.maxHp * 0.5) {
    target.enraged = true;
    pushStatus(target, { type: "ATK_UP", value: 0.25, turns: 3 });
    triggered.push("BOSS_ENRAGED");
    state.log.push(`${target.name} ENRAGED (+20% ATK, +10% SPD)!`);
  }
  if (mechIds.has("molten_carapace") && state.turnCount % 2 === 0 && actor.stats.hp > 0) {
    pushStatus(actor, { type: "BURN", value: 0.06, turns: 2 });
    triggered.push("MOLTEN_CARAPACE");
  }
  if (mechIds.has("astral_coil") && res.rpsRelation !== "ADVANTAGE") {
    target.actionGauge = Math.min(950, target.actionGauge + 200);
    triggered.push("ASTRAL_COIL");
  }
  if (mechIds.has("canopy_bulwark") && enemies.some((e) => e.uid !== target.uid && e.stats.hp > 0)) {
    const saved = Math.round(res.damage * 0.15);
    target.stats.hp = Math.min(target.stats.maxHp, target.stats.hp + saved);
    res.damage = Math.max(1, res.damage - saved);
    triggered.push("CANOPY_BULWARK");
  }
  return triggered;
}

export function executeTurnAction(state, skillId, targetUid = null, rng = Math.random) {
  const actor = getActiveActor(state);
  if (!actor || state.status !== "IN_PROGRESS") throw new Error("No active combatant or battle already ended.");

  const skill = SKILLS[skillId] || SKILLS[actor.basicSkillId];
  if (actor.energy < skill.energyCost) throw new Error(`Insufficient energy for ${skill.name}`);
  const cdRem = getSkillCooldownRemaining(actor, skill);
  if (cdRem > 0) throw new Error(`${skill.name} is on cooldown (${cdRem}t remaining)`);

  actor.energy = Math.min(actor.maxEnergy, Math.max(0, actor.energy - skill.energyCost + skill.energyGain));
  actor.turnsTaken = (actor.turnsTaken || 0) + 1;
  if (!actor.cooldowns) actor.cooldowns = { basic: 0, medium: 0, advanced: 0 };
  actor.cooldowns[getSkillTierKey(skill)] = skill.cooldown || 0;

  const allies = actor.side === "PLAYER" ? state.playerTeam : state.enemyTeam;
  const enemies = actor.side === "PLAYER" ? state.enemyTeam : state.playerTeam;
  const synergies = getSynergiesBySide(state);
  const targets = resolveTargets(skill, allies, enemies, targetUid);
  const actionResults = [];

  for (const target of targets) {
    if (skill.target === "ALL_ALLIES" || skill.target === "SINGLE_ALLY") {
      const heal = calculateHeal(actor, skill, rng, synergies[actor.side]);
      target.stats.hp = Math.min(target.stats.maxHp, target.stats.hp + heal);
      actionResults.push({ targetUid: target.uid, heal, appliedStatus: tryApplyStatus(target, skill.effect, rng, actor, skill) });
    } else {
      const res = calculateDamage(actor, target, skill, rng, synergies[actor.side], synergies[target.side], enemies);
      target.stats.hp = Math.max(0, target.stats.hp - res.damage);
      if (res.runeHeal > 0 && actor.stats.hp > 0) actor.stats.hp = Math.min(actor.stats.maxHp, actor.stats.hp + res.runeHeal);
      if (res.runeReflect > 0 && actor.stats.hp > 1) actor.stats.hp = Math.max(1, actor.stats.hp - res.runeReflect);
      if (res.runeGaugeGain > 0 && actor.stats.hp > 0) actor.actionGauge = Math.min(950, actor.actionGauge + res.runeGaugeGain);
      const bossProcs = applyBossHitMechanics(state, actor, target, res, enemies);
      const appliedStatus = target.stats.hp > 0 ? tryApplyStatus(target, skill.effect, rng, actor, skill) : null;
      actionResults.push({ targetUid: target.uid, ...res, bossProcs, appliedStatus });
    }
  }

  const outcome = checkWaveOrBattleEnd(state, rng);
  const nextTurn = outcome.status === "IN_PROGRESS" && !outcome.waveAdvanced ? advanceToNextTurn(state, rng) : null;
  return {
    actorUid: actor.uid, skillId: skill.id, skillName: skill.name,
    tier: skill.tier || 1, cooldownSet: skill.cooldown || 0, turnsTaken: actor.turnsTaken,
    effectivePower: Number(getEffectiveSkillPower(actor, skill).toFixed(2)),
    results: actionResults, ...outcome, nextTurn,
  };
}

function resolveTargets(skill, allies, enemies, targetUid) {
  const livingEnemies = enemies.filter((m) => m.stats.hp > 0);
  const livingAllies = allies.filter((m) => m.stats.hp > 0);
  if (skill.target === "ALL_ENEMIES") return livingEnemies;
  if (skill.target === "ALL_ALLIES") return livingAllies;
  if (skill.target === "SINGLE_ALLY") return [livingAllies.find((m) => m.uid === targetUid) || livingAllies[0]].filter(Boolean);
  const chosen = livingEnemies.find((m) => m.uid === targetUid) || livingEnemies[0];
  return chosen ? [chosen] : [];
}

function pushStatus(target, effect) {
  target.statuses = target.statuses.filter((s) => s.type !== effect.type);
  const applied = { type: effect.type, value: effect.value, turns: effect.turns };
  target.statuses.push(applied);
  return applied;
}

function tryApplyStatus(target, effect, rng, actor = null, skill = null) {
  if (!effect) return null;
  const eff = skill ? getEffectiveStatusChance(actor, skill) : Math.min(1.0, effect.chance);
  if (eff < 1.0 && rng() >= eff) return null;
  return pushStatus(target, effect);
}

function checkWaveOrBattleEnd(state, rng = Math.random) {
  if (!state.playerTeam.some((m) => m.stats.hp > 0)) {
    state.status = "DEFEAT";
    return { status: "DEFEAT", waveAdvanced: false };
  }
  if (!state.enemyTeam.some((m) => m.stats.hp > 0)) {
    if (state.waveIndex + 1 < state.totalWaves) {
      const nextTurn = loadWave(state, state.waveIndex + 1);
      return { status: "IN_PROGRESS", waveAdvanced: true, waveIndex: state.waveIndex, nextTurn };
    }
    state.status = "VICTORY";
    const raidDropRoll = state.runeDropTable ? rollBattleRuneDrop({ runeDropTable: state.runeDropTable, rewards: state.rewards }, rng) : null;
    return { status: "VICTORY", waveAdvanced: false, rewards: state.rewards, raidDrops: raidDropRoll?.runes || [] };
  }
  return { status: "IN_PROGRESS", waveAdvanced: false };
}

function isUsefulSupportSkill(skill, livingAllies) {
  return skill.effect?.type === "ATK_UP" || livingAllies.some((a) => a.stats.hp / a.stats.maxHp < 0.8);
}

export function chooseAiAction(state) {
  const actor = getActiveActor(state);
  if (!actor) return null;
  const allies = (actor.side === "PLAYER" ? state.playerTeam : state.enemyTeam).filter((m) => m.stats.hp > 0);
  const enemies = (actor.side === "PLAYER" ? state.enemyTeam : state.playerTeam).filter((m) => m.stats.hp > 0);
  let chosen = SKILLS[actor.basicSkillId];
  for (const sk of [SKILLS[actor.advancedSkillId || actor.specialSkillId], SKILLS[actor.mediumSkillId]].filter((s) => canUseSkill(actor, s))) {
    const isAlly = sk.target === "ALL_ALLIES" || sk.target === "SINGLE_ALLY";
    if (!isAlly || isUsefulSupportSkill(sk, allies)) { chosen = sk; break; }
  }
  if (chosen.target === "ALL_ALLIES" || chosen.target === "SINGLE_ALLY") {
    const wounded = [...allies].sort((a, b) => a.stats.hp / a.stats.maxHp - b.stats.hp / b.stats.maxHp)[0];
    return { skillId: chosen.id, targetUid: wounded?.uid || null };
  }
  const ranked = [...enemies].sort((a, b) =>
    getRpsAdvantage(chosen.element || actor.element, b.element).multiplier - getRpsAdvantage(chosen.element || actor.element, a.element).multiplier || a.stats.hp - b.stats.hp
  );
  return { skillId: chosen.id, targetUid: ranked[0]?.uid || null };
}

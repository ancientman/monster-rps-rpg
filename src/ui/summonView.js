// FORGE / SUMMON Dock View: 1x/5x Shard Summon with Pity, Monster-to-Monster Sacrifice Training & Star Ascension.
import { ELEMENT_META } from "../data/elements.js";
import {
  SUMMON_CONFIG, ensureSummonState, summonMonsters, previewSacrificeGain,
  sacrificeMonsterForTraining, ascendMonsterStar, getStarAscensionCost,
} from "../engine/summonForge.js";

function starStr(n = 1) {
  return "★".repeat(n) + "☆".repeat(Math.max(0, SUMMON_CONFIG.maxStars - n));
}

export function renderSummonView(saveData, state) {
  ensureSummonState(saveData);
  const pity = saveData.summonState.pity || 0;
  const pityPct = Math.min(100, Math.round((pity / SUMMON_CONFIG.pityThreshold) * 100));
  const target = saveData.roster.find((m) => m.uid === state.trainTargetUid) || saveData.roster[0];
  state.trainTargetUid = target?.uid || null;
  const tStars = target?.stars || 1;
  const ascendCost = getStarAscensionCost(tStars);
  const spares = saveData.spareMonsters || [];

  return `
    <section class="forge-altar-card">
      <div class="q-top">
        <span class="q-code">✨ SHARD SUMMON ALTAR</span>
        <span class="q-lvl">Pity ${pity}/${SUMMON_CONFIG.pityThreshold} (★3 Mythic)</span>
      </div>
      <div class="sbar-track"><div class="sbar-fill" style="width:${pityPct}%;background:linear-gradient(90deg,#ffd54f,#ff7043)"></div></div>
      <div class="xp-line">Soft pity boosts ★3 rate at 7+ pulls; pull 10 guarantees a ★3 Mythic/Champion duplicate!</div>
      <div class="summon-btn-row">
        <button class="btn-summon-one" data-summon-cnt="1" ${(saveData.shards || 0) < SUMMON_CONFIG.singleCost ? "disabled" : ""}>
          SUMMON 1× · ${SUMMON_CONFIG.singleCost}✦
        </button>
        <button class="btn-summon-five" data-summon-cnt="5" ${(saveData.shards || 0) < SUMMON_CONFIG.multiCost ? "disabled" : ""}>
          SUMMON 5× · ${SUMMON_CONFIG.multiCost}✦
        </button>
      </div>
      ${state.lastSummonPulls?.length ? `
        <div class="summon-results-grid">
          ${state.lastSummonPulls.map((p) => `
            <div class="summon-pull-card tier-${p.tierLabel.toLowerCase()}">
              <img src="${p.sprite}" alt="${p.name}" />
              <div class="pull-stars">${"★".repeat(p.stars)}</div>
              <div class="pull-name" style="color:${ELEMENT_META[p.element]?.color || "#fff"}">${p.name}</div>
              <div class="pull-tier">${p.tierLabel}</div>
            </div>`).join("")}
        </div>` : ""}
    </section>

    <section class="forge-altar-card">
      <div class="q-top">
        <span class="q-code">🔥 MONSTER-TO-MONSTER TRAINING & ASCENSION</span>
        <span class="q-lvl">${spares.length} Spares</span>
      </div>
      ${state.summonMsg ? `<div class="forge-msg">${state.summonMsg}</div>` : ""}

      <div class="xp-line">1. Pick Target Monster to Train or Ascend:</div>
      <div class="target-strip">
        ${saveData.roster.map((m) => `
          <button class="target-chip ${m.uid === target.uid ? "active" : ""}" data-train-target="${m.uid}" style="border-color:${ELEMENT_META[m.element].color}">
            <img src="${m.sprite}" alt="${m.name}" />
            <span>${m.name}</span>
            <small>Lv.${m.level} · ${m.stars || 1}★</small>
          </button>`).join("")}
      </div>

      ${target ? `
        <div class="ascend-panel">
          <div class="ascend-left">
            <strong style="color:${ELEMENT_META[target.element].color}">${target.name}</strong> · Lv.${target.level}
            <div class="ascend-stars">${starStr(tStars)} <span class="xp-line">(+${(tStars - 1) * 12}% Stats)</span></div>
            <div class="xp-line">HP ${target.stats.maxHp} · ATK ${target.stats.atk} · DEF ${target.stats.def} · SPD ${target.stats.spd}</div>
          </div>
          <button class="btn-forge-go" data-ascend-uid="${target.uid}" ${tStars >= SUMMON_CONFIG.maxStars || (saveData.shards || 0) < ascendCost ? "disabled" : ""}>
            ${tStars >= SUMMON_CONFIG.maxStars ? "MAX 5★" : `ASCEND ${tStars + 1}★ · ${ascendCost}✦`}
          </button>
        </div>` : ""}

      <div class="xp-line">2. Sacrifice Duplicate / Spare Monster into <strong>${target?.name}</strong>:</div>
      <div class="spare-list">
        ${spares.length ? spares.map((sp) => {
          const g = previewSacrificeGain(target, sp);
          const bonusTags = [
            `+${g.xp} XP`,
            g.bonusStar ? `+1★ ASCEND` : "",
            g.bonusSkill ? `+1 SKILL` : `+${g.dustBonus}✧`,
          ].filter(Boolean).join(" · ");
          return `
            <div class="mq-row ${g.exactDup ? "is-ready" : ""}">
              <img class="spare-thumb" src="${sp.sprite}" alt="${sp.name}" style="border-color:${ELEMENT_META[sp.element].color}" />
              <div class="mq-info">
                <div class="mq-title">${sp.name} <span class="mq-prog">${"★".repeat(sp.stars)} ${sp.tierLabel}</span></div>
                <div class="mq-rew">${bonusTags}</div>
              </div>
              <button class="btn-mq-claim ready" data-sac-spare="${sp.uid}">TRAIN</button>
            </div>`;
        }).join("") : `<div class="xp-line">Summon above to obtain duplicate/spare monsters for bulk XP & skill/star training!</div>`}
      </div>
    </section>`;
}

export function bindSummonViewEvents(root, ctx, saveData) {
  root.querySelectorAll("[data-summon-cnt]").forEach((b) => b.addEventListener("click", () => {
    const res = summonMonsters(saveData, Number(b.getAttribute("data-summon-cnt")));
    if (res.ok) {
      ctx.lastSummonPulls = res.results;
      ctx.summonMsg = `Summoned ${res.pulls}× (-${res.cost}✦)! Spares added to training vault.`;
      ctx.handlers.onSaveChanged?.();
      ctx.showHub(saveData);
    }
  }));
  root.querySelectorAll("[data-train-target]").forEach((b) => b.addEventListener("click", () => {
    ctx.trainTargetUid = b.getAttribute("data-train-target");
    ctx.showHub(saveData);
  }));
  root.querySelector("[data-ascend-uid]")?.addEventListener("click", (e) => {
    const res = ascendMonsterStar(saveData, e.currentTarget.getAttribute("data-ascend-uid"));
    if (res.ok) {
      ctx.summonMsg = `★ Ascended ${res.name} to ${res.newStars}★ (+12% Stats & ${res.skillUp.slot.toUpperCase()} R${res.skillUp.newRank})!`;
      ctx.handlers.onSaveChanged?.();
      ctx.showHub(saveData);
    }
  });
  root.querySelectorAll("[data-sac-spare]").forEach((b) => b.addEventListener("click", () => {
    const res = sacrificeMonsterForTraining(saveData, ctx.trainTargetUid, b.getAttribute("data-sac-spare"));
    if (res.ok) {
      const extras = [res.starUp ? `+1★ (${res.newStars}★)` : "", res.skillUp ? `${res.skillUp.slot.toUpperCase()} R${res.skillUp.newRank}` : "", res.levelUp ? `Lv.${res.levelUp.newLevel}` : ""].filter(Boolean).join(" · ");
      ctx.summonMsg = `Trained ${res.targetName} using ${res.spareName}: +${res.xpGranted} XP${extras ? ` · ${extras}` : ""}!`;
      ctx.handlers.onSaveChanged?.();
      ctx.showHub(saveData);
    }
  }));
}

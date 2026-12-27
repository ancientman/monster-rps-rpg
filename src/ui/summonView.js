// Ornate Monster Summon Altar, Live Dynamic Odds, Pity Bar, Piece Awakening Grid & Fodder Training.
import { MONSTER_SPECIES } from "../data/monsters.js";
import { ELEMENT_META } from "../data/elements.js";
import {
  SUMMON_CONFIG, ensureSummonState, getDynamicSummonRates, getStarAscensionCost,
  summonMonsters, previewSacrificeGain, sacrificeMonsterForTraining, ascendMonsterStar,
} from "../engine/summonForge.js";
import { getPiecesNeededForMonster, redeemMonsterPieces } from "../engine/progression.js";

const PIECE_ICON = "./assets/runes/soul_shard_piece.png";

function renderPieceAwakeningGrid(saveData) {
  const piecesMap = saveData.pieces || {};
  const rosterBySpecies = new Map((saveData.roster || []).map((m) => [m.speciesId, m]));
  const entries = Object.values(MONSTER_SPECIES).map((spec) => {
    const owned = piecesMap[spec.id] || 0;
    const unit = rosterBySpecies.get(spec.id) || null;
    const needed = getPiecesNeededForMonster(saveData, spec.id);
    const ready = needed > 0 && owned >= needed;
    const pct = needed > 0 ? Math.min(100, Math.round((owned / needed) * 100)) : 100;
    return { spec, owned, unit, needed, ready, pct };
  });
  entries.sort((a, b) => Number(b.ready) - Number(a.ready) || (b.owned - a.owned) || (Number(Boolean(a.unit)) - Number(Boolean(b.unit))));
  const shown = entries.filter((e) => e.owned > 0 || !e.unit).slice(0, 12);

  return `
    <section class="rpg-plaque piece-awaken-panel">
      <div class="q-top">
        <span class="q-code"><img class="inline-piece-ico" src="${PIECE_ICON}" alt="" /> MONSTER PIECE AWAKENING</span>
        <span class="q-lvl">${Object.values(piecesMap).reduce((s, n) => s + (n || 0), 0)} Total Pieces</span>
      </div>
      <div class="xp-line" style="margin:4px 0 8px">Collect pieces from Campaign, Raids & Idle Expeditions (10 unlock · 10/20/35/50 ★ Ascend).</div>
      <div class="piece-grid">
        ${shown.map(({ spec, owned, unit, needed, ready, pct }) => {
          const elCol = ELEMENT_META[spec.element]?.color || "#ffd54f";
          const actionLbl = needed === 0 ? "MAX ★★★★★" : unit ? `ASCEND ${"★".repeat((unit.stars || 1) + 1)}` : "AWAKEN";
          return `
            <article class="piece-card ${ready ? "is-ready" : ""} ${unit ? "is-owned" : "is-locked"}" style="border-color:${ready ? "#ffd54f" : elCol}">
              <div class="piece-card-top">
                <img class="piece-portrait" src="${spec.sprite}" alt="${spec.name}" />
                <div class="piece-meta">
                  <strong style="color:${elCol}">${spec.name}</strong>
                  <span class="piece-sub">${unit ? `${"★".repeat(unit.stars || 1)} Lv.${unit.level}` : "Locked Species"}</span>
                  <div class="piece-count-line">
                    <img class="inline-piece-ico sm" src="${PIECE_ICON}" alt="" />
                    <span>${owned}/${needed || "MAX"}</span>
                  </div>
                </div>
              </div>
              <div class="sbar-track"><div class="sbar-fill" style="width:${pct}%;background:${ready ? "#ffd54f" : elCol}"></div></div>
              <button class="btn-piece-awaken ${ready ? "ready" : ""}" data-redeem-piece="${spec.id}" ${ready ? "" : "disabled"}>
                ${ready ? `✦ ${actionLbl}` : needed === 0 ? "MAXED" : `${actionLbl} (${owned}/${needed})`}
              </button>
            </article>`;
        }).join("")}
      </div>
    </section>`;
}

export function renderSummonView(saveData, state) {
  ensureSummonState(saveData);
  const s = saveData.summonState;
  const rates = getDynamicSummonRates(s);
  const pityPct = Math.min(100, Math.round((s.pity / SUMMON_CONFIG.pityThreshold) * 100));
  const softActive = s.pity + 1 >= SUMMON_CONFIG.softPityStart;
  const shards = saveData.shards || 0;
  const spares = saveData.spareMonsters || [];
  const target = saveData.roster.find((m) => m.uid === state.trainTargetUid) || saveData.roster[0];
  state.trainTargetUid = target?.uid || null;
  const starCost = target ? getStarAscensionCost(target.stars || 1) : 40;
  const maxed = (target?.stars || 1) >= SUMMON_CONFIG.maxStars;

  return `
    <section class="summon-altar-hero">
      <div class="summon-hero-banner">
        <div class="q-top">
          <span class="q-code">✦ CELESTIAL SUMMON ALTAR</span>
          <span class="shards-pill">✦ ${shards} Shards</span>
        </div>
        <h2 class="summon-hero-title">Summon Guardians &amp; Awaken Stars</h2>
        <div class="pity-wrap ${softActive ? "is-soft-pity" : ""}">
          <div class="pity-labels">
            <span>MYTHIC PITY ${s.pity}/${SUMMON_CONFIG.pityThreshold}${softActive ? " · BOOST ACTIVE!" : ""}</span>
            <span>Pulls: ${s.totalPulls}</span>
          </div>
          <div class="pity-track"><div class="pity-fill" style="width:${pityPct}%"></div></div>
        </div>
        <div class="odds-strip" aria-label="Live Dynamic Summon Drop Odds">
          <span class="odds-chip rar-mythic">MYTHIC ${Math.round(rates.MYTHIC * 100)}%</span>
          <span class="odds-chip rar-epic">EPIC ${Math.round(rates.EPIC * 100)}%</span>
          <span class="odds-chip rar-rare">RARE ${Math.round(rates.RARE * 100)}%</span>
          <span class="odds-chip rar-common">COMMON ${Math.round(rates.COMMON * 100)}%</span>
        </div>
      </div>

      <div class="summon-hero-body">
        <div class="summon-btn-row">
          <button class="btn-summon-one" data-summon-count="1" ${shards < SUMMON_CONFIG.singleCost ? "disabled" : ""}>
            SUMMON 1× · ${SUMMON_CONFIG.singleCost}✦
          </button>
          <button class="btn-summon-five" data-summon-count="5" ${shards < SUMMON_CONFIG.multiCost ? "disabled" : ""}>
            SUMMON 5× · ${SUMMON_CONFIG.multiCost}✦
          </button>
        </div>

        ${state.summonMsg ? `<div class="forge-msg">${state.summonMsg}</div>` : ""}

        ${state.lastSummonPulls?.length ? `
          <div class="summon-results-grid">
            ${state.lastSummonPulls.map((p, idx) => {
              const rarCls = (p.rarity || p.tierLabel || "COMMON").toLowerCase();
              return `
                <div class="summon-pull-card card-reveal tier-${p.tierLabel.toLowerCase()} rar-${rarCls}" style="animation-delay:${idx * 75}ms">
                  ${p.isNewUnlock ? `<span class="pull-new-tag">NEW!</span>` : ""}
                  <img src="${p.sprite}" alt="${p.name}" />
                  <div class="pull-stars">${"★".repeat(p.stars)}</div>
                  <div class="pull-name">${p.name}</div>
                  <div class="pull-tier">${p.rarity || p.tierLabel}</div>
                </div>`;
            }).join("")}
          </div>` : ""}
      </div>
    </section>

    ${renderPieceAwakeningGrid(saveData)}

    <section class="ascend-panel">
      <div class="q-top">
        <span class="q-code">⚡ FODDER TRAINING &amp; STAR ASCENSION</span>
        <span class="q-lvl">${spares.length} Spares</span>
      </div>
      <div class="target-strip">
        ${saveData.roster.map((m) => `
          <button class="target-chip ${m.uid === target?.uid ? "active" : ""}" data-train-target="${m.uid}"
                  style="border-color:${ELEMENT_META[m.element]?.color || "#556"}">
            <img src="${m.sprite}" alt="${m.name}" />
            <span>${m.name}</span>
            <small>${"★".repeat(m.stars || 1)} Lv.${m.level}</small>
          </button>`).join("")}
      </div>

      ${target ? `
        <div class="drawer-bonus-bar" style="margin:8px 0">
          <div class="q-top">
            <strong style="color:${ELEMENT_META[target.element]?.color}">${target.name} · Lv.${target.level}</strong>
            <button class="btn-shard-upg" data-ascend-star="${target.uid}" ${maxed || shards < starCost ? "disabled" : ""}>
              ${maxed ? "MAX ★★★★★" : `Ascend ★${(target.stars || 1) + 1} · ${starCost}✦`}
            </button>
          </div>
          <div class="ascend-stars">${"★".repeat(target.stars || 1)}${"☆".repeat(SUMMON_CONFIG.maxStars - (target.stars || 1))} (+${Math.round(((target.stars || 1) - 1) * 12)}% Stats)</div>
        </div>` : ""}

      <div class="spare-list">
        ${spares.length ? spares.map((sp) => {
          const g = previewSacrificeGain(target, sp);
          return `
            <div class="rune-row" style="border-color:${ELEMENT_META[sp.element]?.color || "#456"}">
              <img class="spare-thumb" src="${sp.sprite}" alt="${sp.name}" />
              <div class="rune-row-main">
                <strong>${sp.name} ${"★".repeat(sp.stars)}</strong>
                <div class="xp-line">+${g.xp} XP${g.bonusStar ? " · +1★" : ""}${g.bonusSkill ? " · +1 Skill" : ` · +${g.dustBonus}✧`}</div>
              </div>
              <button class="btn-forge-mini" data-consume-spare="${sp.uid}">FUSE</button>
            </div>`;
        }).join("") : `<div class="xp-line">Summon duplicate monsters to stock fodder for fusion training.</div>`}
      </div>
    </section>`;
}

export function bindSummonViewEvents(root, ctx, saveData) {
  root.querySelectorAll("[data-summon-count]").forEach((b) => b.addEventListener("click", () => {
    const res = summonMonsters(saveData, Number(b.getAttribute("data-summon-count")));
    if (!res.ok) { ctx.summonMsg = `Need ${res.cost} Shards to summon.`; ctx.showHub(saveData); return; }
    ctx.lastSummonPulls = res.results;
    const mythics = res.results.filter((r) => r.rarity === "MYTHIC").length;
    const unlocks = res.results.filter((r) => r.isNewUnlock).length;
    ctx.summonMsg = `Summoned ${res.pulls}× (-${res.cost}✦)${unlocks ? ` · ${unlocks} New Unlocked!` : ""}${mythics ? ` · ✦ ${mythics} MYTHIC!` : ""}`;
    ctx._fxAction = "SHEEN";
    ctx.handlers.onSaveChanged?.();
    ctx.showHub(saveData);
  }));
  root.querySelectorAll("[data-redeem-piece]").forEach((b) => b.addEventListener("click", () => {
    const res = redeemMonsterPieces(saveData, b.getAttribute("data-redeem-piece"));
    if (res.ok) {
      ctx.summonMsg = res.action === "UNLOCK"
        ? `Awakened ${res.monster.name} into your Barracks! (-${res.spent} Pieces)`
        : `Ascended ${res.monster.name} to ${"★".repeat(res.newStars)}! (-${res.spent} Pieces)`;
      ctx._fxAction = "SHEEN";
      ctx.handlers.onSaveChanged?.();
      ctx.showHub(saveData);
    }
  }));
  root.querySelectorAll("[data-train-target]").forEach((b) => b.addEventListener("click", () => {
    ctx.trainTargetUid = b.getAttribute("data-train-target");
    ctx.showHub(saveData);
  }));
  root.querySelector("[data-ascend-star]")?.addEventListener("click", (e) => {
    const res = ascendMonsterStar(saveData, e.currentTarget.getAttribute("data-ascend-star"));
    if (res.ok) {
      ctx.summonMsg = `Ascended ${res.name} to ${"★".repeat(res.newStars)}! (+1 ${res.skillUp.slot.toUpperCase()} Rank)`;
      ctx._fxAction = "SHEEN";
      ctx.handlers.onSaveChanged?.();
      ctx.showHub(saveData);
    }
  });
  root.querySelectorAll("[data-consume-spare]").forEach((b) => b.addEventListener("click", () => {
    const res = sacrificeMonsterForTraining(saveData, ctx.trainTargetUid, b.getAttribute("data-consume-spare"));
    if (res.ok) {
      ctx.summonMsg = `Fused ${res.spareName} → ${res.targetName}: +${res.xpGranted} XP${res.starUp ? ` · ★${res.newStars}!` : ""}${res.skillUp ? ` · +1 ${res.skillUp.slot.toUpperCase()}` : ""}`;
      ctx._fxAction = "SHEEN";
      ctx.handlers.onSaveChanged?.();
      ctx.showHub(saveData);
    }
  }));
}

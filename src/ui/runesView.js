// RUNES Dock View: Class/Rarity Filters, Equipped-On Badges, 3 Same-Rarity Sacrifice Forge Tray & Mini-Quest Claims.
import { RUNE_CLASSES, RUNE_RARITIES, RUNE_RARITY_ORDER } from "../data/runes.js";
import { MINI_QUESTS } from "../data/miniQuests.js";
import { forgeSacrificeRunes, claimMiniQuestReward, ensureRuneAndQuestState } from "../engine/runeForge.js";

const CLASS_FILTERS = ["ALL", ...Object.keys(RUNE_CLASSES)];
const RARITY_FILTERS = ["ALL", ...RUNE_RARITY_ORDER];

function formatStats(stats = {}) {
  const lbl = { atkPct: "ATK", hpPct: "HP", defPct: "DEF", spdPct: "SPD", critRate: "CRIT", critDmg: "CDMG" };
  return Object.entries(stats).filter(([, v]) => v > 0).map(([k, v]) => `+${Math.round(v * 100)}% ${lbl[k] || k}`).join(" · ");
}

export function renderRunesView(saveData, state) {
  ensureRuneAndQuestState(saveData);
  const runes = saveData.runes || [];
  const trayIds = (state.runeTrayIds || []).filter((id) => runes.some((r) => r.uid === id));
  state.runeTrayIds = trayIds;
  const trayRunes = trayIds.map((id) => runes.find((r) => r.uid === id)).filter(Boolean);
  const lockedRarity = trayRunes[0]?.rarity || null;
  const rarCfg = lockedRarity ? RUNE_RARITIES[lockedRarity] : null;
  const nextRar = rarCfg?.nextRarity ? RUNE_RARITIES[rarCfg.nextRarity] : rarCfg;
  const dustCost = rarCfg ? rarCfg.forgeDustCost : 0;
  const canForge = !state.runeRolling && trayRunes.length === 3 && (saveData.runeDust || 0) >= dustCost;

  const filtered = runes.filter(
    (r) => (state.runeClassFilter === "ALL" || r.classId === state.runeClassFilter) &&
           (state.runeRarityFilter === "ALL" || r.rarity === state.runeRarityFilter)
  );

  return `
    <section class="forge-altar-card ${state.runeRolling ? "is-rolling" : ""}">
      <div class="q-top">
        <span class="q-code">✦ SACRIFICE FORGE ALTAR (3 SAME RARITY → +1 TIER)</span>
        <span class="q-lvl">✧ ${saveData.runeDust || 0} Dust</span>
      </div>
      <div class="forge-tray-slots">
        ${[0, 1, 2].map((i) => {
          const r = trayRunes[i];
          return `
            <button class="forge-tray-slot ${r ? `filled rar-${r.rarity.toLowerCase()}` : ""}" ${r ? `data-tray-toggle="${r.uid}"` : "disabled"}
                    style="border-color:${r ? r.color : "#39506a"}">
              <span class="tray-ico">${state.runeRolling ? "🌀" : r ? r.icon : "+"}</span>
              <span class="tray-lbl">${r ? r.classId : `SLOT ${i + 1}`}</span>
            </button>`;
        }).join("")}
      </div>
      <div class="forge-altar-footer">
        <span class="xp-line">
          ${state.runeRolling
            ? "Channeling Rune Dust..."
            : lockedRarity
              ? `3× ${lockedRarity} → <strong style="color:${nextRar?.color}">${nextRar?.label || "MYTHIC+"}</strong> · Cost ${dustCost}✧`
              : "Select 3 runes of the same rarity below"}
        </span>
        <div class="q-actions">
          ${trayIds.length ? `<button class="btn-forge-pick" data-tray-clear="1">Clear</button>` : ""}
          <button class="btn-forge-go" data-altar-forge="1" ${canForge ? "" : "disabled"}>
            ${state.runeRolling ? "FORGING..." : `FORGE (${trayRunes.length}/3)`}
          </button>
        </div>
      </div>
      ${state.lastForgedRune ? renderForgedReveal(state.lastForgedRune, state.lastForgeNote) : ""}
    </section>

    <section class="mini-quests-card">
      <div class="q-top"><span class="q-code">⚡ MINI-QUESTS (RUNES & SHARDS)</span><span class="q-lvl">${saveData.miniQuests.claimedIds.length}/${MINI_QUESTS.length} Claimed</span></div>
      <div class="mq-list">
        ${MINI_QUESTS.map((mq) => {
          const cur = Math.min(mq.target, saveData.miniQuests.progress?.[mq.metric] || 0);
          const claimed = saveData.miniQuests.claimedIds.includes(mq.id);
          const ready = !claimed && cur >= mq.target;
          const pct = Math.round((cur / mq.target) * 100);
          return `
            <div class="mq-row ${ready ? "is-ready" : ""} ${claimed ? "is-claimed" : ""}">
              <div class="mq-info">
                <div class="mq-title">${mq.title} <span class="mq-prog">${cur}/${mq.target}</span></div>
                <div class="xp-line">${mq.description}</div>
                <div class="sbar-track" style="margin-top:4px"><div class="sbar-fill" style="width:${pct}%;background:${claimed ? "#607d8b" : "#ffd54f"}"></div></div>
                <div class="mq-rew">+${mq.rewards.shards}✦ · +${mq.rewards.runeDust}✧ · ${mq.rewards.runeRarity} Rune</div>
              </div>
              <button class="btn-mq-claim ${ready ? "ready" : ""}" data-claim-mq="${mq.id}" ${ready ? "" : "disabled"}>
                ${claimed ? "✓ DONE" : ready ? "CLAIM" : `${pct}%`}
              </button>
            </div>`;
        }).join("")}
      </div>
    </section>

    <section class="rune-vault-hdr">
      <div class="rune-vault-banner">
        <h3 class="roster-heading">Rune Vault (${filtered.length}/${runes.length})</h3>
        <span class="q-code">✦ RELIC SANCTUM</span>
      </div>
      <div class="rune-vault-filters">
        <div class="filter-bar" style="width:100%">
          ${CLASS_FILTERS.map((c) => `<button class="filter-pill ${state.runeClassFilter === c ? "active" : ""}" data-rclass-filter="${c}">${c}</button>`).join("")}
        </div>
        <div class="filter-bar" style="width:100%">
          ${RARITY_FILTERS.map((r) => `<button class="filter-pill rar-pill-${r.toLowerCase()} ${state.runeRarityFilter === r ? "active" : ""}" data-rrarity-filter="${r}">${r}</button>`).join("")}
        </div>
      </div>
    </section>

    <div class="rune-cards-grid">
      ${filtered.length ? filtered.map((r) => {
        const owner = r.equippedToUid ? saveData.roster.find((m) => m.uid === r.equippedToUid) : null;
        const inTray = trayIds.includes(r.uid);
        const mismatch = Boolean(lockedRarity && r.rarity !== lockedRarity && !inTray);
        return `
          <article class="rune-vault-card rar-${r.rarity.toLowerCase()} ${inTray ? "in-tray" : ""}" style="border-color:${r.color}">
            <div class="foil-top">
              <span class="rune-rar-tag" style="color:${r.color}">${r.rarity}</span>
              ${owner ? `<span class="equipped-on-badge">🛡 ${owner.name}</span>` : `<span class="xp-line">Unbound</span>`}
            </div>
            <div class="rune-card-head"><span class="rune-card-ico">${r.icon}</span><strong>${r.name}</strong></div>
            <div class="xp-line">${formatStats(r.stats)}</div>
            <div class="syn-tag" style="align-self:flex-start">✦ ${r.synergyTag}</div>
            <button class="btn-tray-pick ${inTray ? "selected" : ""}" data-tray-toggle="${r.uid}" ${mismatch || (!inTray && trayIds.length >= 3) ? "disabled" : ""}>
              ${inTray ? "✓ IN TRAY" : mismatch ? `Need ${lockedRarity}` : "+ SACRIFICE"}
            </button>
          </article>`;
      }).join("") : `<div class="quest-card"><div class="xp-line">No runes match the current Class/Rarity filters.</div></div>`}
    </div>`;
}

function renderForgedReveal(rune, note = "") {
  return `
    <div class="forged-reveal rar-${rune.rarity.toLowerCase()}" style="border-color:${rune.color}">
      <div class="reveal-ico">${rune.icon}</div>
      <div class="reveal-info">
        <div class="q-code" style="color:${rune.color}">${note || "FORGE SUCCESS!"}</div>
        <strong>${rune.name}</strong>
        <div class="xp-line">${formatStats(rune.stats)} · ✦ ${rune.synergyTag}</div>
      </div>
    </div>`;
}

export function bindRunesViewEvents(root, ctx, saveData) {
  root.querySelectorAll("[data-rclass-filter]").forEach((b) => b.addEventListener("click", () => {
    ctx.runeClassFilter = b.getAttribute("data-rclass-filter"); ctx.showHub(saveData);
  }));
  root.querySelectorAll("[data-rrarity-filter]").forEach((b) => b.addEventListener("click", () => {
    ctx.runeRarityFilter = b.getAttribute("data-rrarity-filter"); ctx.showHub(saveData);
  }));
  root.querySelectorAll("[data-tray-toggle]").forEach((b) => b.addEventListener("click", () => {
    const id = b.getAttribute("data-tray-toggle");
    if (ctx.runeTrayIds.includes(id)) ctx.runeTrayIds = ctx.runeTrayIds.filter((x) => x !== id);
    else if (ctx.runeTrayIds.length < 3) ctx.runeTrayIds = [...ctx.runeTrayIds, id];
    ctx.showHub(saveData);
  }));
  root.querySelector("[data-tray-clear]")?.addEventListener("click", () => {
    ctx.runeTrayIds = []; ctx.showHub(saveData);
  });
  root.querySelector("[data-altar-forge]")?.addEventListener("click", () => {
    if (ctx.runeRolling || ctx.runeTrayIds.length !== 3) return;
    ctx.runeRolling = true;
    ctx.lastForgedRune = null;
    ctx.showHub(saveData);
    setTimeout(() => {
      const res = forgeSacrificeRunes(saveData, ctx.runeTrayIds);
      ctx.runeRolling = false;
      ctx.runeTrayIds = [];
      if (res.ok) {
        ctx.lastForgedRune = res.forgedRune;
        ctx.lastForgeNote = `FORGED ${res.forgedRune.rarity} RUNE (-${res.dustCost}✧)`;
        ctx.handlers.onSaveChanged?.();
      }
      ctx.showHub(saveData);
    }, 550);
  });
  root.querySelectorAll("[data-claim-mq]").forEach((b) => b.addEventListener("click", () => {
    const res = claimMiniQuestReward(saveData, b.getAttribute("data-claim-mq"));
    if (res.ok) {
      if (res.rune) {
        ctx.lastForgedRune = res.rune;
        ctx.lastForgeNote = `MINI-QUEST REWARD: +${res.shards}✦ +${res.runeDust}✧`;
      }
      ctx.handlers.onSaveChanged?.();
      ctx.showHub(saveData);
    }
  }));
}

// EXPLORE View: Monster & Rune Explorer with Element/Rarity Filters, Lore Previews & Tap-to-Open Totem Inspection.
import { MONSTER_SPECIES } from "../data/monsters.js";
import { ELEMENT_META } from "../data/elements.js";
import { RUNE_CLASSES, RUNE_RARITIES, RUNE_RARITY_ORDER } from "../data/runes.js";
import { renderRuneArt } from "./monsterCard.js";

const ELEMENTS = ["ALL", "PYRO", "VERDANT", "TIDE"];
const RARITIES = ["ALL", ...RUNE_RARITY_ORDER];

function formatBaseStats(baseStats = {}, mult = 1) {
  const lbl = { atkPct: "ATK", hpPct: "HP", defPct: "DEF", spdPct: "SPD", critRate: "CRIT", critDmg: "CDMG", bonusDmg: "DMG", dmgReduction: "MIT", healPct: "HEAL", statusChance: "PROC" };
  return Object.entries(baseStats)
    .filter(([k, v]) => v > 0 && lbl[k])
    .slice(0, 3)
    .map(([k, v]) => `+${Math.round(v * mult * 100)}% ${lbl[k]}`)
    .join(" · ");
}

export function renderExploreView(saveData, state) {
  const mode = state.exploreMode || "MONSTERS";
  const elFilter = state.exploreElem || "ALL";
  const rarFilter = state.exploreRarity || "ALL";
  const rosterBySpecies = new Map((saveData.roster || []).map((m) => [m.speciesId, m]));
  const runeCounts = (saveData.runes || []).reduce((acc, r) => {
    const cid = r.classId || r.runeClass;
    acc[cid] = (acc[cid] || 0) + 1;
    return acc;
  }, {});

  const allSpecies = Object.values(MONSTER_SPECIES).filter((sp) => {
    if (elFilter !== "ALL" && sp.element !== elFilter) return false;
    if (rarFilter !== "ALL") {
      const tier = (sp.baseStats?.maxHp || 0) >= 1450 || ["garuda", "kaliya", "yali", "makara", "vajraketu", "nidhira", "vanaheimr_stag", "agnirok"].includes(sp.id)
        ? "MYTHIC" : (sp.baseStats?.maxHp || 0) >= 1180 ? "EPIC" : (sp.baseStats?.maxHp || 0) >= 1000 ? "RARE" : "COMMON";
      if (tier !== rarFilter) return false;
    }
    return true;
  });

  const previewRarity = rarFilter === "ALL" ? "MYTHIC" : rarFilter;
  const previewMult = RUNE_RARITIES[previewRarity]?.mult || 1;
  const allRuneClasses = Object.values(RUNE_CLASSES).filter((rc) => {
    if (elFilter !== "ALL" && rc.element && rc.element !== elFilter) return false;
    return true;
  });

  return `
    <section class="explore-hdr-card">
      <div class="explore-hdr-banner">
        <div class="q-top">
          <span class="q-code">🧭 CODEX EXPLORER</span>
          <span class="q-lvl">${saveData.roster.length}/${Object.keys(MONSTER_SPECIES).length} Spirits · ${Object.keys(RUNE_CLASSES).length} Relics</span>
        </div>
        <h2 class="summon-hero-title">Monster &amp; Mythic Rune Atlas</h2>
        <div class="explore-mode-tabs">
          <button class="drawer-tab ${mode === "MONSTERS" ? "active" : ""}" data-explore-mode="MONSTERS">🐉 MONSTERS (${Object.keys(MONSTER_SPECIES).length})</button>
          <button class="drawer-tab ${mode === "RUNES" ? "active" : ""}" data-explore-mode="RUNES">💎 RUNES (${Object.keys(RUNE_CLASSES).length})</button>
        </div>
      </div>
      <div class="rune-vault-filters">
        <div class="filter-bar" style="width:100%">
          ${ELEMENTS.map((el) => `<button class="filter-pill el-${el.toLowerCase()} ${elFilter === el ? "active" : ""}" data-explore-el="${el}">${el}</button>`).join("")}
        </div>
        <div class="filter-bar" style="width:100%">
          ${RARITIES.map((r) => `<button class="filter-pill rar-pill-${r.toLowerCase()} ${rarFilter === r ? "active" : ""}" data-explore-rar="${r}">${r}</button>`).join("")}
        </div>
      </div>
    </section>

    ${mode === "MONSTERS" ? `
      <div class="explore-grid">
        ${allSpecies.map((sp) => {
          const owned = rosterBySpecies.get(sp.id);
          const elCol = ELEMENT_META[sp.element]?.color || "#ffd54f";
          const sockCount = (owned?.equippedRuneIds || []).filter(Boolean).length;
          return `
            <article class="explore-card ${owned ? "is-owned" : "is-locked"}" style="border-color:${elCol}">
              <button class="explore-card-tap" data-explore-totem="${sp.id}" title="Open Totem Triad & Lore">
                <div class="foil-top">
                  <span class="foil-cat">${sp.category || "GUARDIAN"}</span>
                  <span class="foil-elem" style="color:${elCol}">${sp.element}</span>
                  <span class="foil-lv">${owned ? `Lv.${owned.level}` : "LOCKED"}</span>
                </div>
                <div class="explore-art-wrap">
                  <img src="${sp.sprite}" alt="${sp.name}" />
                  ${owned ? `<span class="explore-totem-pill">✦ ${sockCount}/3 TOTEM</span>` : `<span class="explore-totem-pill muted">PREVIEW</span>`}
                </div>
                <div class="foil-name" style="color:${elCol}">${sp.name}</div>
                <div class="foil-title">${sp.title || sp.role}</div>
                <p class="foil-lore">${sp.lore || "Ancient elemental spirit of the Dhamasha realm."}</p>
              </button>
            </article>`;
        }).join("") || `<div class="rpg-plaque"><div class="xp-line">No monsters match these filters.</div></div>`}
      </div>
    ` : `
      <div class="explore-grid">
        ${allRuneClasses.map((rc) => {
          const rarCol = RUNE_RARITIES[previewRarity]?.color || rc.color;
          const ownedQty = runeCounts[rc.id] || 0;
          return `
            <article class="explore-card explore-rune-card rar-${previewRarity.toLowerCase()}" style="border-color:${rarCol}">
              <div class="foil-top">
                <span class="rune-rar-tag" style="color:${rarCol}">${previewRarity}</span>
                <span class="foil-lv">${ownedQty} Owned</span>
              </div>
              <div class="explore-rune-art">
                ${renderRuneArt(rc, "explore-rune-img")}
              </div>
              <div class="foil-name" style="color:${rc.color}">${rc.name}</div>
              <div class="xp-line" style="text-align:center">${formatBaseStats(rc.baseStats, previewMult)}</div>
              <p class="foil-lore">${rc.description}</p>
              <div class="syn-tag" style="align-self:center;margin-top:auto">✦ ${rc.synergyTag} · ${rc.element || "ANY"}</div>
            </article>`;
        }).join("")}
      </div>
    `}`;
}

export function bindExploreViewEvents(root, ctx, saveData) {
  root.querySelectorAll("[data-explore-mode]").forEach((b) => b.addEventListener("click", () => {
    ctx.exploreMode = b.getAttribute("data-explore-mode");
    ctx.showHub(saveData);
  }));
  root.querySelectorAll("[data-explore-el]").forEach((b) => b.addEventListener("click", () => {
    ctx.exploreElem = b.getAttribute("data-explore-el");
    ctx.showHub(saveData);
  }));
  root.querySelectorAll("[data-explore-rar]").forEach((b) => b.addEventListener("click", () => {
    ctx.exploreRarity = b.getAttribute("data-explore-rar");
    ctx.showHub(saveData);
  }));
  root.querySelectorAll("[data-explore-totem]").forEach((b) => b.addEventListener("click", () => {
    const spId = b.getAttribute("data-explore-totem");
    const owned = saveData.roster.find((m) => m.speciesId === spId);
    if (owned) {
      ctx.drawerUid = owned.uid;
      ctx.drawerTab = "RUNES";
      ctx.explorePreviewSpeciesId = null;
    } else {
      ctx.drawerUid = null;
      ctx.explorePreviewSpeciesId = spId;
    }
    ctx._fxAction = "SNAP";
    ctx.showHub(saveData);
  }));
}

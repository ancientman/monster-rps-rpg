// Monster Rune, Lore & 3-Tier Skill Drawer Modal (3 Rune Sockets, Equip/Swap, Forge, Lore & Upgrades).
import { ELEMENT_META } from "../data/elements.js";
import { SKILLS } from "../data/skills.js";
import { getEffectiveStatusChance } from "../engine/combatMath.js";
import {
  getXpForNextLevel, getSkillRank, getSkillUpgradeCost, getScaledSkillPower,
  getMonsterRuneBonuses, forgeSacrificeRunes,
} from "../engine/progression.js";
import { renderRuneArt, renderTotemTriadStage } from "./monsterCard.js";

const SHARD_TRAIN_COST = 20;
const SHARD_TRAIN_XP = 180;
const SOCKET_COUNT = 3;

export function setMonsterRuneSocket(saveData, monsterUid, socketIdx, runeUid) {
  const monster = saveData.roster.find((m) => m.uid === monsterUid);
  if (!monster) return false;
  if (!Array.isArray(monster.equippedRuneIds)) monster.equippedRuneIds = [];
  while (monster.equippedRuneIds.length < SOCKET_COUNT) monster.equippedRuneIds.push(null);

  const prevInSlot = monster.equippedRuneIds[socketIdx];
  if (prevInSlot) {
    const oldRune = (saveData.runes || []).find((r) => r.uid === prevInSlot);
    if (oldRune) oldRune.equippedToUid = null;
  }

  if (!runeUid) {
    monster.equippedRuneIds[socketIdx] = null;
    return true;
  }

  const rune = (saveData.runes || []).find((r) => r.uid === runeUid);
  if (!rune) return false;
  if (rune.equippedToUid) {
    const prevOwner = saveData.roster.find((m) => m.uid === rune.equippedToUid);
    if (prevOwner?.equippedRuneIds) {
      prevOwner.equippedRuneIds = prevOwner.equippedRuneIds.map((id) => (id === runeUid ? null : id));
    }
  }
  monster.equippedRuneIds = monster.equippedRuneIds.map((id) => (id === runeUid ? null : id));
  monster.equippedRuneIds[socketIdx] = runeUid;
  rune.equippedToUid = monsterUid;
  return true;
}

function formatRuneStats(stats = {}) {
  const map = { atkPct: "ATK", hpPct: "HP", defPct: "DEF", spdPct: "SPD", critRate: "CRIT", critDmg: "CDMG" };
  return Object.entries(stats)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `+${Math.round(v * 100)}% ${map[k] || k}`)
    .join(" · ");
}

export function renderMonsterDrawer(saveData, monster, { tab = "RUNES", activeSocket = 0, forgeSelection = [], forgeMsg = "" } = {}) {
  if (!monster) return "";
  const elemColor = ELEMENT_META[monster.element]?.color || "#ffd54f";
  const runes = saveData.runes || [];
  const socketIds = Array.from({ length: SOCKET_COUNT }, (_, i) => monster.equippedRuneIds?.[i] || null);
  const bonuses = getMonsterRuneBonuses(monster, runes);

  return `
    <div class="drawer-backdrop" data-close-drawer="1">
      <div class="monster-drawer" onclick="event.stopPropagation()">
        <div class="drawer-hdr">
          <img class="drawer-portrait" src="${monster.sprite}" alt="${monster.name}" style="border-color:${elemColor}" />
          <div class="drawer-id">
            <h2 style="color:${elemColor}">${monster.name} <span class="cat-chip">${monster.category || monster.role}</span></h2>
            <div class="drawer-title">${monster.title || monster.role}</div>
            <div class="xp-line">${monster.element} · ${monster.preferredLine} · Lv.${monster.level} (XP ${monster.xp}/${getXpForNextLevel(monster.level)})</div>
          </div>
          <button class="drawer-close" data-close-drawer="1" aria-label="Close">✕</button>
        </div>

        <div class="drawer-tabs">
          <button class="drawer-tab ${tab === "RUNES" ? "active" : ""}" data-drawer-tab="RUNES">RUNES (${socketIds.filter(Boolean).length}/3)</button>
          <button class="drawer-tab ${tab === "LORE" ? "active" : ""}" data-drawer-tab="LORE">LORE & 3-TIER SKILLS</button>
        </div>

        <div class="drawer-body">
          ${tab === "RUNES"
            ? renderRuneTab(saveData, monster, runes, socketIds, bonuses, activeSocket, forgeSelection, forgeMsg)
            : renderLoreSkillsTab(saveData, monster)}
        </div>
      </div>
    </div>`;
}

function renderRuneTab(saveData, monster, runes, socketIds, bonuses, activeSocket, forgeSelection, forgeMsg) {
  const activeRuneId = socketIds[activeSocket];
  const bonusSummary = formatRuneStats(bonuses.pct || bonuses) || "No rune bonuses active yet";
  const tagsHtml = bonuses.activeTags.length
    ? bonuses.activeTags.map((t) => `<span class="syn-tag">✦ ${t}</span>`).join("")
    : `<span class="syn-tag muted">Link 2–3 matching runes for Triad resonance</span>`;

  return `
    ${renderTotemTriadStage(monster, runes, activeSocket, { socketAttr: "data-pick-socket" })}
    <div class="drawer-bonus-bar">
      <div class="q-top">
        <span class="xp-line">${bonusSummary}</span>
        ${activeRuneId ? `<button class="btn-shard-upg" data-unequip-socket="${activeSocket}">Unequip S${activeSocket + 1}</button>` : ""}
      </div>
      <div class="synergy-badges" style="margin-top:4px">${tagsHtml}</div>
    </div>

    <div class="drawer-sec-hdr">
      <span>Tap Vault → Socket ${activeSocket + 1} (${runes.length})</span>
      <button class="btn-forge-mini" data-forge-run="1" ${forgeSelection.length !== 3 ? "disabled" : ""}>Forge 3→1 (${forgeSelection.length}/3)</button>
    </div>
    ${forgeMsg ? `<div class="forge-msg">${forgeMsg}</div>` : ""}
    <div class="rune-vault-list">
      ${runes.length ? runes.map((r) => {
        const ownerUid = r.equippedBy || r.equippedToUid;
        const owner = ownerUid ? saveData.roster.find((m) => m.uid === ownerUid) : null;
        const isHere = activeRuneId === r.uid;
        const inForge = forgeSelection.includes(r.uid);
        return `
          <div class="rune-row rm-pick-row rar-${r.rarity.toLowerCase()}" style="border-color:${r.color}">
            ${renderRuneArt(r, "rm-row-img")}
            <div class="rune-row-main">
              <strong style="color:${r.color}">${r.name}</strong>
              <div class="xp-line">${formatRuneStats(r.stats)} · ✦ ${r.synergyTag}</div>
              ${owner ? `<div class="rune-owner">Linked: ${owner.name}</div>` : ""}
            </div>
            <div class="rune-row-btns">
              <button class="btn-shard-upg" data-equip-rune="${r.uid}" ${isHere ? "disabled" : ""}>${isHere ? "Linked" : owner ? "Swap" : "Embed"}</button>
              <button class="btn-forge-pick ${inForge ? "selected" : ""}" data-forge-pick="${r.uid}">${inForge ? "✓ 3x" : "Forge"}</button>
            </div>
          </div>`;
      }).join("") : `<div class="xp-line">Win battles to earn Runes &amp; Rune Dust.</div>`}
    </div>`;
}

function renderLoreSkillsTab(saveData, m) {
  const tiers = [
    ["T1 BASIC · CD 0", m.basicSkillId, "basic"],
    ["T2 MEDIUM · CD 2", m.mediumSkillId, "medium"],
    ["T3 ADVANCED · CD 4", m.advancedSkillId || m.specialSkillId, "advanced"],
  ];
  return `
    <p class="drawer-lore">${m.lore || "A battle-tested guardian of the elemental realms."}</p>
    <div class="drawer-train-row">
      <span class="slot-stats">HP ${m.stats.maxHp} · ATK ${m.stats.atk} · DEF ${m.stats.def} · SPD ${m.stats.spd} · CRIT ${Math.round(m.stats.critRate * 100)}%</span>
      <button class="btn-train-xp" data-train-uid="${m.uid}" ${(saveData.shards || 0) < SHARD_TRAIN_COST ? "disabled" : ""}>+${SHARD_TRAIN_XP} XP · ${SHARD_TRAIN_COST}✦</button>
    </div>
    <div class="drawer-skills">
      ${tiers.map(([lbl, sid, key]) => {
        const sk = SKILLS[sid];
        if (!sk) return "";
        const r = getSkillRank(m, key);
        const cost = getSkillUpgradeCost(r);
        const proc = sk.effect ? ` · ${Math.round(getEffectiveStatusChance(m, sk) * 100)}% proc` : "";
        return `
          <div class="drawer-skill-card">
            <div class="q-top">
              <span class="q-code">${lbl}</span>
              <span class="skill-upg-meta">R${r} · ${getScaledSkillPower(sk.power, r).toFixed(2)}x${proc}</span>
            </div>
            <div class="skill-upg-title">${sk.name}</div>
            <div class="xp-line">${sk.description}</div>
            <button class="btn-shard-upg" data-upg-uid="${m.uid}" data-upg-slot="${key}" ${(saveData.shards || 0) < cost ? "disabled" : ""} style="margin-top:6px">Upgrade R${r + 1} · ${cost}✦</button>
          </div>`;
      }).join("")}
    </div>`;
}

export function bindMonsterDrawerEvents(root, ctx, saveData, { onUpgrade, onTrain }) {
  root.querySelectorAll("[data-close-drawer]").forEach((b) => b.addEventListener("click", () => {
    ctx.drawerUid = null; ctx.forgeSelection = []; ctx.showHub(saveData);
  }));
  root.querySelectorAll("[data-drawer-tab]").forEach((b) => b.addEventListener("click", () => {
    ctx.drawerTab = b.getAttribute("data-drawer-tab"); ctx.showHub(saveData);
  }));
  root.querySelectorAll("[data-pick-socket]").forEach((b) => b.addEventListener("click", () => {
    ctx.drawerSocket = Number(b.getAttribute("data-pick-socket")); ctx.showHub(saveData);
  }));
  root.querySelectorAll("[data-equip-rune]").forEach((b) => b.addEventListener("click", () => {
    if (setMonsterRuneSocket(saveData, ctx.drawerUid, ctx.drawerSocket, b.getAttribute("data-equip-rune"))) {
      ctx.handlers.onSaveChanged?.(); ctx.showHub(saveData);
    }
  }));
  root.querySelectorAll("[data-unequip-socket]").forEach((b) => b.addEventListener("click", () => {
    if (setMonsterRuneSocket(saveData, ctx.drawerUid, Number(b.getAttribute("data-unequip-socket")), null)) {
      ctx.handlers.onSaveChanged?.(); ctx.showHub(saveData);
    }
  }));
  root.querySelectorAll("[data-forge-pick]").forEach((b) => b.addEventListener("click", () => {
    const id = b.getAttribute("data-forge-pick");
    ctx.forgeSelection = ctx.forgeSelection.includes(id)
      ? ctx.forgeSelection.filter((x) => x !== id)
      : ctx.forgeSelection.length < 3 ? [...ctx.forgeSelection, id] : ctx.forgeSelection;
    ctx.showHub(saveData);
  }));
  root.querySelector("[data-forge-run]")?.addEventListener("click", () => {
    const res = forgeSacrificeRunes(saveData, ctx.forgeSelection);
    ctx.forgeSelection = [];
    ctx.forgeMsg = res.ok ? `Forged ${res.forgedRune.icon} ${res.forgedRune.name}! (-${res.dustCost}✧)` : `Forge failed: ${res.reason}`;
    if (res.ok) ctx.handlers.onSaveChanged?.();
    ctx.showHub(saveData);
  });
  root.querySelectorAll("[data-upg-uid]").forEach((b) => b.addEventListener("click", () => onUpgrade(b.getAttribute("data-upg-uid"), b.getAttribute("data-upg-slot"))));
  root.querySelectorAll("[data-train-uid]").forEach((b) => b.addEventListener("click", () => onTrain(b.getAttribute("data-train-uid"))));
}

export function bindRuneEquipModalEvents(root, ctx, saveData, onChanged) {
  root.querySelectorAll("[data-close-rune-modal]").forEach((b) => b.addEventListener("click", (e) => {
    if (e.target === b || b.classList.contains("drawer-close")) { ctx.runeModalUid = null; ctx.showHub(saveData); }
  }));
  root.querySelectorAll("[data-rm-select-socket]").forEach((b) => b.addEventListener("click", () => {
    ctx.runeModalSocket = Number(b.getAttribute("data-rm-select-socket")); ctx.showHub(saveData);
  }));
  root.querySelectorAll("[data-rm-unequip]").forEach((b) => b.addEventListener("click", () => {
    if (setMonsterRuneSocket(saveData, ctx.runeModalUid, Number(b.getAttribute("data-rm-unequip")), null)) {
      onChanged?.(); ctx.showHub(saveData);
    }
  }));
  root.querySelectorAll("[data-rm-equip-uid]").forEach((b) => b.addEventListener("click", () => {
    if (setMonsterRuneSocket(saveData, ctx.runeModalUid, ctx.runeModalSocket, b.getAttribute("data-rm-equip-uid"))) {
      onChanged?.(); ctx.showHub(saveData);
    }
  }));
}

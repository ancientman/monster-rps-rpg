/**
 * Modular 4-Slot Tappable Formation Cards, Scrollable Monster Foil Cards (with 3 visual rune sockets),
 * and Tap-to-Equip/Swap Rune Modal.
 */
import { ELEMENT_META } from "../data/elements.js";
import { MONSTER_SPECIES } from "../data/monsters.js";
import { MAX_TEAM_SIZE } from "../data/quests.js";
import { RUNE_CLASSES, RUNE_RARITIES } from "../data/runes.js";
import { getMonsterRuneBonuses } from "../engine/progression.js";

const SLOT_META = Object.freeze([
  { tag: "F1 · FRONT", sub: "Vanguard" }, { tag: "F2 · FRONT", sub: "Vanguard" },
  { tag: "B3 · BACK", sub: "-10% Guard" }, { tag: "B4 · BACK", sub: "-10% Guard" },
]);

export function getRuneSpriteInfo(r) {
  const cls = RUNE_CLASSES[r?.classId || r?.runeClass || r?.id];
  const png = r?.sprite || cls?.sprite || "";
  const svg = r?.fallbackSprite || cls?.fallbackSprite || (png.endsWith(".png") ? png.replace(/\.png$/i, ".svg") : "");
  return { png, svg, icon: r?.icon || cls?.icon || "💎", name: r?.name || cls?.name || "Rune" };
}

export function renderRuneArt(r, clsName = "rune-socket-img") {
  const { png, svg, icon, name } = getRuneSpriteInfo(r);
  if (!png && !svg) return `<span>${icon}</span>`;
  const src = png || svg;
  const fb = svg && svg !== src ? ` onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${svg}';}"` : "";
  return `<img class="${clsName}" src="${src}" alt="${name}"${fb} />`;
}

export function renderTotemTriadStage(monster, runes, activeSocket = 0, { socketAttr = "data-rm-select-socket", previewOnly = false } = {}) {
  const elemColor = ELEMENT_META[monster.element]?.color || "#ffd54f";
  const sockets = [0, 1, 2].map((i) => runes.find((x) => x.uid === monster.equippedRuneIds?.[i]) || null);
  const posMeta = [
    { pos: "top", lbl: "APEX", x: 50, y: 17 },
    { pos: "left", lbl: "LEFT", x: 16, y: 74 },
    { pos: "right", lbl: "RIGHT", x: 84, y: 74 },
  ];

  return `
    <div class="totem-stage" style="--totem-accent:${elemColor}">
      <div class="totem-orbit-ring" aria-hidden="true"></div>
      <svg class="totem-beams-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon points="50,17 16,74 84,74" class="totem-triad-web" />
        ${posMeta.map((p, i) => {
          const r = sockets[i];
          const col = r ? (RUNE_RARITIES[r.rarity]?.color || r.color) : "rgba(144,202,249,0.28)";
          const activeCls = `${r ? "is-linked" : ""} ${!previewOnly && activeSocket === i ? "is-selected" : ""}`;
          return `<line x1="${p.x}" y1="${p.y}" x2="50" y2="54" class="totem-beam ${activeCls}" stroke="${col}" />`;
        }).join("")}
      </svg>

      <div class="totem-center">
        <img class="totem-sprite" src="${monster.sprite}" alt="${monster.name}" />
        <span class="totem-core-tag">${sockets.filter(Boolean).length}/3 LINKED</span>
      </div>

      ${posMeta.map((p, i) => {
        const r = sockets[i];
        const isAct = !previewOnly && activeSocket === i;
        const rarCls = r ? `filled rar-${r.rarity.toLowerCase()}` : "empty";
        const col = r ? (RUNE_RARITIES[r.rarity]?.color || r.color) : "#3e5773";
        return `
          <button class="totem-node pos-${p.pos} ${rarCls} ${isAct ? "active" : ""}" ${previewOnly ? "disabled" : `${socketAttr}="${i}"`}
                  style="border-color:${isAct ? "#ffe082" : col}" title="${r ? `${r.name}` : `${p.lbl} Socket`}">
            <span class="totem-node-lbl">${p.lbl}</span>
            ${r ? renderRuneArt(r, "totem-node-img") : `<span class="socket-plus">+</span>`}
            <span class="totem-node-rar">${r ? r.rarity.slice(0, 4) : "OPEN"}</span>
          </button>`;
      }).join("")}
    </div>`;
}

export function renderFormationGrid(deployed, selectedSlot) {
  return `
    <div class="formation-grid">
      ${Array.from({ length: MAX_TEAM_SIZE }, (_, slot) => {
        const m = deployed.find((u) => u.slot === slot);
        const sel = selectedSlot === slot;
        const elemColor = m ? ELEMENT_META[m.element]?.color || "#ffd54f" : "#3b4e66";
        const runeCount = (m?.equippedRuneIds || []).filter(Boolean).length;
        return `
          <button class="form-slot-card ${sel ? "selected" : ""}" data-select-slot="${slot}" style="border-color:${sel ? "#ffd54f" : elemColor}">
            <div class="form-slot-top">
              <span class="form-slot-tag">${SLOT_META[slot].tag}</span>
              <span class="form-slot-sub">${sel ? "ACTIVE SLOT" : SLOT_META[slot].sub}</span>
            </div>
            <div class="form-slot-body">
              ${m ? `<img class="form-slot-img" src="${m.sprite}" alt="${m.name}" />` : `<div class="form-slot-empty">+</div>`}
              <div class="form-slot-info">
                <div class="form-slot-name" style="color:${m ? elemColor : "#90a4ae"}">${m ? m.name : "Empty"}</div>
                <div class="form-slot-meta">${m ? `Lv.${m.level} · ${m.category || m.role}` : "Tap card to assign"}</div>
                <div class="form-slot-dots">${[0, 1, 2].map((i) => `<span class="rune-dot ${i < runeCount ? "filled" : ""}"></span>`).join("")}</div>
              </div>
            </div>
          </button>`;
      }).join("")}
    </div>`;
}

export function renderMonsterCard(saveData, m, presetSlots, selectedSlot, maxStats) {
  const spec = MONSTER_SPECIES[m.speciesId] || {};
  const elem = ELEMENT_META[m.element] || { label: m.element, color: "#ffffff" };
  const deployedIdx = presetSlots.indexOf(m.uid);
  const runes = saveData.runes || [];
  const lore = m.lore || spec.lore || "";
  const bars = [
    ["HP", m.stats.maxHp, maxStats.hp, "#4caf50"], ["ATK", m.stats.atk, maxStats.atk, "#ff7043"],
    ["DEF", m.stats.def, maxStats.def, "#4fc3f7"], ["SPD", m.stats.spd, maxStats.spd, "#ffd54f"],
  ];

  return `
    <article class="m-foil-card el-${m.element.toLowerCase()} ${deployedIdx >= 0 ? "is-deployed" : ""}">
      <div class="foil-top">
        <span class="foil-cat">${m.category || spec.category || m.role}</span>
        <span class="foil-elem" style="color:${elem.color}">${elem.label || m.element}</span>
        <span class="foil-lv">${"★".repeat(m.stars || 1)} Lv.${m.level}</span>
      </div>
      <button class="foil-art-btn" data-drawer-uid="${m.uid}" data-open-tab="LORE" title="Inspect ${m.name}">
        <img src="${m.sprite || spec.sprite}" alt="${m.name}" />
        ${deployedIdx >= 0 ? `<span class="deployed-ribbon">SLOT ${deployedIdx + 1}</span>` : ""}
      </button>
      <div class="foil-name" style="color:${elem.color}">${m.name}</div>
      <div class="foil-title">${m.title || spec.title || m.role}</div>
      ${lore ? `<p class="foil-lore">${lore}</p>` : ""}
      <div class="foil-bars">
        ${bars.map(([k, val, cap, col]) => `
          <div class="sbar-row">
            <span class="sbar-k">${k}</span>
            <div class="sbar-track"><div class="sbar-fill" style="width:${Math.min(100, Math.round((val / cap) * 100))}%;background:${col}"></div></div>
            <span class="sbar-v">${val}</span>
          </div>`).join("")}
      </div>
      <div class="foil-sockets" aria-label="${m.name} Rune Sockets">
        ${[0, 1, 2].map((i) => {
          const r = runes.find((x) => x.uid === m.equippedRuneIds?.[i]);
          const rarCls = r ? `filled rar-${r.rarity.toLowerCase()}` : "empty";
          const rarColor = r ? (RUNE_RARITIES[r.rarity]?.color || r.color) : "#3e5773";
          return `<button class="foil-socket ${rarCls}" data-open-rune-modal="${m.uid}" data-socket-idx="${i}" data-rune-modal-uid="${m.uid}" data-rune-modal-socket="${i}"
            style="border-color:${rarColor}" title="${r ? `${r.name} (${r.summary})` : `Empty Socket ${i + 1} — Tap to Equip`}">
            ${r ? renderRuneArt(r, "rune-socket-img") : `<span class="socket-plus">+</span>`}
          </button>`;
        }).join("")}
      </div>
      <div class="foil-actions">
        <button class="btn-deploy-slot" data-assign-uid="${m.uid}">${deployedIdx === selectedSlot ? `✓ SLOT ${selectedSlot + 1}` : `SET S${selectedSlot + 1}`}</button>
        <button class="btn-shard-upg" data-drawer-uid="${m.uid}" data-open-tab="LORE">DETAIL / LORE</button>
      </div>
    </article>`;
}

export function renderMonsterDeck(saveData, filtered, presetSlots, selectedSlot, layout = "CAROUSEL") {
  const maxStats = {
    hp: Math.max(...saveData.roster.map((r) => r.stats.maxHp), 1600),
    atk: Math.max(...saveData.roster.map((r) => r.stats.atk), 180),
    def: Math.max(...saveData.roster.map((r) => r.stats.def), 160),
    spd: Math.max(...saveData.roster.map((r) => r.stats.spd), 140),
  };
  return `
    <div class="${layout === "CAROUSEL" ? "monster-carousel" : "monster-grid"}">
      ${filtered.map((m) => renderMonsterCard(saveData, m, presetSlots, selectedSlot, maxStats)).join("")}
    </div>`;
}

export function renderRuneSocketModal(saveData, monster, activeSocket = 0) {
  const runes = saveData.runes || [];
  const bonuses = getMonsterRuneBonuses(monster, runes);
  const activeRune = runes.find((x) => x.uid === monster.equippedRuneIds?.[activeSocket]) || null;
  const ownerName = (uid) => saveData.roster.find((x) => x.uid === uid)?.name || "";

  return `
    <div class="drawer-backdrop" data-close-rune-modal="1">
      <div class="rune-modal" role="dialog" aria-label="Equip Runes for ${monster.name}">
        <div class="drawer-hdr">
          <img class="drawer-portrait" src="${monster.sprite}" alt="${monster.name}" />
          <div class="drawer-id">
            <h2>${monster.name} <span class="cat-chip">RUNES ${bonuses.count}/3</span></h2>
            <div class="drawer-title">${bonuses.count ? bonuses.summaryText : "Tap a rune below to socket"}</div>
          </div>
          <button class="drawer-close" data-close-rune-modal="1" aria-label="Close">✕</button>
        </div>

        ${renderTotemTriadStage(monster, runes, activeSocket, { socketAttr: "data-rm-select-socket" })}

        ${activeRune ? `
          <div class="drawer-bonus-bar rm-active-bar">
            <div class="rm-active-info">
              <strong style="color:${activeRune.color}">${activeRune.name}</strong>
              <span class="q-meta">${activeRune.summary || ""}</span>
            </div>
            <button class="btn-forge-pick" data-rm-unequip="${activeSocket}">UNEQUIP</button>
          </div>` : ""}

        <div class="drawer-sec-hdr"><span>TAP RUNE TO EMBED → SOCKET ${activeSocket + 1}</span><span>${runes.length} Vault</span></div>
        <div class="drawer-body rune-vault-list">
          ${runes.length === 0 ? `<div class="q-meta">Clear quests or Dungeon Raids to earn Runes.</div>` : runes.map((r) => {
            const isHere = monster.equippedRuneIds?.[activeSocket] === r.uid;
            const isOnSame = monster.equippedRuneIds?.includes(r.uid);
            const ownerUid = r.equippedBy || r.equippedToUid;
            const owner = ownerUid && ownerUid !== monster.uid ? ownerName(ownerUid) : "";
            const rarColor = RUNE_RARITIES[r.rarity]?.color || r.color;
            return `
              <div class="rune-row rm-pick-row rar-${r.rarity.toLowerCase()}" style="border-color:${rarColor}">
                ${renderRuneArt(r, "rm-row-img")}
                <div class="rune-row-main">
                  <strong style="color:${rarColor}">${r.name}</strong>
                  <div class="q-meta">${r.summary || ""}</div>
                  ${owner ? `<div class="rune-owner">Equipped on ${owner}</div>` : isOnSame ? `<div class="rune-owner">Equipped on ${monster.name}</div>` : ""}
                </div>
                <button class="${isHere ? "btn-forge-pick selected" : "btn-primary"}" data-rm-equip-uid="${r.uid}" ${isHere ? "disabled" : ""}>
                  ${isHere ? "LINKED" : owner || activeRune ? "SWAP" : "EMBED"}
                </button>
              </div>`;
          }).join("")}
        </div>
      </div>
    </div>`;
}

export const renderRuneEquipModal = renderRuneSocketModal;

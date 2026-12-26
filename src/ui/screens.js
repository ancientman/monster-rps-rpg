// Meta-game DOM screens: Graphic RPG Plaques, Interactive Quest Map Medallions, Lore/Stats Modals & Barracks.
import { QUESTS } from "../data/quests.js";
import { DUNGEON_RAIDS } from "../data/dungeons.js";
import { MONSTER_SPECIES } from "../data/monsters.js";
import { RUNE_CLASSES } from "../data/runes.js";
import { ELEMENT_META } from "../data/elements.js";
import { getTeamSynergy } from "../engine/combatMath.js";
import { getDeployedSquad, assignSquadSlot, upgradeMonsterSkill, spendShardsForXp, equipRune, unequipRune } from "../engine/progression.js";
import { renderFormationGrid, renderMonsterDeck, renderRuneSocketModal } from "./monsterCard.js";
import { renderMonsterDrawer, bindMonsterDrawerEvents } from "./monsterDrawer.js";
import { renderRunesView, bindRunesViewEvents } from "./runesView.js";
import { renderSummonView, bindSummonViewEvents } from "./summonView.js";

const SHARD_TRAIN_COST = 20, SHARD_TRAIN_XP = 180;
const HUB_BACKGROUNDS = Object.freeze({
  HOME: "./assets/backgrounds/home_sanctuary.jpg", QUESTS: "./assets/backgrounds/quest_map_bg.jpg",
  SQUAD: "./assets/backgrounds/squad_barracks.jpg", RUNES: "./assets/backgrounds/sanctum_of_guardians.jpg",
  SUMMON: "./assets/backgrounds/citadel_of_champions.jpg",
});
const CATEGORIES = ["ALL", "ATTACK", "TANK", "SUPPORT", "CONTROL"];
const ELEMENTS = ["ALL", "PYRO", "VERDANT", "TIDE"];
const MAP_NODES = Object.freeze([
  { id: "q_farm_xp", x: 13, y: 78, kind: "farm" },
  { id: "q_1_1", x: 22, y: 50, kind: "quest" }, { id: "q_2_1", x: 36, y: 32, kind: "quest" },
  { id: "q_3_1", x: 52, y: 52, kind: "quest" }, { id: "q_4_3", x: 63, y: 26, kind: "quest" },
  { id: "q_5_1", x: 77, y: 46, kind: "quest" }, { id: "q_6_1", x: 88, y: 20, kind: "quest" },
  { id: "raid_magma_leviathan", x: 33, y: 80, kind: "raid" }, { id: "raid_verdant_titan", x: 52, y: 80, kind: "raid" },
  { id: "raid_celestial_naga", x: 70, y: 80, kind: "raid" }, { id: "raid_vajraketu_storm", x: 88, y: 78, kind: "raid" },
]);

export class MetaScreens {
  constructor(rootEl, handlers) {
    this.root = rootEl; this.handlers = handlers;
    this.activeTab = "HOME"; this._lastTab = null;
    this.selectedMapNodeId = "q_1_1"; this.intelModalId = null; this._fxAction = null;
    this.elementFilter = "ALL"; this.categoryFilter = "ALL";
    this.selectedSlot = 0; this.rosterLayout = "CAROUSEL";
    this.drawerUid = null; this.drawerTab = "RUNES"; this.drawerSocket = 0;
    this.runeModalUid = null; this.runeModalSocket = 0;
    this.forgeSelection = []; this.forgeMsg = "";
    this.runeClassFilter = "ALL"; this.runeRarityFilter = "ALL";
    this.runeTrayIds = []; this.runeRolling = false; this.lastForgedRune = null; this.lastForgeNote = "";
    this.trainTargetUid = null; this.lastSummonPulls = []; this.summonMsg = "";
  }

  hide() { this.drawerUid = null; this.intelModalId = null; this.runeModalUid = null; this.root.innerHTML = ""; this.root.classList.add("hidden"); }

  showHub(saveData) {
    const prevScroll = this.root.scrollTop, prevCar = this.root.querySelector(".monster-carousel")?.scrollLeft || 0;
    this.root.classList.remove("hidden");
    const deployed = getDeployedSquad(saveData), synergy = getTeamSynergy(deployed);
    const bgUrl = HUB_BACKGROUNDS[this.activeTab] || HUB_BACKGROUNDS.HOME;
    const bodyHtml = this.activeTab === "HOME" ? this.renderHomeSanctuary(saveData, deployed, synergy)
      : this.activeTab === "QUESTS" ? this.renderQuestList(saveData, deployed, synergy)
        : this.activeTab === "RUNES" ? renderRunesView(saveData, this)
          : this.activeTab === "SUMMON" ? renderSummonView(saveData, this)
            : this.renderSquadBuilder(saveData, deployed, synergy);
    const drawerMonster = this.drawerUid ? saveData.roster.find((m) => m.uid === this.drawerUid) : null;
    const runeModalMonster = this.runeModalUid ? saveData.roster.find((m) => m.uid === this.runeModalUid) : null;
    const intelItem = this.intelModalId ? [...QUESTS, ...DUNGEON_RAIDS].find((x) => x.id === this.intelModalId) : null;

    const tabChanged = this._lastTab !== this.activeTab; this._lastTab = this.activeTab;
    const fx = this._fxAction; this._fxAction = null;
    this.root.innerHTML = `
      <div class="hub-shell" style="min-height:100%;background:linear-gradient(180deg,rgba(10,16,26,0.72),rgba(10,16,26,0.94)),url('${bgUrl}') center/cover fixed">
        <div class="hub-body ${tabChanged ? "tab-enter" : ""}">${bodyHtml}</div>
        ${drawerMonster ? renderMonsterDrawer(saveData, drawerMonster, { tab: this.drawerTab, activeSocket: this.drawerSocket, forgeSelection: this.forgeSelection, forgeMsg: this.forgeMsg }) : ""}
        ${runeModalMonster ? renderRuneSocketModal(saveData, runeModalMonster, this.runeModalSocket) : ""}
        ${intelItem ? this.renderIntelModal(saveData, intelItem) : ""}
      </div>`;
    if (tabChanged) this.root.querySelectorAll(".rpg-plaque, .quest-card, .m-foil-card, .rune-vault-card, .form-slot-card").forEach((el) => el.classList.add("stagger-item"));
    if (fx === "SHEEN") this.root.querySelectorAll(".drawer-skill-card, .ascend-panel, .forged-reveal, .drawer-bonus-bar").forEach((el) => el.classList.add("sheen-sweep"));
    if (fx === "SNAP") this.root.querySelectorAll(".drawer-socket.active, .modal-socket-btn.active, .foil-socket.filled").forEach((el) => el.classList.add("socket-snapped"));
    this.root.scrollTop = tabChanged ? 0 : prevScroll;
    const car = this.root.querySelector(".monster-carousel");
    if (car && !tabChanged) car.scrollLeft = prevCar;
    this.bindHubEvents(saveData);
  }

  renderHomeSanctuary(saveData, deployed, synergy) {
    const xpQuest = QUESTS.find((q) => q.mode === "XP_FARM") || QUESTS[0];
    return `
      <div class="rpg-plaque">
        <div class="q-top"><span class="q-code">⚜ SANCTUARY COMMAND</span><span class="q-lvl">${saveData.completedQuests.length}/${QUESTS.length + DUNGEON_RAIDS.length} Cleared</span></div>
        <div class="q-title">${saveData.squadPresets[saveData.activePresetIndex].name}</div>
        <div class="sanctuary-squad-row">
          ${deployed.map((m) => `
            <button class="sanc-unit-btn" data-drawer-uid="${m.uid}" data-open-tab="LORE" style="border-color:${ELEMENT_META[m.element].color}">
              <img src="${m.sprite}" alt="${m.name}" />
              <div class="sanc-u-name">${m.name}</div>
              <div class="sanc-u-sub">Lv.${m.level} · ${m.slot < 2 ? "FRONT" : "BACK"}</div>
            </button>`).join("")}
        </div>
        <div class="synergy-badges">
          ${synergy.hasHarmony ? `<span class="syn-tag">Tri-Harmony +10% ATK</span>` : ""}
          ${synergy.hasPair ? `<span class="syn-tag">Element Pair +8% HP</span>` : ""}
          ${synergy.hasRoleSynergy ? `<span class="syn-tag">Role Synergy +8% ATK</span>` : ""}
        </div>
        <div class="q-footer">
          <button class="btn-farm" data-tab="SQUAD">🛡 BARRACKS (${saveData.roster.length})</button>
          <button class="btn-primary" data-quest-id="${xpQuest.id}">⚔ ENTER ${xpQuest.code}</button>
        </div>
      </div>
      <div class="plaque-grid">
        <button class="rpg-plaque plaque-cta" data-tab="QUESTS">
          <span class="q-code">🗺 REALM MAP</span><strong>Campaign & 4 Raid Bosses</strong>
          <small>Agnirok · Vanaheimr Stag · Nidhira · Vajraketu</small>
        </button>
        <button class="rpg-plaque plaque-cta" data-tab="RUNES">
          <span class="q-code">💎 RUNE ALTAR</span><strong>${(saveData.runes || []).length} Runes · ${saveData.runeDust || 0}✧</strong>
          <small>Socket, 3→1 Sacrifice Forge & Mini-Quests</small>
        </button>
      </div>`;
  }

  renderQuestList(saveData, deployed) {
    const allNodes = [...QUESTS, ...DUNGEON_RAIDS];
    const selected = allNodes.find((x) => x.id === this.selectedMapNodeId) || QUESTS[1] || QUESTS[0];
    const selIsRaid = DUNGEON_RAIDS.some((r) => r.id === selected.id);
    const selCleared = saveData.completedQuests.includes(selected.id);
    const selXp = Math.round(selected.rewards.xp * (selected.xpMultiplier || 1));
    const selBossId = selected.bossSpeciesId || selected.waves[selected.waves.length - 1]?.[0]?.speciesId;
    const selBoss = MONSTER_SPECIES[selBossId];
    const campPath = MAP_NODES.filter((n) => n.kind !== "raid").map((n) => `${n.x},${n.y}`).join(" ");
    const raidPath = MAP_NODES.filter((n) => n.kind === "raid").map((n) => `${n.x},${n.y}`).join(" ");

    return `
      <div class="quest-map-stage" aria-label="Interactive Realm Quest Map">
        <svg class="quest-map-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="${campPath}" fill="none" stroke="rgba(255,224,130,0.55)" stroke-width="0.9" stroke-dasharray="2.4 1.8" />
          <polyline points="${raidPath}" fill="none" stroke="rgba(255,112,67,0.55)" stroke-width="0.9" stroke-dasharray="2 2" />
        </svg>
        ${MAP_NODES.map((node) => {
          const item = allNodes.find((x) => x.id === node.id);
          if (!item) return "";
          const cleared = saveData.completedQuests.includes(item.id);
          const cls = ["map-node", cleared ? "is-cleared" : "", node.kind === "raid" ? "is-raid" : node.kind === "farm" ? "is-farm" : "", selected.id === item.id ? "is-selected" : ""].filter(Boolean).join(" ");
          return `<button class="${cls}" data-map-node="${item.id}" style="left:${node.x}%;top:${node.y}%" title="${item.title}">
            <span class="map-node-code">${item.code}</span>
            <span class="map-node-tag">${cleared ? "✓" : node.kind === "raid" ? "BOSS" : `Lv.${item.recommendedLevel}`}</span>
          </button>`;
        }).join("")}
      </div>

      <div class="map-briefing-card">
        <div class="raid-plaque-top">
          ${selBoss ? `<img class="raid-boss-mug" src="${selBoss.sprite}" alt="${selBoss.name}" />` : ""}
          <div style="flex:1;min-width:0">
            <div class="q-top"><span class="q-code">${selected.loreTag || `QUEST ${selected.code}`}</span><span class="q-lvl">Rec. Lv.${selected.recommendedLevel} ${selCleared ? "✓" : ""}</span></div>
            <div class="q-title" style="font-size:15px">${selected.code} · ${selected.title}</div>
            <div class="q-meta">${selected.waves.length} Waves · +${selXp} XP · +${selected.rewards.shards}✦${selected.rewards.runeDust ? ` · +${selected.rewards.runeDust}✧` : ""}</div>
          </div>
        </div>
        <div class="q-footer">
          <button class="btn-shard-upg" data-intel-id="${selected.id}">📖 LORE & INTEL</button>
          <div class="q-actions">
            ${!selIsRaid && selCleared ? `<button class="btn-farm" data-farm-id="${selected.id}">x3 Farm</button>` : ""}
            <button class="btn-primary" ${selIsRaid ? `data-raid-id="${selected.id}"` : `data-quest-id="${selected.id}"`}>${selIsRaid ? "DEPLOY RAID" : "DEPLOY 4v4"}</button>
          </div>
        </div>
      </div>

      <h3 class="roster-heading" style="margin:4px 0 6px">🔥 DUNGEON RAID BOSSES (${DUNGEON_RAIDS.length})</h3>
      <div class="quest-list">
        ${DUNGEON_RAIDS.map((raid) => {
          const cleared = saveData.completedQuests.includes(raid.id);
          const elemColor = ELEMENT_META[raid.element]?.color || "#ffd54f";
          const boss = MONSTER_SPECIES[raid.bossSpeciesId];
          const topDrop = Object.entries(raid.runeDropTable.classWeights).sort((a, b) => b[1] - a[1])[0];
          const clsMeta = RUNE_CLASSES[topDrop?.[0]];
          return `
            <div class="rpg-plaque raid-plaque" style="border-color:${elemColor}">
              <div class="raid-plaque-top">
                ${boss ? `<button class="raid-mug-btn" data-intel-id="${raid.id}" title="Inspect ${raid.title}"><img class="raid-boss-mug" src="${boss.sprite}" alt="${boss.name}" /></button>` : ""}
                <div style="flex:1;min-width:0">
                  <div class="q-top"><span class="q-code" style="color:${elemColor}">${raid.code} · Rec. Lv.${raid.recommendedLevel}</span><span class="q-lvl">${cleared ? "✓ CLEARED" : "BOSS"}</span></div>
                  <div class="q-title" style="font-size:14px">${raid.title}</div>
                  <div class="q-meta" style="color:#ffe082">💎 ${raid.runeDropTable.guaranteedDrops}× ${clsMeta ? `${clsMeta.icon} ${clsMeta.name}` : "Rune"} · +${raid.rewards.runeDust}✧</div>
                </div>
              </div>
              <div class="q-footer">
                <button class="btn-shard-upg" data-intel-id="${raid.id}">📖 INTEL</button>
                <button class="btn-primary" data-raid-id="${raid.id}">DEPLOY RAID</button>
              </div>
            </div>`;
        }).join("")}
      </div>`;
  }

  renderIntelModal(saveData, item) {
    const isRaid = DUNGEON_RAIDS.some((r) => r.id === item.id);
    const cleared = saveData.completedQuests.includes(item.id);
    const boss = MONSTER_SPECIES[item.bossSpeciesId || item.waves[item.waves.length - 1]?.[0]?.speciesId];
    return `
      <div class="drawer-backdrop" data-close-intel="1">
        <div class="lore-intel-modal" role="dialog" aria-label="${item.title} Intel">
          <div class="drawer-hdr">
            ${boss ? `<img class="drawer-portrait" src="${boss.sprite}" alt="${boss.name}" />` : ""}
            <div class="drawer-id">
              <h2>${item.code} · ${item.title}</h2>
              <div class="drawer-title">${item.loreTag || `Rec. Lv.${item.recommendedLevel}`}</div>
            </div>
            <button class="drawer-close" data-close-intel="1">✕</button>
          </div>
          <div class="drawer-body">
            ${item.storyIntro ? `<div class="drawer-bonus-bar"><p class="drawer-lore">📖 ${item.storyIntro}</p>${cleared && item.storyOutro ? `<p class="forge-msg" style="margin-top:6px">✓ Epilogue: ${item.storyOutro}</p>` : ""}</div>` : ""}
            ${isRaid ? `<div class="drawer-bonus-bar"><div class="drawer-sec-hdr">⚙ BOSS MECHANICS</div>${item.bossMechanics.map((m) => `<p class="q-meta" style="margin-top:4px"><strong style="color:#ffe082">${m.name}:</strong> ${m.description}</p>`).join("")}</div>` : ""}
            <div class="drawer-bonus-bar">
              <div class="drawer-sec-hdr">⚔ WAVE LEVEL SPREAD</div>
              ${item.waves.map((w, wi) => `<div class="wave-spread-row"><strong>W${wi + 1}:</strong> ${w.map((e) => `<span class="intel-chip ${e.isBoss ? "boss" : ""}">${MONSTER_SPECIES[e.speciesId]?.name || e.speciesId} Lv.${e.level}</span>`).join("")}</div>`).join("")}
            </div>
            <div class="q-footer">
              <span>+${Math.round(item.rewards.xp * (item.xpMultiplier || 1))} XP · +${item.rewards.shards}✦${item.rewards.runeDust ? ` · +${item.rewards.runeDust}✧` : ""}</span>
              <button class="btn-primary" ${isRaid ? `data-raid-id="${item.id}"` : `data-quest-id="${item.id}"`}>${isRaid ? "DEPLOY RAID" : "DEPLOY 4v4"}</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  renderSquadBuilder(saveData, deployed, synergy) {
    const preset = saveData.squadPresets[saveData.activePresetIndex];
    const filtered = saveData.roster.filter(
      (m) => (this.elementFilter === "ALL" || m.element === this.elementFilter) &&
             (this.categoryFilter === "ALL" || (m.category || "ATTACK") === this.categoryFilter)
    );
    return `
      <div class="preset-bar" style="grid-template-columns:repeat(4,1fr)">
        ${saveData.squadPresets.map((p, idx) => `<button class="preset-btn ${idx === saveData.activePresetIndex ? "active" : ""}" data-preset="${idx}">Team ${idx + 1}</button>`).join("")}
      </div>
      <div class="synergy-badges">
        ${synergy.hasHarmony ? `<span class="syn-tag">Tri-Harmony Active</span>` : `<span class="syn-tag muted">Pyro+Verdant+Tide = +10% ATK</span>`}
        ${synergy.hasPair ? `<span class="syn-tag">Element Pair</span>` : ""}
        ${synergy.hasRoleSynergy ? `<span class="syn-tag">Role Synergy</span>` : ""}
      </div>
      ${renderFormationGrid(deployed, this.selectedSlot)}
      <div class="roster-header-row">
        <h3 class="roster-heading">Barracks (${filtered.length}/${saveData.roster.length}) → Slot ${this.selectedSlot + 1}</h3>
        <button class="filter-pill active" data-toggle-layout="1">${this.rosterLayout === "CAROUSEL" ? "⊞ GRID" : "⇄ DECK"}</button>
        <div class="filter-bar" style="width:100%">${ELEMENTS.map((el) => `<button class="filter-pill el-${el.toLowerCase()} ${this.elementFilter === el ? "active" : ""}" data-el-filter="${el}">${el}</button>`).join("")}</div>
        <div class="filter-bar" style="width:100%">${CATEGORIES.map((cat) => `<button class="filter-pill ${this.categoryFilter === cat ? "active" : ""}" data-cat-filter="${cat}">${cat}</button>`).join("")}</div>
      </div>
      ${renderMonsterDeck(saveData, filtered, preset.slots, this.selectedSlot, this.rosterLayout)}`;
  }

  bindHubEvents(saveData) {
    this.root.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => { this.activeTab = b.getAttribute("data-tab"); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-map-node]").forEach((b) => b.addEventListener("click", () => { this.selectedMapNodeId = b.getAttribute("data-map-node"); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-intel-id]").forEach((b) => b.addEventListener("click", () => { this.intelModalId = b.getAttribute("data-intel-id"); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-close-intel]").forEach((b) => b.addEventListener("click", (e) => { if (e.target === b) { this.intelModalId = null; this.showHub(saveData); } }));
    this.root.querySelectorAll("[data-quest-id]").forEach((b) => b.addEventListener("click", () => this.handlers.onStartQuest?.(b.getAttribute("data-quest-id"))));
    this.root.querySelectorAll("[data-raid-id]").forEach((b) => b.addEventListener("click", () => this.handlers.onStartRaid?.(b.getAttribute("data-raid-id"))));
    this.root.querySelectorAll("[data-farm-id]").forEach((b) => b.addEventListener("click", () => this.handlers.onBatchFarm?.(b.getAttribute("data-farm-id"), 3)));
    this.root.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => { saveData.activePresetIndex = Number(b.getAttribute("data-preset")); this.handlers.onSaveChanged?.(); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-select-slot]").forEach((b) => b.addEventListener("click", () => { this.selectedSlot = Number(b.getAttribute("data-select-slot")); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-assign-uid]").forEach((b) => b.addEventListener("click", () => { assignSquadSlot(saveData, saveData.activePresetIndex, this.selectedSlot, b.getAttribute("data-assign-uid")); this.handlers.onSaveChanged?.(); this.showHub(saveData); }));
    this.root.querySelector("[data-toggle-layout]")?.addEventListener("click", () => { this.rosterLayout = this.rosterLayout === "CAROUSEL" ? "GRID" : "CAROUSEL"; this.showHub(saveData); });
    this.root.querySelectorAll("[data-el-filter]").forEach((b) => b.addEventListener("click", () => { this.elementFilter = b.getAttribute("data-el-filter"); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-cat-filter]").forEach((b) => b.addEventListener("click", () => { this.categoryFilter = b.getAttribute("data-cat-filter"); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-rune-modal-uid]").forEach((b) => b.addEventListener("click", () => {
      this.runeModalUid = b.getAttribute("data-rune-modal-uid"); this.runeModalSocket = Number(b.getAttribute("data-rune-modal-socket") || 0); this._fxAction = "SNAP"; this.showHub(saveData);
    }));
    this.root.querySelectorAll("[data-close-rune-modal]").forEach((b) => b.addEventListener("click", (e) => { if (e.target === b) { this.runeModalUid = null; this.showHub(saveData); } }));
    this.root.querySelectorAll("[data-rm-select-socket]").forEach((b) => b.addEventListener("click", () => { this.runeModalSocket = Number(b.getAttribute("data-rm-select-socket")); this._fxAction = "SNAP"; this.showHub(saveData); }));
    this.root.querySelectorAll("[data-rm-unequip]").forEach((b) => b.addEventListener("click", () => { if (unequipRune(saveData, this.runeModalUid, Number(b.getAttribute("data-rm-unequip"))).ok) { this._fxAction = "SNAP"; this.handlers.onSaveChanged?.(); this.showHub(saveData); } }));
    this.root.querySelectorAll("[data-rm-equip-uid]").forEach((b) => b.addEventListener("click", () => { if (equipRune(saveData, this.runeModalUid, this.runeModalSocket, b.getAttribute("data-rm-equip-uid")).ok) { this._fxAction = "SNAP"; this.handlers.onSaveChanged?.(); this.showHub(saveData); } }));
    this.root.querySelectorAll("[data-drawer-uid]").forEach((b) => b.addEventListener("click", () => {
      this.drawerUid = b.getAttribute("data-drawer-uid"); this.drawerTab = b.getAttribute("data-open-tab") || "RUNES";
      if (b.hasAttribute("data-open-socket")) { this.drawerSocket = Number(b.getAttribute("data-open-socket")); this._fxAction = "SNAP"; }
      this.forgeMsg = ""; this.showHub(saveData);
    }));
    this.root.querySelectorAll("[data-equip-rune], [data-unequip-socket], [data-drawer-socket]").forEach((b) => b.addEventListener("click", () => { this._fxAction = "SNAP"; }));
    this.root.querySelectorAll("[data-ascend-star], [data-train-spare], [data-forge-go]").forEach((b) => b.addEventListener("click", () => { this._fxAction = "SHEEN"; }));
    bindMonsterDrawerEvents(this.root, this, saveData, {
      onUpgrade: (uid, slot) => { if (upgradeMonsterSkill(saveData, uid, slot).ok) { this._fxAction = "SHEEN"; this.handlers.onSaveChanged?.(); this.showHub(saveData); } },
      onTrain: (uid) => { if (spendShardsForXp(saveData, uid, SHARD_TRAIN_COST, SHARD_TRAIN_XP).ok) { this._fxAction = "SHEEN"; this.handlers.onSaveChanged?.(); this.showHub(saveData); } },
    });
    if (this.activeTab === "RUNES") bindRunesViewEvents(this.root, this, saveData);
    if (this.activeTab === "SUMMON") bindSummonViewEvents(this.root, this, saveData);
  }

  showBattleResult(outcome, rewardSummary, onContinue) {
    this.root.classList.remove("hidden");
    const won = outcome === "VICTORY";
    const batchTag = rewardSummary?.batchRuns ? ` (x${rewardSummary.batchWins ?? rewardSummary.batchRuns}/${rewardSummary.batchRuns} Batch Farm)` : "";
    const drops = rewardSummary?.runeDrops?.length ? rewardSummary.runeDrops : (rewardSummary?.runeDrop ? [rewardSummary.runeDrop] : []);
    this.root.innerHTML = `
      <div class="modal-backdrop"><div class="result-modal">
        <h2 class="${won ? "win" : "lose"}">${won ? `QUEST VICTORY!${batchTag}` : "SQUAD DEFEATED"}</h2>
        ${won && rewardSummary?.storyOutro ? `<p style="color:#ffe082;font-style:italic">“${rewardSummary.storyOutro}”</p>` : ""}
        ${won && rewardSummary ? `
          <p>+${rewardSummary.survivorXp || rewardSummary.xpPerMonster} Survivor XP (+15%) · +${rewardSummary.benchShare || 0} Bench XP · +${rewardSummary.shardsEarned} Shards${rewardSummary.dustEarned ? ` · +${rewardSummary.dustEarned}✧` : ""}</p>
          ${drops.length ? `<div class="levelup-box">${drops.map((r) => `<div class="lu-row" style="color:${r.color}">${r.icon} <strong>${r.name}</strong> (${r.summary})</div>`).join("")}</div>` : ""}
          ${rewardSummary.levelUps.length > 0 ? `<div class="levelup-box">${rewardSummary.levelUps.map((lu) => `<div class="lu-row">▲ <strong>${lu.name}</strong>${lu.isBench ? " (Bench)" : ""} Lv.${lu.oldLevel} → <strong>Lv.${lu.newLevel}</strong> (HP ${lu.stats.maxHp}, ATK ${lu.stats.atk})</div>`).join("")}</div>` : ""}
        ` : `<p>Adjust your frontline/backline elements and try again.</p>`}
        <button class="btn-primary" id="btn-result-ok">CONTINUE</button>
      </div></div>`;
    this.root.querySelector("#btn-result-ok")?.addEventListener("click", () => onContinue?.());
  }
}

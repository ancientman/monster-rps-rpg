// Meta-game DOM screens: Tap-First RPG Hub, Tutorial Mode Toggle, Help Tooltips, Lore Atlas & Barracks.
import { QUESTS, WORLD_LORE } from "../data/quests.js";
import { DUNGEON_RAIDS } from "../data/dungeons.js";
import { MONSTER_SPECIES } from "../data/monsters.js";
import { RUNE_CLASSES } from "../data/runes.js";
import { ELEMENT_META } from "../data/elements.js";
import { getTeamSynergy } from "../engine/combatMath.js";
import {
  getDeployedSquad,
  assignSquadSlot,
  upgradeMonsterSkill,
  spendShardsForXp,
  getPlayerXpForNextLevel,
  PROFILE_MILESTONES,
  saveGame,
  replaceSaveDataInPlace,
  getAutoBackupMeta,
  restoreAutoBackupInPlace,
  writeAutoBackupSnapshot,
} from "../engine/progression.js";
import {
  getDriveSyncStatus,
  setDriveClientId,
  connectAndSyncDrive,
  pushSaveToDrive,
  pullSaveFromDrive,
  disconnectDrive,
  exportSaveJsonFile,
  parseImportedSaveJson,
  startPeriodicAutoBackup,
} from "../cloud/driveSync.js";
import { claimIdleRewards } from "../engine/idleFarm.js";
import { renderFormationGrid, renderMonsterDeck, renderRuneEquipModal, renderTotemTriadStage } from "./monsterCard.js";
import { renderMonsterDrawer, bindMonsterDrawerEvents, bindRuneEquipModalEvents } from "./monsterDrawer.js";
import { renderRunesView, bindRunesViewEvents } from "./runesView.js";
import { renderSummonView, bindSummonViewEvents } from "./summonView.js";
import { renderExploreView, bindExploreViewEvents } from "./exploreView.js";
import { renderIdleExpeditionWidget, bindIdleExpeditionEvents, renderBattleLootModal } from "./lootWidgets.js";

const SHARD_TRAIN_COST = 20, SHARD_TRAIN_XP = 180;
const HUB_BACKGROUNDS = Object.freeze({
  HOME: "./assets/backgrounds/home_sanctuary.jpg",
  QUESTS: "./assets/backgrounds/quest_map_bg.jpg",
  SQUAD: "./assets/backgrounds/squad_barracks.jpg",
  RUNES: "./assets/backgrounds/sanctum_of_guardians.jpg",
  SUMMON: "./assets/backgrounds/citadel_of_champions.jpg",
  EXPLORE: "./assets/backgrounds/sanctum_of_guardians.jpg",
});
const CATEGORIES = ["ALL", "ATTACK", "TANK", "SUPPORT", "CONTROL"];
const ELEMENTS = ["ALL", "PYRO", "VERDANT", "TIDE"];
const MAP_NODES = Object.freeze([
  { id: "q_farm_xp", x: 13, y: 78, kind: "farm" },
  { id: "q_1_1", x: 22, y: 50, kind: "quest" },
  { id: "q_2_1", x: 36, y: 32, kind: "quest" },
  { id: "q_3_1", x: 52, y: 52, kind: "quest" },
  { id: "q_4_3", x: 63, y: 26, kind: "quest" },
  { id: "q_5_1", x: 77, y: 46, kind: "quest" },
  { id: "q_6_1", x: 88, y: 20, kind: "quest" },
  { id: "raid_magma_leviathan", x: 33, y: 80, kind: "raid" },
  { id: "raid_verdant_titan", x: 52, y: 80, kind: "raid" },
  { id: "raid_celestial_naga", x: 70, y: 80, kind: "raid" },
  { id: "raid_vajraketu_storm", x: 88, y: 78, kind: "raid" },
]);

const TOOLTIPS = Object.freeze({
  RPS: "RPS Triangle: Pyro beats Verdant (+50%), Verdant beats Tide (+50%), Tide beats Pyro (+50%). Counters deal -25%.",
  SLOTS: "Formation: Slots 1–2 anchor the Frontline; Slots 3–4 gain Frontline Guard (-10% DMG) while a frontline ally stands.",
  RUNES: "Runes: Tap any monster's 3 sockets to equip/swap runes. Matching class/element unlocks bonus resonance.",
  PIECES: "Soul Pieces: Collect 10 pieces from Campaign, Raids, or Idle Chests to summon or Star-Ascend monsters.",
  IDLE: "Idle Chests: Accumulate XP, Runes, Dust & Soul Pieces offline for up to 8 hours. Tap to claim.",
});

export class MetaScreens {
  constructor(rootEl, handlers) {
    this.root = rootEl;
    this.handlers = handlers;
    this.activeTab = "HOME";
    this._lastTab = null;
    this.selectedMapNodeId = "q_1_1";
    this.intelModalId = null;
    this.profileModalOpen = false;
    this.worldLoreOpen = false;
    this.tutorialMode = localStorage.getItem("monster_rps_tutorial") !== "off";
    this.tutorialStep = 0;
    this.activeTooltip = null;
    this.profileNotice = "";
    this._fxAction = null;
    this.elementFilter = "ALL";
    this.categoryFilter = "ALL";
    this.selectedSlot = 0;
    this.rosterLayout = "CAROUSEL";
    this.drawerUid = null;
    this.drawerTab = "RUNES";
    this.drawerSocket = 0;
    this.runeModalUid = null;
    this.runeModalSocket = 0;
    this.runeModalMsg = "";
    this.forgeSelection = [];
    this.forgeMsg = "";
    this.runeClassFilter = "ALL";
    this.runeRarityFilter = "ALL";
    this.runeTrayIds = [];
    this.runeRolling = false;
    this.lastForgedRune = null;
    this.lastForgeNote = "";
    this.trainTargetUid = null;
    this.lastSummonPulls = [];
    this.summonMsg = "";
    this.lastIdleClaim = null;
    this.exploreMode = "MONSTERS";
    this.exploreElem = "ALL";
    this.exploreRarity = "ALL";
    this.explorePreviewSpeciesId = null;
  }

  hide() {
    this.drawerUid = null;
    this.runeModalUid = null;
    this.intelModalId = null;
    this.explorePreviewSpeciesId = null;
    this.profileModalOpen = false;
    this.worldLoreOpen = false;
    this.activeTooltip = null;
    this.root.innerHTML = "";
    this.root.classList.add("hidden");
  }

  showHub(saveData) {
    const prevScroll = this.root.scrollTop;
    const prevCarousel = this.root.querySelector(".monster-carousel")?.scrollLeft || 0;
    this.root.classList.remove("hidden");
    const deployed = getDeployedSquad(saveData);
    const synergy = getTeamSynergy(deployed);
    const bgUrl = HUB_BACKGROUNDS[this.activeTab] || HUB_BACKGROUNDS.HOME;
    const bodyHtml =
      this.activeTab === "HOME"
        ? this.renderHomeSanctuary(saveData, deployed, synergy)
        : this.activeTab === "QUESTS"
          ? this.renderQuestList(saveData)
          : this.activeTab === "RUNES"
            ? renderRunesView(saveData, this)
            : this.activeTab === "SUMMON"
              ? renderSummonView(saveData, this)
              : this.activeTab === "EXPLORE"
                ? renderExploreView(saveData, this)
                : this.renderSquadBuilder(saveData, deployed, synergy);
    const drawerMonster = this.drawerUid ? saveData.roster.find((m) => m.uid === this.drawerUid) : null;
    const runeMonster = this.runeModalUid ? saveData.roster.find((m) => m.uid === this.runeModalUid) : null;
    const intelItem = this.intelModalId ? [...QUESTS, ...DUNGEON_RAIDS].find((x) => x.id === this.intelModalId) : null;

    const tabChanged = this._lastTab !== this.activeTab;
    this._lastTab = this.activeTab;
    const fx = this._fxAction;
    this._fxAction = null;
    this.root.innerHTML = `
      <div class="hub-shell" style="min-height:100%;background:linear-gradient(180deg,rgba(10,16,26,0.72),rgba(10,16,26,0.94)),url('${bgUrl}') center/cover fixed">
        <div class="hub-body ${tabChanged ? "tab-enter" : ""}">
          ${this.renderTutorialStrip(saveData)}
          ${bodyHtml}
        </div>
        ${drawerMonster ? renderMonsterDrawer(saveData, drawerMonster, {
          tab: this.drawerTab, activeSocket: this.drawerSocket, forgeSelection: this.forgeSelection, forgeMsg: this.forgeMsg,
        }) : ""}
        ${runeMonster ? renderRuneEquipModal(saveData, runeMonster, this.runeModalSocket, this.runeModalMsg) : ""}
        ${this.explorePreviewSpeciesId ? this.renderExploreTotemModal(this.explorePreviewSpeciesId) : ""}
        ${intelItem ? this.renderIntelModal(saveData, intelItem) : ""}
        ${this.profileModalOpen ? this.renderProfileModal(saveData) : ""}
        ${this.worldLoreOpen ? this.renderWorldLoreModal() : ""}
        ${this.activeTooltip ? this.renderTooltipModal(this.activeTooltip) : ""}
      </div>`;
    if (tabChanged) this.root.querySelectorAll(".rpg-plaque, .quest-card, .m-foil-card, .rune-vault-card, .form-slot-card, .explore-card").forEach((el) => el.classList.add("stagger-item"));
    if (fx === "SHEEN") this.root.querySelectorAll(".drawer-skill-card, .ascend-panel, .forged-reveal, .drawer-bonus-bar").forEach((el) => el.classList.add("sheen-sweep"));
    if (fx === "SNAP") this.root.querySelectorAll(".drawer-socket.active, .foil-socket.filled, .modal-socket-btn.active, .totem-node.active").forEach((el) => el.classList.add("socket-snapped"));
    this.root.scrollTop = tabChanged ? 0 : prevScroll;
    const car = this.root.querySelector(".monster-carousel");
    if (car && !tabChanged) car.scrollLeft = prevCarousel;
    this.bindHubEvents(saveData);
  }

  renderTutorialStrip(saveData) {
    const steps = [
      { label: "1. Deploy", text: "Tap REALM MAP → tap a node medallion → DEPLOY 4v4 for Rune & Soul Piece drops.", tab: "QUESTS" },
      { label: "2. Socket Runes", text: "Tap BARRACKS → tap any + rune socket on a monster card to equip relics.", tab: "SQUAD" },
      { label: "3. Forge & Awaken", text: "Tap SUMMON to pull spirits & awaken 10-piece monsters; tap RUNES to 3→1 forge.", tab: "SUMMON" },
    ];
    const cur = steps[this.tutorialStep % steps.length];
    return `
      <div class="tutorial-ribbon">
        <button class="tut-toggle-btn ${this.tutorialMode ? "is-on" : ""}" data-toggle-tutorial="1">
          ${this.tutorialMode ? "✦ GUIDE" : "◇ GUIDE"}
        </button>
        ${this.tutorialMode ? `
          <button class="tut-step-btn" data-tab="${cur.tab}"><strong>${cur.label}:</strong> ${cur.text}</button>
          <button class="tut-next-btn" data-next-tutorial="1" aria-label="Next guide tip">▸</button>
        ` : `
          <div class="tut-help-pills">
            <button class="help-q-btn" data-tip="RPS">? RPS</button>
            <button class="help-q-btn" data-tip="RUNES">? RUNES</button>
            <button class="help-q-btn" data-tip="IDLE">? IDLE</button>
          </div>
        `}
        <button class="btn-explore-pill ${this.activeTab === "EXPLORE" ? "active" : ""}" data-tab="EXPLORE">🧭 EXPLORE</button>
      </div>`;
  }

  renderExploreTotemModal(speciesId) {
    const sp = MONSTER_SPECIES[speciesId];
    if (!sp) return "";
    const elCol = ELEMENT_META[sp.element]?.color || "#ffd54f";
    const previewUnit = { ...sp, level: 1, equippedRuneIds: [null, null, null] };
    return `
      <div class="drawer-backdrop" data-close-explore-preview="1">
        <div class="monster-drawer" role="dialog" aria-label="${sp.name} Totem Preview">
          <div class="drawer-hdr">
            <img class="drawer-portrait" src="${sp.sprite}" alt="${sp.name}" style="border-color:${elCol}" />
            <div class="drawer-id">
              <h2 style="color:${elCol}">${sp.name} <span class="cat-chip">${sp.category || "GUARDIAN"}</span></h2>
              <div class="drawer-title">${sp.title || sp.role} · Atlas Preview</div>
            </div>
            <button class="drawer-close" data-close-explore-preview="1" aria-label="Close">✕</button>
          </div>
          <div class="drawer-body">
            ${renderTotemTriadStage(previewUnit, [], 0, { previewOnly: true })}
            <div class="drawer-bonus-bar">
              <p class="drawer-lore">${sp.lore || "A mythic guardian awaiting awakening via Summon or Monster Pieces."}</p>
              <div class="xp-line" style="margin-top:6px">Base HP ${sp.baseStats?.maxHp || 0} · ATK ${sp.baseStats?.atk || 0} · DEF ${sp.baseStats?.def || 0} · SPD ${sp.baseStats?.spd || 0}</div>
            </div>
          </div>
        </div>
      </div>`;
  }

  renderTooltipModal(tipKey) {
    const text = TOOLTIPS[tipKey] || TOOLTIPS.RPS;
    return `
      <div class="drawer-backdrop" data-close-tip="1">
        <div class="lore-intel-modal" role="dialog" aria-label="Field Guide Tooltip">
          <div class="drawer-hdr">
            <div class="hdr-crest" style="width:42px;height:42px;font-size:20px">?</div>
            <div class="drawer-id"><h2>CODEX · ${tipKey}</h2><div class="drawer-title">Tactical Field Note</div></div>
            <button class="drawer-close" data-close-tip="1">✕</button>
          </div>
          <div class="drawer-body"><p class="drawer-lore">${text}</p></div>
        </div>
      </div>`;
  }

  renderWorldLoreModal() {
    return `
      <div class="drawer-backdrop" data-close-lore="1">
        <div class="lore-intel-modal" role="dialog" aria-label="World Chronicle">
          <div class="drawer-hdr">
            <div class="hdr-crest" style="width:44px;height:44px;font-size:20px">📜</div>
            <div class="drawer-id"><h2>${WORLD_LORE.title}</h2><div class="drawer-title">${WORLD_LORE.era}</div></div>
            <button class="drawer-close" data-close-lore="1">✕</button>
          </div>
          <div class="drawer-body">
            <div class="drawer-bonus-bar"><p class="drawer-lore">${WORLD_LORE.summary}</p></div>
            ${WORLD_LORE.pillars.map((p) => `<div class="drawer-skill-card"><div class="skill-upg-title" style="color:#ffe082">${p.name}</div><div class="xp-line">${p.rule}</div></div>`).join("")}
          </div>
        </div>
      </div>`;
  }

  renderHomeSanctuary(saveData, deployed, synergy) {
    const prof = saveData.profile || { name: "Warden", title: "Fledgling Keeper", level: 1, xp: 0, battlesWon: 0 };
    const nextWardenXp = getPlayerXpForNextLevel(prof.level);
    const xpPct = Math.min(100, Math.round((prof.xp / Math.max(1, nextWardenXp)) * 100));
    const totalSpecies = Object.keys(MONSTER_SPECIES).length;
    const unlocked = saveData.unlockedFeatures || {};
    const clearedSet = new Set(saveData.completedQuests || []);
    const nextMilestone = PROFILE_MILESTONES.find((m) => !(m.questId && clearedSet.has(m.questId)) && !(m.minLevel && prof.level >= m.minLevel));
    const nextQuest = QUESTS.find((q) => q.mode !== "XP_FARM" && !clearedSet.has(q.id)) || QUESTS.find((q) => q.mode === "XP_FARM") || QUESTS[0];

    return `
      <div class="rpg-plaque">
        <div class="q-top">
          <span class="q-code">⚜ ${prof.name.toUpperCase()} · LV.${prof.level}</span>
          <div style="display:flex;gap:5px">
            <button class="help-q-btn" data-tip="IDLE">?</button>
            <button class="btn-shard-upg" data-open-profile="1">PROFILE</button>
          </div>
        </div>
        <div class="q-title" style="font-size:15px">${prof.title}</div>
        <div class="sbar-track" style="height:6px;margin:7px 0"><div class="sbar-fill" style="width:${xpPct}%;background:linear-gradient(90deg,#d4af37,#ffe082)"></div></div>
        <div class="q-footer" style="margin-top:4px">
          <span class="q-meta">${saveData.roster.length}/${totalSpecies} Spirits · ${prof.battlesWon || 0} Wins</span>
          <button class="btn-shard-upg" data-open-lore="1">📜 WORLD LORE</button>
        </div>
        ${nextMilestone && this.tutorialMode ? `<div class="q-meta" style="color:#80cbc4;margin-top:5px">Next: ${nextMilestone.desc}</div>` : ""}
      </div>

      ${renderIdleExpeditionWidget(saveData, this.lastIdleClaim)}

      <div class="rpg-plaque">
        <div class="q-top"><span class="q-code">⚔ ACTIVE SQUAD</span><span class="q-lvl">${saveData.completedQuests.length}/${QUESTS.length + DUNGEON_RAIDS.length}</span></div>
        <div class="sanctuary-squad-row">
          ${deployed.map((m) => `
            <button class="sanc-unit-btn" data-drawer-uid="${m.uid}" data-open-tab="LORE" style="border-color:${ELEMENT_META[m.element].color}">
              <img src="${m.sprite}" alt="${m.name}" />
              <div class="sanc-u-name">${m.name}</div>
              <div class="sanc-u-sub">Lv.${m.level}</div>
            </button>`).join("")}
        </div>
        <div class="synergy-badges">
          ${synergy.hasHarmony ? `<span class="syn-tag">Tri-Harmony</span>` : ""}
          ${synergy.hasPair ? `<span class="syn-tag">Pair</span>` : ""}
          ${synergy.hasRoleSynergy ? `<span class="syn-tag">Role</span>` : ""}
        </div>
        <div class="q-footer">
          <button class="btn-farm" data-tab="SQUAD">🛡 BARRACKS</button>
          <button class="btn-primary" data-quest-id="${nextQuest.id}">⚔ ${nextQuest.code}</button>
        </div>
      </div>

      <div class="plaque-grid">
        <button class="rpg-plaque plaque-cta" data-tab="QUESTS">
          <span class="q-code">🗺 REALM MAP</span><strong>Expeditions</strong>
          <small>${unlocked.RAIDS ? "Campaign + 4 Raids" : "Chapters 1–6"}</small>
        </button>
        <button class="rpg-plaque plaque-cta" data-tab="${unlocked.RUNES ? "RUNES" : "HOME"}" ${!unlocked.RUNES ? 'data-locked-msg="Clear Ch.2-1 or reach Lv.3 for Runes."' : ""}>
          <span class="q-code">💎 RUNE ALTAR</span><strong>${(saveData.runes || []).length} Relics</strong>
          <small>3→1 Forge & Quests</small>
        </button>
      </div>
      <button class="rpg-plaque plaque-cta" data-tab="EXPLORE" style="width:100%">
        <span class="q-code">🧭 EXPLORE ATLAS</span><strong>Monster &amp; Mythic Rune Explorer</strong>
        <small>Browse all 24 Spirits, 10 Relics (Vajra, Chakra, Agni, Lotus, Kavach) &amp; Totem Triads</small>
      </button>`;
  }

  renderProfileModal(saveData) {
    const prof = saveData.profile || { name: "Warden", title: "Fledgling Keeper", level: 1, xp: 0, battlesWon: 0 };
    const nextWardenXp = getPlayerXpForNextLevel(prof.level);
    const clearedSet = new Set(saveData.completedQuests || []);
    const totalSpecies = Object.keys(MONSTER_SPECIES).length;
    const savedTime = prof.lastSavedAt ? new Date(prof.lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Just now";
    const cloud = getDriveSyncStatus();
    const cloudTime = cloud.lastSyncedAt ? new Date(cloud.lastSyncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Never";
    const autoBak = getAutoBackupMeta();
    const autoBakTime = autoBak.savedAt ? new Date(autoBak.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "None yet";
    startPeriodicAutoBackup(() => saveData, writeAutoBackupSnapshot);

    return `
      <div class="drawer-backdrop" data-close-profile="1">
        <div class="lore-intel-modal" role="dialog" aria-label="Warden Profile">
          <div class="drawer-hdr">
            <div class="hdr-crest" style="width:46px;height:46px;font-size:22px">⚜</div>
            <div class="drawer-id">
              <h2>${prof.name} · Lv.${prof.level}</h2>
              <div class="drawer-title">${prof.title} · Auto-Saved (${savedTime})</div>
            </div>
            <button class="drawer-close" data-close-profile="1">✕</button>
          </div>
          <div class="drawer-body">
            <div class="drawer-bonus-bar">
              <div class="drawer-sec-hdr"><span>WARDEN NAME</span><span>${prof.xp}/${nextWardenXp} XP</span></div>
              <div style="display:flex;gap:6px;margin-top:7px">
                <input id="inp-warden-name" type="text" maxlength="18" value="${prof.name}" style="flex:1;background:#0b121c;border:1px solid #d4af37;border-radius:8px;padding:6px 9px;color:#fff;font-weight:700;font-size:12px" />
                <button class="btn-primary" id="btn-save-warden-name">SAVE</button>
              </div>
              <div class="q-meta" style="margin-top:6px">Roster ${saveData.roster.length}/${totalSpecies} · Wins ${prof.battlesWon || 0}</div>
            </div>

            <div class="drawer-bonus-bar cloud-sync-box">
              <div class="drawer-sec-hdr">
                <span>☁ GOOGLE DRIVE CLOUD SYNC</span>
                <span class="cloud-status-pill ${cloud.connected ? "is-on" : ""}">${!cloud.online ? "OFFLINE · LOCAL" : cloud.syncing ? "SYNCING..." : cloud.connected ? `LINKED · ${cloudTime}` : "LOCAL ONLY"}</span>
              </div>
              <div class="xp-line" style="margin-top:4px">Stores a private <code>monster_dhamasha_save.json</code> in your Google Drive AppData folder (offline-first).</div>
              <div style="display:flex;gap:6px;margin-top:7px">
                <input id="inp-gdrive-cid" class="cloud-input" type="text" placeholder="Paste Google OAuth Web Client ID (*.apps.googleusercontent.com)" value="${cloud.clientId}" />
                <button class="btn-shard-upg" id="btn-save-gdrive-cid">SET</button>
              </div>
              <div class="cloud-btn-row">
                ${cloud.connected ? `
                  <button class="btn-primary" id="btn-drive-sync" ${cloud.syncing ? "disabled" : ""}>↻ SYNC NOW</button>
                  <button class="btn-shard-upg" id="btn-drive-push" ${cloud.syncing ? "disabled" : ""}>⬆ PUSH</button>
                  <button class="btn-shard-upg" id="btn-drive-pull" ${cloud.syncing ? "disabled" : ""}>⬇ PULL</button>
                  <button class="btn-forge-pick" id="btn-drive-disconnect">UNLINK</button>
                ` : `
                  <button class="btn-primary" id="btn-drive-connect" ${cloud.syncing ? "disabled" : ""}>☁ CONNECT GOOGLE DRIVE</button>
                `}
              </div>
              ${cloud.lastMessage ? `<div class="forge-msg" style="margin-top:6px">${cloud.lastMessage}</div>` : ""}
              ${cloud.error ? `<div class="cloud-err" style="margin-top:6px">${cloud.error}</div>` : ""}
              <details class="cloud-setup-guide">
                <summary>How to get a free Google OAuth Web Client ID (1 min)</summary>
                <ol>
                  <li>Open Google Cloud Console → enable <strong>Google Drive API</strong>.</li>
                  <li>Credentials → Create <strong>OAuth 2.0 Client ID (Web application)</strong>.</li>
                  <li>Add Authorized JS Origin: <code>${cloud.origin || "https://ancientman.github.io"}</code> and <code>https://ancientman.github.io</code>.</li>
                  <li>Paste the Client ID above (no secret needed) and tap <strong>Connect</strong>.</li>
                </ol>
              </details>
              <div class="drawer-sec-hdr" style="margin-top:9px">
                <span>💾 AUTO-BACKUP &amp; JSON</span>
                <span class="q-meta">${autoBak.exists ? `Snapshot ${autoBakTime} (${autoBak.reason})` : "No snapshot yet"}</span>
              </div>
              <div class="cloud-btn-row">
                <button class="btn-shard-upg" id="btn-restore-auto-backup" ${autoBak.exists ? "" : "disabled"}>↺ Restore Auto-Backup</button>
                <button class="btn-shard-upg" id="btn-export-json">⬇ Download JSON Backup</button>
                <button class="btn-shard-upg" id="btn-import-json">⬆ Import JSON</button>
                <input id="inp-import-json" type="file" accept="application/json,.json" style="display:none" />
              </div>
              ${this.backupMsg ? `<div class="forge-msg" style="margin-top:6px">${this.backupMsg}</div>` : ""}
            </div>
            <div class="drawer-bonus-bar">
              <div class="drawer-sec-hdr"><span>MILESTONES</span></div>
              <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px">
                ${PROFILE_MILESTONES.map((ms) => {
                  const done = Boolean((ms.questId && clearedSet.has(ms.questId)) || (ms.minLevel && prof.level >= ms.minLevel));
                  return `<div class="insp-sk" style="border-color:${done ? "#4caf50" : "#263950"}">
                    <span><strong style="color:${done ? "#69f0ae" : "#ffe082"}">${done ? "✓" : "🔒"} ${ms.label}</strong> · ${ms.desc}</span>
                  </div>`;
                }).join("")}
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  renderQuestList(saveData) {
    const unlockedRaids = Boolean(saveData.unlockedFeatures?.RAIDS);
    const allNodes = [...QUESTS, ...(unlockedRaids ? DUNGEON_RAIDS : [])];
    const selected = allNodes.find((x) => x.id === this.selectedMapNodeId) || QUESTS[1] || QUESTS[0];
    const selIsRaid = DUNGEON_RAIDS.some((r) => r.id === selected.id);
    const selCleared = saveData.completedQuests.includes(selected.id);
    const selXp = Math.round(selected.rewards.xp * (selected.xpMultiplier || 1));
    const selBoss = MONSTER_SPECIES[selected.bossSpeciesId || selected.waves[selected.waves.length - 1]?.[0]?.speciesId];
    const visibleNodes = MAP_NODES.filter((n) => n.kind !== "raid" || unlockedRaids);
    const campPath = visibleNodes.filter((n) => n.kind !== "raid").map((n) => `${n.x},${n.y}`).join(" ");
    const raidPath = visibleNodes.filter((n) => n.kind === "raid").map((n) => `${n.x},${n.y}`).join(" ");

    return `
      <div class="quest-map-stage" aria-label="Interactive Realm Quest Map">
        <svg class="quest-map-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="${campPath}" fill="none" stroke="rgba(255,224,130,0.55)" stroke-width="0.9" stroke-dasharray="2.4 1.8" />
          ${unlockedRaids ? `<polyline points="${raidPath}" fill="none" stroke="rgba(255,112,67,0.55)" stroke-width="0.9" stroke-dasharray="2 2" />` : ""}
        </svg>
        ${visibleNodes.map((node) => {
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
            <div class="q-top"><span class="q-code">${selected.loreTag || `QUEST ${selected.code}`}</span><span class="q-lvl">Lv.${selected.recommendedLevel} ${selCleared ? "✓" : ""}</span></div>
            <div class="q-title" style="font-size:15px">${selected.code} · ${selected.title}</div>
            <div class="q-meta">+${selXp} XP · +${selected.rewards.shards}✦ · 🧩 + Runes</div>
          </div>
        </div>
        <div class="q-footer">
          <button class="btn-shard-upg" data-intel-id="${selected.id}">📖 CHRONICLE</button>
          <div class="q-actions">
            ${!selIsRaid && selCleared ? `<button class="btn-farm" data-farm-id="${selected.id}">x3 Farm</button>` : ""}
            <button class="btn-primary" ${selIsRaid ? `data-raid-id="${selected.id}"` : `data-quest-id="${selected.id}"`}>${selIsRaid ? "RAID" : "DEPLOY"}</button>
          </div>
        </div>
      </div>

      ${unlockedRaids ? `
        <div class="raid-strip-hdr"><span class="roster-heading">🔥 RAID SANCTUMS</span><button class="help-q-btn" data-tip="RPS">? RPS</button></div>
        <div class="raid-pill-grid">
          ${DUNGEON_RAIDS.map((raid) => {
            const cleared = saveData.completedQuests.includes(raid.id);
            const boss = MONSTER_SPECIES[raid.bossSpeciesId];
            const topDrop = Object.entries(raid.runeDropTable.classWeights).sort((a, b) => b[1] - a[1])[0];
            const clsMeta = RUNE_CLASSES[topDrop?.[0]];
            return `
              <button class="rpg-plaque raid-mini-tile ${cleared ? "is-cleared" : ""}" data-intel-id="${raid.id}">
                ${boss ? `<img class="raid-boss-mug" src="${boss.sprite}" alt="${boss.name}" />` : ""}
                <div class="q-code">${raid.code} · Lv.${raid.recommendedLevel}</div>
                <strong>${boss?.name || raid.title}</strong>
                <small>${clsMeta?.icon || "💎"} ${clsMeta?.name || "Rune"} ${cleared ? "✓" : ""}</small>
              </button>`;
          }).join("")}
        </div>
      ` : `<div class="rpg-plaque"><div class="q-code">🔒 RAIDS LOCKED</div><div class="q-meta">Clear Ch.3-1 or reach Warden Lv.4.</div></div>`}`;
  }

  renderIntelModal(saveData, item) {
    const isRaid = DUNGEON_RAIDS.some((r) => r.id === item.id);
    const cleared = saveData.completedQuests.includes(item.id);
    const boss = MONSTER_SPECIES[item.bossSpeciesId || item.waves[item.waves.length - 1]?.[0]?.speciesId];
    return `
      <div class="drawer-backdrop" data-close-intel="1">
        <div class="lore-intel-modal" role="dialog" aria-label="${item.title} Chronicle">
          <div class="drawer-hdr">
            ${boss ? `<img class="drawer-portrait" src="${boss.sprite}" alt="${boss.name}" />` : ""}
            <div class="drawer-id">
              <h2>${item.code} · ${item.title}</h2>
              <div class="drawer-title">${item.loreTag || `Rec. Lv.${item.recommendedLevel}`}</div>
            </div>
            <button class="drawer-close" data-close-intel="1">✕</button>
          </div>
          <div class="drawer-body">
            ${item.storyIntro ? `<div class="drawer-bonus-bar"><p class="drawer-lore">📜 ${item.storyIntro}</p>${cleared && item.storyOutro ? `<p class="forge-msg" style="margin-top:6px">✓ Epilogue: ${item.storyOutro}</p>` : ""}</div>` : ""}
            ${isRaid ? `<div class="drawer-bonus-bar"><div class="drawer-sec-hdr">⚙ BOSS MECHANICS</div>${item.bossMechanics.map((m) => `<p class="q-meta" style="margin-top:4px"><strong style="color:#ffe082">${m.name}:</strong> ${m.description}</p>`).join("")}</div>` : ""}
            <div class="drawer-bonus-bar">
              <div class="drawer-sec-hdr">⚔ WAVE ENCOUNTERS</div>
              ${item.waves.map((w, wi) => `<div class="wave-spread-row"><strong>W${wi + 1}:</strong> ${w.map((e) => `<span class="intel-chip ${e.isBoss ? "boss" : ""}">${MONSTER_SPECIES[e.speciesId]?.name || e.speciesId} Lv.${e.level}</span>`).join("")}</div>`).join("")}
            </div>
            <div class="q-footer">
              <span>+${Math.round(item.rewards.xp * (item.xpMultiplier || 1))} XP · +${item.rewards.shards}✦ · +${item.rewards.runeDust || 0}✧</span>
              <button class="btn-primary" ${isRaid ? `data-raid-id="${item.id}"` : `data-quest-id="${item.id}"`}>${isRaid ? "ENTER RAID" : "DEPLOY 4v4"}</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  renderSquadBuilder(saveData, deployed, synergy) {
    const preset = saveData.squadPresets[saveData.activePresetIndex];
    const totalSpecies = Object.keys(MONSTER_SPECIES).length;
    const filtered = saveData.roster.filter(
      (m) => (this.elementFilter === "ALL" || m.element === this.elementFilter) &&
             (this.categoryFilter === "ALL" || (m.category || "ATTACK") === this.categoryFilter)
    );
    return `
      <div class="preset-bar" style="grid-template-columns:repeat(4,1fr)">
        ${saveData.squadPresets.map((p, idx) => `<button class="preset-btn ${idx === saveData.activePresetIndex ? "active" : ""}" data-preset="${idx}">Team ${idx + 1}</button>`).join("")}
      </div>
      <div class="synergy-badges">
        ${synergy.hasHarmony ? `<span class="syn-tag">Tri-Harmony</span>` : `<span class="syn-tag muted">Pyro+Verdant+Tide</span>`}
        ${synergy.hasPair ? `<span class="syn-tag">Pair</span>` : ""}
        <button class="help-q-btn" data-tip="SLOTS">? LINE</button>
        <button class="help-q-btn" data-tip="RUNES">? RUNES</button>
      </div>
      ${renderFormationGrid(deployed, this.selectedSlot)}
      <div class="roster-header-row">
        <h3 class="roster-heading">Barracks (${saveData.roster.length}/${totalSpecies}) → S${this.selectedSlot + 1}</h3>
        <button class="filter-pill active" data-toggle-layout="1">${this.rosterLayout === "CAROUSEL" ? "⊞ GRID" : "⇄ DECK"}</button>
        <div class="filter-bar" style="width:100%">${ELEMENTS.map((el) => `<button class="filter-pill el-${el.toLowerCase()} ${this.elementFilter === el ? "active" : ""}" data-el-filter="${el}">${el}</button>`).join("")}</div>
        <div class="filter-bar" style="width:100%">${CATEGORIES.map((cat) => `<button class="filter-pill ${this.categoryFilter === cat ? "active" : ""}" data-cat-filter="${cat}">${cat}</button>`).join("")}</div>
      </div>
      ${renderMonsterDeck(saveData, filtered, preset.slots, this.selectedSlot, this.rosterLayout)}`;
  }

  bindHubEvents(saveData) {
    this.root.querySelector("[data-toggle-tutorial]")?.addEventListener("click", () => {
      this.tutorialMode = !this.tutorialMode;
      localStorage.setItem("monster_rps_tutorial", this.tutorialMode ? "on" : "off");
      this.showHub(saveData);
    });
    this.root.querySelector("[data-next-tutorial]")?.addEventListener("click", () => {
      this.tutorialStep = (this.tutorialStep + 1) % 3;
      this.showHub(saveData);
    });
    this.root.querySelectorAll("[data-tip]").forEach((b) => b.addEventListener("click", () => { this.activeTooltip = b.getAttribute("data-tip"); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-close-tip]").forEach((b) => b.addEventListener("click", (e) => { if (e.target === b) { this.activeTooltip = null; this.showHub(saveData); } }));
    this.root.querySelectorAll("[data-open-lore]").forEach((b) => b.addEventListener("click", () => { this.worldLoreOpen = true; this.showHub(saveData); }));
    this.root.querySelectorAll("[data-close-lore]").forEach((b) => b.addEventListener("click", (e) => { if (e.target === b) { this.worldLoreOpen = false; this.showHub(saveData); } }));
    this.root.querySelectorAll("[data-locked-msg]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopImmediatePropagation();
      this.profileNotice = b.getAttribute("data-locked-msg");
      this.showHub(saveData);
    }));
    this.root.querySelectorAll("[data-open-profile]").forEach((b) => b.addEventListener("click", () => { this.profileModalOpen = true; this.showHub(saveData); }));
    this.root.querySelectorAll("[data-close-profile]").forEach((b) => b.addEventListener("click", (e) => { if (e.target === b) { this.profileModalOpen = false; this.showHub(saveData); } }));
    this.root.querySelector("#btn-save-warden-name")?.addEventListener("click", () => {
      const val = this.root.querySelector("#inp-warden-name")?.value?.trim();
      if (val && saveData.profile) { saveData.profile.name = val; this.handlers.onSaveChanged?.(); this.profileModalOpen = false; this.showHub(saveData); }
    });
    const applyImported = (remote) => {
      if (replaceSaveDataInPlace(saveData, remote)) { this.handlers.onSaveChanged?.(); }
    };
    this.root.querySelector("#btn-save-gdrive-cid")?.addEventListener("click", () => {
      const cid = this.root.querySelector("#inp-gdrive-cid")?.value || "";
      setDriveClientId(cid);
      this.backupMsg = cid.trim() ? "Google OAuth Client ID saved locally." : "Cleared Google OAuth Client ID.";
      this.showHub(saveData);
    });
    this.root.querySelector("#btn-drive-connect")?.addEventListener("click", async () => {
      const cid = this.root.querySelector("#inp-gdrive-cid")?.value?.trim();
      if (cid) setDriveClientId(cid);
      this.backupMsg = "";
      this.showHub(saveData);
      await connectAndSyncDrive(saveData, applyImported);
      this.showHub(saveData);
    });
    this.root.querySelector("#btn-drive-sync")?.addEventListener("click", async () => {
      this.showHub(saveData);
      await connectAndSyncDrive(saveData, applyImported);
      this.showHub(saveData);
    });
    this.root.querySelector("#btn-drive-push")?.addEventListener("click", async () => {
      await pushSaveToDrive(saveData);
      this.showHub(saveData);
    });
    this.root.querySelector("#btn-drive-pull")?.addEventListener("click", async () => {
      await pullSaveFromDrive(applyImported);
      this.showHub(saveData);
    });
    this.root.querySelector("#btn-drive-disconnect")?.addEventListener("click", () => {
      disconnectDrive();
      this.showHub(saveData);
    });
    this.root.querySelector("#btn-restore-auto-backup")?.addEventListener("click", () => {
      const res = restoreAutoBackupInPlace(saveData);
      if (res.ok) {
        this.handlers.onSaveChanged?.();
        const ts = res.savedAt ? new Date(res.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "latest";
        this.backupMsg = `Restored Auto-Backup (${ts} · Lv.${res.level}, ${res.rosterCount} Spirits)!`;
      } else {
        this.backupMsg = res.error || "Auto-backup restore failed.";
      }
      this.showHub(saveData);
    });
    this.root.querySelector("#btn-export-json")?.addEventListener("click", () => {
      exportSaveJsonFile(saveData);
      this.backupMsg = "Downloaded Monster Dhamasha JSON backup!";
      this.showHub(saveData);
    });
    this.root.querySelector("#btn-import-json")?.addEventListener("click", () => {
      this.root.querySelector("#inp-import-json")?.click();
    });
    this.root.querySelector("#inp-import-json")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = parseImportedSaveJson(reader.result);
        if (!parsed.ok) { this.backupMsg = `Import failed: ${parsed.error}`; this.showHub(saveData); return; }
        applyImported(parsed.data);
        this.backupMsg = `Restored save (Warden Lv.${saveData.profile?.level || 1}, ${saveData.roster.length} Spirits)!`;
        this.showHub(saveData);
      };
      reader.readAsText(file);
    });
    this.root.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
      if (b.hasAttribute("data-locked-msg")) return;
      this.activeTab = b.getAttribute("data-tab");
      this.showHub(saveData);
    }));
    this.root.querySelectorAll("[data-map-node]").forEach((b) => b.addEventListener("click", () => { this.selectedMapNodeId = b.getAttribute("data-map-node"); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-intel-id]").forEach((b) => b.addEventListener("click", () => { this.intelModalId = b.getAttribute("data-intel-id"); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-close-intel]").forEach((b) => b.addEventListener("click", (e) => { if (e.target === b) { this.intelModalId = null; this.showHub(saveData); } }));
    this.root.querySelectorAll("[data-close-explore-preview]").forEach((b) => b.addEventListener("click", (e) => {
      if (e.target === b || b.classList.contains("drawer-close")) { this.explorePreviewSpeciesId = null; this.showHub(saveData); }
    }));
    this.root.querySelectorAll("[data-quest-id]").forEach((b) => b.addEventListener("click", () => this.handlers.onStartQuest?.(b.getAttribute("data-quest-id"))));
    this.root.querySelectorAll("[data-raid-id]").forEach((b) => b.addEventListener("click", () => this.handlers.onStartRaid?.(b.getAttribute("data-raid-id"))));
    this.root.querySelectorAll("[data-farm-id]").forEach((b) => b.addEventListener("click", () => this.handlers.onBatchFarm?.(b.getAttribute("data-farm-id"), 3)));
    this.root.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => { saveData.activePresetIndex = Number(b.getAttribute("data-preset")); this.handlers.onSaveChanged?.(); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-select-slot]").forEach((b) => b.addEventListener("click", () => { this.selectedSlot = Number(b.getAttribute("data-select-slot")); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-assign-uid]").forEach((b) => b.addEventListener("click", () => { assignSquadSlot(saveData, saveData.activePresetIndex, this.selectedSlot, b.getAttribute("data-assign-uid")); this.handlers.onSaveChanged?.(); this.showHub(saveData); }));
    this.root.querySelector("[data-toggle-layout]")?.addEventListener("click", () => { this.rosterLayout = this.rosterLayout === "CAROUSEL" ? "GRID" : "CAROUSEL"; this.showHub(saveData); });
    this.root.querySelectorAll("[data-el-filter]").forEach((b) => b.addEventListener("click", () => { this.elementFilter = b.getAttribute("data-el-filter"); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-cat-filter]").forEach((b) => b.addEventListener("click", () => { this.categoryFilter = b.getAttribute("data-cat-filter"); this.showHub(saveData); }));
    this.root.querySelectorAll("[data-open-rune-modal]").forEach((b) => b.addEventListener("click", () => {
      this.runeModalUid = b.getAttribute("data-open-rune-modal");
      this.runeModalSocket = Number(b.getAttribute("data-socket-idx") || 0);
      this.runeModalMsg = "";
      this._fxAction = "SNAP";
      this.showHub(saveData);
    }));
    this.root.querySelectorAll("[data-drawer-uid]").forEach((b) => b.addEventListener("click", () => {
      this.drawerUid = b.getAttribute("data-drawer-uid");
      this.drawerTab = b.getAttribute("data-open-tab") || "LORE";
      this.forgeMsg = "";
      this.showHub(saveData);
    }));
    bindRuneEquipModalEvents(this.root, this, saveData, () => { this._fxAction = "SNAP"; this.handlers.onSaveChanged?.(); });
    bindMonsterDrawerEvents(this.root, this, saveData, {
      onUpgrade: (uid, slot) => { if (upgradeMonsterSkill(saveData, uid, slot).ok) { this._fxAction = "SHEEN"; this.handlers.onSaveChanged?.(); this.showHub(saveData); } },
      onTrain: (uid) => { if (spendShardsForXp(saveData, uid, SHARD_TRAIN_COST, SHARD_TRAIN_XP).ok) { this._fxAction = "SHEEN"; this.handlers.onSaveChanged?.(); this.showHub(saveData); } },
    });
    bindIdleExpeditionEvents(this.root, saveData, (claimRes) => {
      this.lastIdleClaim = claimRes;
      this.handlers.onSaveChanged?.();
      this.showHub(saveData);
    });
    if (this.activeTab === "RUNES") bindRunesViewEvents(this.root, this, saveData);
    if (this.activeTab === "SUMMON") bindSummonViewEvents(this.root, this, saveData);
    if (this.activeTab === "EXPLORE") bindExploreViewEvents(this.root, this, saveData);
  }

  showBattleResult(outcome, rewardSummary, onContinue, saveData = null) {
    this.root.classList.remove("hidden");
    const won = outcome === "VICTORY";
    if (!won) {
      this.root.innerHTML = `<div class="modal-backdrop"><div class="result-modal"><h2 class="lose">SQUAD DEFEATED</h2><p>Adjust formation or elemental counters and retry.</p><button class="btn-primary" id="btn-result-ok">CONTINUE</button></div></div>`;
      this.root.querySelector("#btn-result-ok")?.addEventListener("click", () => onContinue?.());
      return;
    }
    this.root.innerHTML = renderBattleLootModal(rewardSummary, saveData);
    this.root.querySelector("#btn-result-ok")?.addEventListener("click", () => onContinue?.());
    this.root.querySelectorAll("[data-redeem-piece]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!saveData) return;
        const spId = btn.getAttribute("data-redeem-piece");
        saveGame(saveData);
        this.handlers.onSaveChanged?.();
        btn.textContent = "✓ AWAKENED (IN SUMMON)";
        btn.disabled = true;
        void spId;
      });
    });
  }
}

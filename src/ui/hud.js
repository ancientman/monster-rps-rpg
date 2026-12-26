/**
 * DOM Battle HUD Controller:
 * Decluttered Quest/Wave plaque, 6-step speed timeline, tap-to-inspect popover for both
 * ally and enemy units, and bottom 3-tier skill plaques with AUTO / 2x speed toggles.
 */
import { SKILLS } from "../data/skills.js";
import { ELEMENT_META } from "../data/elements.js";
import { getSkillRankFor, getEffectiveSkillPower, getEffectiveStatusChance } from "../engine/combatMath.js";
import { getAllCombatants, getActiveActor, getTimeline, getUnitSkills, canUseSkill, getSkillCooldownRemaining } from "../engine/battleState.js";

const STATUS_CODES = Object.freeze({
  BURN: "BRN", POISON: "PSN", REGEN: "RGN", SPD_DOWN: "SPD-", DEF_DOWN: "DEF-", ATK_UP: "ATK+",
});

export class BattleHud {
  constructor(rootEl, handlers) {
    this.root = rootEl;
    this.handlers = handlers; // { onUseSkill, onToggleAuto, onToggleSpeed, onQuit, onCloseInspect }
    this.autoMode = false;
    this.speedMultiplier = 1;
    this._mountedQuest = null;
  }

  render(state, inspectedUid = null) {
    if (!state) { this._mountedQuest = null; this.root.innerHTML = ""; return; }
    const enterCls = this._mountedQuest !== state.questId ? "hud-enter" : "";
    this._mountedQuest = state.questId;

    const actor = getActiveActor(state);
    const isPlayerTurn = actor && actor.side === "PLAYER" && state.status === "IN_PROGRESS";
    const timeline = getTimeline(state, 6);
    const skills = actor ? getUnitSkills(actor) : [];
    const inspected = inspectedUid ? getAllCombatants(state).find((u) => u.uid === inspectedUid && u.stats.hp > 0) : null;

    this.root.innerHTML = `
      <div class="hud-top ${enterCls}">
        <div class="quest-banner">
          <div class="quest-title">${state.isRaid ? "" : "QUEST "}${state.questCode}: ${state.questTitle.toUpperCase()}</div>
          <div class="wave-pill">WAVE ${state.waveIndex + 1}/${state.totalWaves}</div>
          <button class="btn-icon" data-action="quit" title="Retreat">II</button>
        </div>
        <div class="timeline-bar">
          ${timeline.map((t, i) => `
            <div class="timeline-node ${i === 0 ? "is-now" : ""} side-${t.side.toLowerCase()}"
                 style="border-color:${ELEMENT_META[t.element]?.color || "#fff"}" title="${t.side}">
              <span>${t.speciesId.slice(0, 3).toUpperCase()}</span>
            </div>`).join("")}
        </div>
      </div>

      ${inspected ? this.renderInspectPopover(inspected) : ""}

      <div class="hud-bottom ${enterCls}">
        <div class="actor-status">
          ${actor ? `
            <span class="actor-side-pill ${actor.side === "PLAYER" ? "ally" : "enemy"}">${actor.side === "PLAYER" ? "ALLY" : "FOE"}</span>
            <span><strong>${actor.name}</strong> · E ${actor.energy}/${actor.maxEnergy} · T${(actor.turnsTaken || 0) + 1}</span>
            ${this.renderStatusBadges(actor.statuses)}
          ` : ""}
        </div>
        <div class="controls-row">
          <div class="skill-cards">
            ${skills.map((sk) => this.renderSkillCard(sk, actor, isPlayerTurn)).join("")}
          </div>
          <div class="toggles-col">
            <button class="btn-toggle ${this.autoMode ? "active" : ""}" data-action="auto">AUTO</button>
            <button class="btn-toggle ${this.speedMultiplier > 1 ? "active" : ""}" data-action="speed">${this.speedMultiplier}x</button>
          </div>
        </div>
      </div>`;

    this.bindEvents(actor, isPlayerTurn);
  }

  renderInspectPopover(unit) {
    const isAlly = unit.side === "PLAYER";
    const elem = ELEMENT_META[unit.element] || { label: unit.element, color: "#fff" };
    const unitSkills = getUnitSkills(unit);
    return `
      <aside class="battle-inspect-popover ${isAlly ? "ally" : "enemy"}" role="dialog" aria-label="Inspect ${unit.name}">
        <div class="insp-hdr">
          <img class="insp-img" src="${unit.sprite}" alt="${unit.name}" />
          <div class="insp-id">
            <div class="insp-row">
              <span class="actor-side-pill ${isAlly ? "ally" : "enemy"}">${isAlly ? "ALLY" : unit.isBoss ? "RAID BOSS" : "ENEMY"}</span>
              <strong style="color:${elem.color}">${unit.name}</strong>
              <span class="insp-lv">Lv.${unit.level}</span>
            </div>
            <div class="insp-sub">${elem.label || unit.element} · ${unit.category || "ATTACK"} · ${unit.role || "Unit"} · ${unit.slot < 2 ? "FRONTLINE" : "BACKLINE"}</div>
          </div>
          <button class="insp-close" data-action="close-inspect" aria-label="Close">✕</button>
        </div>
        <div class="insp-stats">
          <span>HP <strong>${unit.stats.hp}/${unit.stats.maxHp}</strong></span>
          <span>ATK <strong>${unit.stats.atk}</strong></span>
          <span>DEF <strong>${unit.stats.def}</strong></span>
          <span>SPD <strong>${unit.stats.spd}</strong></span>
        </div>
        <div class="insp-statuses">
          ${unit.statuses?.length ? this.renderStatusBadges(unit.statuses) : `<span class="insp-none">No active statuses${unit.enraged ? " · ENRAGED" : ""}</span>`}
        </div>
        <div class="insp-skills">
          ${unitSkills.map((sk) => {
            const tier = sk.tier || 1;
            const rank = getSkillRankFor(unit, sk);
            const pwr = getEffectiveSkillPower(unit, sk).toFixed(2);
            const eff = sk.effect ? ` · ${STATUS_CODES[sk.effect.type] || sk.effect.type} ${Math.round(getEffectiveStatusChance(unit, sk) * 100)}%` : "";
            return `<div class="insp-sk"><strong>T${tier}·R${rank} ${sk.name}</strong> <span>${pwr}x · ${sk.energyCost ? `${sk.energyCost}E ` : ""}CD${sk.cooldown || 0}${eff}</span></div>`;
          }).join("")}
        </div>
      </aside>`;
  }

  renderStatusBadges(statuses = []) {
    if (!statuses.length) return "";
    return `<span class="hud-status-row">${statuses.map((st) => {
      const code = STATUS_CODES[st.type] || st.type;
      return `<span class="status-badge st-${st.type.toLowerCase()}">${code} ${st.turns}</span>`;
    }).join("")}</span>`;
  }

  renderSkillCard(skill, actor, isPlayerTurn) {
    const elemColor = ELEMENT_META[skill.element]?.color || "#3b9eff";
    const tier = skill.tier || (skill.type === "MEDIUM" ? 2 : skill.type === "BASIC" ? 1 : 3);
    const rank = getSkillRankFor(actor, skill);
    const effPower = getEffectiveSkillPower(actor, skill).toFixed(2);
    const cdRem = getSkillCooldownRemaining(actor, skill);
    const needsEnergy = (actor.energy || 0) < (skill.energyCost || 0);
    const canCast = Boolean(isPlayerTurn && canUseSkill(actor, skill));
    const effTag = skill.effect ? `${STATUS_CODES[skill.effect.type] || skill.effect.type} ${Math.round(getEffectiveStatusChance(actor, skill) * 100)}%` : "";
    const statusBadge = cdRem > 0
      ? `<div class="skill-lock-badge cd">⏳ CD ${cdRem}t</div>`
      : needsEnergy
        ? `<div class="skill-lock-badge lock">🔒 ${skill.energyCost}E</div>`
        : tier > 1 && canCast ? `<div class="ready-badge">✦ READY</div>` : "";
    const pips = Array.from({ length: actor.maxEnergy }, (_, i) => `<span class="pip ${i < actor.energy ? "filled" : ""}"></span>`).join("");

    return `
      <button class="skill-card ${skill.type.toLowerCase()} ${canCast ? "ready" : "disabled"}" data-skill-id="${skill.id}" ${!canCast ? "disabled" : ""}>
        <div class="skill-card-hdr">
          <span class="elem-dot" style="background:${elemColor}"></span>
          <span class="skill-type">T${tier}·R${rank} ${effPower}x</span>
          ${effTag ? `<span class="skill-eff-tag">${effTag}</span>` : ""}
        </div>
        <div class="skill-name">${skill.name}</div>
        ${statusBadge}
        <div class="energy-pips">${pips}</div>
      </button>`;
  }

  bindEvents(actor, isPlayerTurn) {
    this.root.querySelector('[data-action="quit"]')?.addEventListener("click", () => this.handlers.onQuit?.());
    this.root.querySelector('[data-action="close-inspect"]')?.addEventListener("click", () => this.handlers.onCloseInspect?.());
    this.root.querySelector('[data-action="auto"]')?.addEventListener("click", () => {
      this.autoMode = !this.autoMode; this.handlers.onToggleAuto?.(this.autoMode);
    });
    this.root.querySelector('[data-action="speed"]')?.addEventListener("click", () => {
      this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1; this.handlers.onToggleSpeed?.(this.speedMultiplier);
    });
    if (!isPlayerTurn || !actor) return;
    this.root.querySelectorAll(".skill-card:not([disabled])").forEach((btn) => {
      btn.addEventListener("click", () => {
        const skillId = btn.getAttribute("data-skill-id");
        if (canUseSkill(actor, SKILLS[skillId])) this.handlers.onUseSkill?.(skillId);
      });
    });
  }
}

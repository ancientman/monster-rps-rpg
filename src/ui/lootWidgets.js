// Tactile Idle Expedition Chest Widget & Animated Post-Battle / Idle Loot Chest Popup.
import { RUNE_CLASSES, RUNE_RARITIES } from "../data/runes.js";
import { getPlayerXpForNextLevel, getXpForNextLevel } from "../engine/progression.js";
import { getIdlePreview, setActiveIdleNode, claimIdleRewards } from "../engine/idleFarm.js";

const CHEST_IMG = "./assets/runes/idle_expedition_chest.png";
const PIECE_IMG = "./assets/runes/soul_shard_piece.png";

function fmtElapsed(mins = 0) {
  const whole = Math.floor(mins);
  const h = Math.floor(whole / 60);
  const m = whole % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function renderIdleChestWidget(saveData, now = Date.now()) {
  const prev = getIdlePreview(saveData, now);
  if (!prev.ok || !prev.node) {
    return `
      <section class="rpg-plaque idle-chest-card is-locked">
        <div class="idle-chest-top">
          <div class="idle-chest-art"><img src="${CHEST_IMG}" alt="Idle Expedition Chest" /></div>
          <div class="idle-chest-info">
            <div class="q-top"><span class="q-code">⏳ IDLE EXPEDITION CHEST</span><span class="q-lvl">8h Cap</span></div>
            <div class="q-title" style="font-size:13.5px">Clear Chapter 1-1 to Begin Expeditions</div>
            <div class="q-meta">Earn offline XP, Monster Pieces, Rune Dust &amp; Runes while away.</div>
          </div>
        </div>
      </section>`;
  }

  const p = prev.pending;
  const r = prev.ratesPerMinute;
  const readyCls = prev.canClaim ? "is-ready" : "";
  return `
    <section class="rpg-plaque idle-chest-card ${readyCls}">
      <div class="idle-chest-top">
        <button class="idle-chest-art ${readyCls}" data-claim-idle="1" ${prev.canClaim ? "" : "disabled"} title="Tap to Claim Idle Expedition Chest">
          <img src="${CHEST_IMG}" alt="Idle Expedition Chest" />
          ${prev.canClaim ? `<span class="chest-ready-pip">CLAIM</span>` : ""}
        </button>
        <div class="idle-chest-info">
          <div class="q-top">
            <span class="q-code">⏳ IDLE EXPEDITION · ${prev.node.code}</span>
            <span class="q-lvl">${fmtElapsed(prev.elapsedMinutes)} / 8h${prev.capped ? " MAX" : ""}</span>
          </div>
          <div class="q-title" style="font-size:13.5px">${prev.node.title}</div>
          <div class="q-meta">Power ${r.squadPower} · ×${r.totalMult} (${r.xpPerMin} XP/m)</div>
          <div class="sbar-track" style="margin-top:5px">
            <div class="sbar-fill" style="width:${Math.max(4, prev.progressPct)}%;background:${prev.capped ? "#ffd54f" : "#4fc3f7"}"></div>
          </div>
        </div>
      </div>

      <div class="idle-loot-badges">
        <span class="idle-badge">⭐ +${p.squadXp} XP</span>
        <span class="idle-badge">✦ +${p.shards}</span>
        <span class="idle-badge">✧ +${p.runeDust}</span>
        <span class="idle-badge"><img class="inline-piece-ico sm" src="${PIECE_IMG}" alt="" /> +${p.pieceCount} Pcs</span>
        <span class="idle-badge rar-rare">💎 +${p.expectedRunes} Runes</span>
      </div>

      <div class="idle-footer">
        <div class="idle-node-pills">
          ${prev.clearedNodes.slice(-4).map((n) => `
            <button class="filter-pill ${n.id === prev.node.id ? "active" : ""}" data-idle-node="${n.id}">${n.code}</button>
          `).join("")}
        </div>
        <button class="btn-claim-chest" data-claim-idle="1" ${prev.canClaim ? "" : "disabled"}>
          ${prev.canClaim ? "OPEN CHEST" : `WAIT ${Math.max(1, 60 - prev.elapsedSeconds)}s`}
        </button>
      </div>
    </section>`;
}

export function renderLootChestModal(outcome, summary, saveData, { isIdle = false } = {}) {
  const won = outcome === "VICTORY" || isIdle;
  const batchTag = summary?.batchRuns ? ` (x${summary.batchWins ?? summary.batchRuns}/${summary.batchRuns})` : "";
  const title = isIdle
    ? `EXPEDITION CHEST CLAIMED!`
    : won ? `QUEST VICTORY!${batchTag}` : "SQUAD DEFEATED";

  const drops = Array.isArray(summary?.drops) && summary.drops.length
    ? summary.drops
    : [
      ...(summary?.shardsEarned ? [{ type: "SHARDS", label: "Shards", amount: summary.shardsEarned, icon: "✦", rarity: "RARE" }] : []),
      ...(summary?.dustEarned ? [{ type: "RUNE_DUST", label: "Rune Dust", amount: summary.dustEarned, icon: "✧", rarity: "COMMON" }] : []),
      ...(summary?.runeDrops || (summary?.runeDrop ? [summary.runeDrop] : [])).map((r) => ({ type: "RUNE", label: r.name, rarity: r.rarity, classId: r.classId, color: r.color, icon: r.icon, rune: r })),
      ...(summary?.pieceDrops || []).map((pd) => ({ type: "PIECE", speciesId: pd.speciesId, label: `${pd.name} Pieces`, amount: pd.amount, total: pd.total, needed: pd.needed, canRedeem: pd.canRedeem, sprite: pd.sprite, rarity: "RARE" })),
    ];

  const prof = saveData?.profile || { level: 1, xp: 0 };
  const profPct = Math.min(100, Math.round((prof.xp / Math.max(1, getPlayerXpForNextLevel(prof.level))) * 100));

  return `
    <div class="modal-backdrop">
      <div class="result-modal loot-chest-modal ${won ? "is-win" : "is-lose"}">
        ${won ? `
          <div class="loot-chest-hero">
            <img class="loot-chest-img" src="${CHEST_IMG}" alt="Loot Chest" />
            <h2 class="win">${title}</h2>
            ${isIdle && summary?.node ? `<div class="q-meta">${summary.node.code} · ${summary.node.title} (${fmtElapsed(summary.elapsedMinutes)}${summary.capped ? " MAX" : ""})</div>` : ""}
            ${summary?.storyOutro ? `<p class="loot-quote">“${summary.storyOutro}”</p>` : ""}
          </div>` : `<h2 class="lose">${title}</h2><p>Adjust your frontline/backline elements and try again.</p>`}

        ${won && summary ? `
          <div class="loot-xp-box">
            <div class="q-top"><span class="q-code">⚜ WARDEN LV.${prof.level}</span><span class="q-meta">+${summary.playerXpEarned || summary.playerXp || 0} Warden XP</span></div>
            <div class="sbar-track" style="margin-top:4px"><div class="sbar-fill xp-bar-anim" style="width:${profPct}%;background:linear-gradient(90deg,#ffd54f,#ffb300)"></div></div>
            <div class="xp-line" style="margin-top:5px">Squad +${summary.survivorXp || summary.perUnitXp || summary.xpPerMonster || 0} XP · Bench +${summary.benchShare || summary.benchXp || 0} XP</div>
          </div>

          <div class="loot-drops-grid">
            ${drops.filter((d) => d.type !== "XP").map((d, idx) => {
              const rar = (d.rarity || "COMMON").toLowerCase();
              if (d.type === "RUNE") {
                const spr = d.rune?.sprite || RUNE_CLASSES[d.classId]?.sprite || "";
                const col = RUNE_RARITIES[d.rarity]?.color || d.color || "#ffd54f";
                return `
                  <div class="loot-chip rar-${rar}" style="border-color:${col};animation-delay:${idx * 60}ms">
                    ${spr ? `<img class="loot-chip-img" src="${spr}" alt="${d.label}" />` : `<span class="loot-chip-ico">${d.icon || "💎"}</span>`}
                    <strong style="color:${col}">${d.label}</strong>
                    <small>${d.rarity}</small>
                  </div>`;
              }
              if (d.type === "PIECE") {
                return `
                  <div class="loot-chip rar-${d.canRedeem ? "mythic" : rar}" style="animation-delay:${idx * 60}ms">
                    <div class="loot-piece-icon-wrap">
                      ${d.sprite ? `<img class="loot-chip-img" src="${d.sprite}" alt="${d.label}" />` : ""}
                      <img class="loot-piece-badge" src="${PIECE_IMG}" alt="" />
                    </div>
                    <strong>+${d.amount} ${d.label.replace(" Pieces", "")}</strong>
                    <small>${d.canRedeem ? "✦ READY TO AWAKEN!" : `${d.total}/${d.needed || "MAX"} Pcs`}</small>
                  </div>`;
              }
              return `
                <div class="loot-chip rar-${rar}" style="animation-delay:${idx * 60}ms">
                  <span class="loot-chip-ico">${d.icon || "✦"}</span>
                  <strong>+${d.amount}</strong>
                  <small>${d.label}</small>
                </div>`;
            }).join("")}
          </div>

          ${summary.levelUps?.length ? `
            <div class="levelup-box">
              ${summary.levelUps.map((lu) => {
                const m = saveData?.roster?.find((u) => u.uid === lu.uid);
                const mPct = m ? Math.min(100, Math.round((m.xp / Math.max(1, getXpForNextLevel(m.level))) * 100)) : 100;
                return `
                  <div class="lu-row">▲ <strong>${lu.name}</strong>${lu.isBench ? " (Bench)" : ""} Lv.${lu.oldLevel} → <strong>Lv.${lu.newLevel}</strong></div>
                  <div class="sbar-track" style="margin:2px 0 5px"><div class="sbar-fill xp-bar-anim" style="width:${mPct}%;background:#69f0ae"></div></div>`;
              }).join("")}
            </div>` : ""}

          ${summary.newUnlocks?.length ? `
            <div class="levelup-box">
              ${summary.newUnlocks.map((u) => `<div class="lu-row" style="color:#ffe082">✦ UNLOCKED: <strong>${u.label || u.name}</strong></div>`).join("")}
            </div>` : ""}
        ` : ""}

        <button class="btn-primary" id="btn-result-ok">COLLECT &amp; CONTINUE</button>
      </div>
    </div>`;
}

export const renderIdleExpeditionWidget = renderIdleChestWidget;
export const renderBattleLootModal = (summary, saveData) => renderLootChestModal("VICTORY", summary, saveData);
export function bindIdleExpeditionEvents(root, saveData, onUpdated) {
  root.querySelectorAll("[data-idle-node]").forEach((b) => b.addEventListener("click", () => {
    if (setActiveIdleNode(saveData, b.getAttribute("data-idle-node")).ok) onUpdated?.(null);
  }));
  root.querySelectorAll("[data-claim-idle]").forEach((b) => b.addEventListener("click", () => {
    const res = claimIdleRewards(saveData);
    if (res.ok) onUpdated?.(res);
  }));
}

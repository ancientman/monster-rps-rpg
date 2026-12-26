# Antigravity Repo Rules — Monster RPS RPG (4v4 Squad Edition)

## 1\. Architecture & Token-Efficiency Constraints

- **Stack:** Vanilla ES6 Modules (`type="module"`), HTML5 Canvas, CSS3, offline-first PWA (`manifest.json` \+ `sw.js` with relative `./` paths). Zero external npm packages or bundlers.  
- **Strict Separation of Concerns:**  
  - `src/data/`: Pure static definitions (`elements.js`, `monsters.js`, `skills.js`, `quests.js`). Zero logic or DOM references.  
  - `src/engine/`: Deterministic game math, turn queue, battle state machine, and progression/save logic. **Never** import DOM, `document`, `window`, or Canvas APIs inside `src/engine/`.  
  - `src/render/`: 60fps HTML5 Canvas rendering and particle/floating-text VFX.  
  - `src/ui/`: DOM HUD overlays, skill cards, 4-monster team deployment, and quest map screens.  
- **File Size Limit:** Keep individual JS modules under 250–300 lines.  
- **Diff Discipline:** When modifying existing files, output targeted edits or only the changed module—never rewrite untouched files in full.  
- **Art Assets:** Load external `.webp`/`.png` sprites from `./assets/` with clean geometric/badge fallbacks if an asset is missing. Do not write verbose procedural SVG creature art in JS.

## 2\. 4v4 Squad Formation & Core Schemas

- **Team Size:** Up to **4 Monsters per squad** (`MAX_TEAM_SIZE = 4`), arranged into 2 lines:  
  - **Slots 0 & 1 (Frontline):** Vanguard / Bruiser / Skirmisher roles.  
  - **Slots 2 & 3 (Backline):** Striker / Assassin / Support roles. Receives **Frontline Guard** (`-10%` incoming damage) while at least one allied frontline unit (slot 0 or 1\) is alive.  
- **Elements (`src/data/elements.js`):** `PYRO` \> `VERDANT` \> `TIDE` \> `PYRO` (`1.5x` advantage, `0.75x` disadvantage, `1.0x` neutral).  
- **4-Monster Squad Elemental Resonance (`getTeamSynergy`):**  
  - **Tri-Element Harmony** (at least 1 Pyro, 1 Verdant, and 1 Tide monster in the 4-monster squad): `+10% ATK` and `+5% SPD`.  
  - **Elemental Pair** (2 or more monsters sharing the same element): `+8% Max HP` and `+5% DEF`.  
- **Monster Instance Shape:**

```js
{
  uid: "m_1",
  speciesId: "coralisk",
  name: "Coralisk",
  element: "TIDE",
  role: "Striker",
  preferredLine: "BACK",
  slot: 2,
  level: 1,
  xp: 0,
  stats: { maxHp, hp, atk, def, spd, critRate, critDmg },
  energy: 1,
  maxEnergy: 4,
  actionGauge: 0,
  basicSkillId: "riptide_swipe",
  specialSkillId: "tsunami_surge",
  statuses: [] // { type: "BURN"|"POISON"|"REGEN"|"SPD_DOWN"|"DEF_DOWN"|"ATK_UP", value, turns }
}
```

- **Combat Math (`src/engine/combatMath.js`):**  
  - `raw = skill.power * (effAtk / (effAtk + effDef)) * rpsMult * guardMult * critMult * rand(0.95, 1.05)`  
  - Critical hit triggers when `Math.random() < attacker.stats.critRate`, multiplying damage by `attacker.stats.critDmg`.  
  - Speed Action Gauge threshold: `1000` across up to 8 active combatants (`4v4`).
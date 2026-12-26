# **Monster RPS RPG — Attributes, Rules, Constraints & Math (4v4 Squad Edition)**

Technical specification and combat system design document for the 4v4 turn-based tactical battle engine.

# **1\. Core Monster Attributes**

Each combatant instance is evaluated using seven core attributes combined with elemental alignment, role archetype, and battlefield positioning:

* **Max HP (maxHp):** Total vitality pool before incapacitation. Scales per level: `maxHp(L) = base.maxHp + growth.maxHp × (L - 1)`.  
* **Attack (atk):** Primary damage potency and restoration scaling factor. Scales per level: `atk(L) = base.atk + growth.atk × (L - 1)`.  
* **Defense (def):** Damage reduction coefficient applied via asymptotic diminishing mitigation. Scales per level: `def(L) = base.def + growth.def × (L - 1)`.  
* **Speed (spd):** Tick accumulation velocity across the continuous 0–1000 Action Gauge. Scales per level: `spd(L) = base.spd + growth.spd × (L - 1)`.  
* **Crit Rate (critRate):** Base probability (0.10 to 0.23) of landing an amplified strike. Fixed baseline per species.  
* **Crit Damage (critDmg):** Multiplier ceiling (1.50x to 1.90x) applied to damage on critical resolution. Fixed baseline per species.  
* **Energy (energy):** Discrete skill resource pool. Enters encounter at 1 pip; saturates at 4 pips maximum.

## **Full Roster Attributes (20 Monsters — Level 1 Baseline)**

| Monster | Element | Role | Line | HP | ATK | DEF | SPD | Crit Rate / Dmg | Growth / Level |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Pyroclaw | Pyro | Assassin | Back | 980 | 165 | 85 | 124 | 22% (1.85x) | \+92 HP, \+17 ATK, \+8 DEF, \+1.2 SPD |
| Coralisk | Tide | Striker | Back | 1120 | 152 | 105 | 115 | 18% (1.75x) | \+108 HP, \+15 ATK, \+10 DEF, \+1.0 SPD |
| Floramoth | Verdant | Support | Back | 1060 | 138 | 112 | 118 | 12% (1.60x) | \+102 HP, \+14 ATK, \+11 DEF, \+1.1 SPD |
| Ignisaur | Pyro | Bruiser | Front | 1340 | 145 | 128 | 98 | 14% (1.65x) | \+132 HP, \+14 ATK, \+13 DEF, \+0.8 SPD |
| Thornbeast | Verdant | Skirmisher | Front | 1180 | 148 | 110 | 112 | 16% (1.70x) | \+115 HP, \+15 ATK, \+11 DEF, \+1.0 SPD |
| Tidalfang | Tide | Vanguard | Front | 1380 | 136 | 135 | 96 | 12% (1.60x) | \+136 HP, \+13 ATK, \+14 DEF, \+0.8 SPD |
| Pyrehawk | Pyro | Striker | Back | 1020 | 158 | 92 | 128 | 20% (1.80x) | \+96 HP, \+16 ATK, \+9 DEF, \+1.3 SPD |
| Abysshell | Tide | Vanguard | Front | 1460 | 124 | 148 | 90 | 10% (1.55x) | \+145 HP, \+12 ATK, \+15 DEF, \+0.7 SPD |
| Emberknight | Pyro | Bruiser | Front | 1280 | 162 | 118 | 106 | 19% (1.80x) | \+124 HP, \+16 ATK, \+12 DEF, \+0.9 SPD |
| Sylvana | Verdant | Support | Back | 1040 | 146 | 104 | 122 | 14% (1.65x) | \+98 HP, \+15 ATK, \+10 DEF, \+1.2 SPD |
| Tidecaller | Tide | Striker | Back | 1080 | 160 | 98 | 119 | 21% (1.82x) | \+102 HP, \+16 ATK, \+9 DEF, \+1.1 SPD |
| Bramblegor | Verdant | Vanguard | Front | 1490 | 128 | 144 | 88 | 11% (1.55x) | \+148 HP, \+12 ATK, \+15 DEF, \+0.7 SPD |
| Tidewing | Tide | Assassin | Back | 990 | 163 | 88 | 130 | 21% (1.82x) | \+94 HP, \+17 ATK, \+8 DEF, \+1.3 SPD |
| Ferncrest | Verdant | Striker | Back | 1050 | 155 | 96 | 125 | 19% (1.78x) | \+100 HP, \+16 ATK, \+9 DEF, \+1.2 SPD |
| Mossolith | Verdant | Vanguard | Front | 1540 | 122 | 152 | 84 | 10% (1.50x) | \+152 HP, \+11 ATK, \+16 DEF, \+0.6 SPD |
| Magmaolith | Pyro | Bruiser | Front | 1480 | 146 | 140 | 86 | 13% (1.65x) | \+146 HP, \+14 ATK, \+14 DEF, \+0.6 SPD |
| Garuda | Pyro | Striker | Back | 1040 | 168 | 94 | 132 | 23% (1.90x) | \+96 HP, \+18 ATK, \+9 DEF, \+1.4 SPD |
| Kaliya | Tide | Assassin | Back | 1020 | 165 | 90 | 128 | 22% (1.85x) | \+95 HP, \+17 ATK, \+9 DEF, \+1.3 SPD |
| Yali | Pyro | Bruiser | Front | 1360 | 154 | 132 | 102 | 17% (1.70x) | \+130 HP, \+15 ATK, \+13 DEF, \+0.9 SPD |
| Makara | Tide | Vanguard | Front | 1480 | 132 | 146 | 92 | 12% (1.60x) | \+144 HP, \+13 ATK, \+15 DEF, \+0.8 SPD |

# **2\. 4v4 Game Rules & Formation Mechanics**

## **Formation & Slot Geometry**

Squads deploy up to four units (`MAX_TEAM_SIZE = 4`) partitioned across two functional lines:

* **Slots 0 & 1 (Frontline):** Restricted to Vanguard, Bruiser, and Skirmisher designations. Absorbs primary targeting pressure.  
* **Slots 2 & 3 (Backline):** Restricted to Assassin, Striker, and Support designations.  
* **Frontline Guard Rule:** Any active backline unit in Slot 2 or 3 receives a passive mitigation factor of `guardMult = 0.90` (-10% damage) provided at least one frontline ally in Slot 0 or 1 maintains current HP \> 0\.

## **Elemental RPS Triangle**

Affinity advantages modify base damage outputs via non-reciprocal scalar checks:

* **Pyro** deals **1.50x** to Verdant (+50% RPS Advantage)  
* **Verdant** deals **1.50x** to Tide (+50% RPS Advantage)  
* **Tide** deals **1.50x** to Pyro (+50% RPS Advantage)  
* **Disadvantage:** Dealing damage against an advantageous element applies a **0.75x** multiplier (-25%).  
* **Neutral / Mirror:** Matching or non-counter interactions execute at **1.00x** baseline.

## **Skill Economics & Energy Loop**

* Initial battle entry sets current energy to 1 pip (maximum cap \= 4 pips).  
* **Basic Skills:** 0 Energy cost, 0.95x–1.05x ATK potency, yields \+1 Energy upon execution.  
* **Special Skills:** Requires 3 Energy, resets energy upon cast, and unlocks advanced combat resolutions:  
  * Single-target nuke (2.10x–2.30x ATK)  
  * Full squad AoE (1.35x–1.50x ATK applied to all four targets)  
  * Squad healing & support (0.80x–1.15x ATK applied across all four allies)  
* **Status Effects:**  
  * **BURN / POISON:** Fixed percentage of target Max HP inflicted at the beginning of the afflicted unit's active turn.  
  * **REGEN:** Restores fixed percentage of Max HP at the start of the recipient's active turn.  
  * **SPD\_DOWN / DEF\_DOWN:** Decreases target effective stat by 12%–25% for 1–2 action turns.  
  * **ATK\_UP:** Increases allied effective ATK by 20% for 2 complete action turns (e.g., Sylvana's Elderwood Bloom).  
* **Skill Rank Progression:** Each monster's Basic and Special skills independently start at Rank 1 and can be upgraded using Elemental Shards (`Cost(R) = 25 × R`). Each rank increases skill potency by \+10% and status proc chance by \+2% (capped at 100%).

## **Multi-Wave Quests**

* Encounters sequence 2 to 3 consecutive waves, fielding up to four distinct opponents per wave.  
* Surviving player combatants persist their current HP and accumulated Energy into adjacent waves without interim resets.  
* Victorious quest resolution divides total encounter XP evenly among all four roster slots and drops element-aligned evolution shards.

| Chapter | Title | Arena Background | Rec. Lv | Waves | Featured Enemies | Rewards |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| XP-1 | Lotus Training Grounds (XP Farm, 1.35x XP) | sanctum\_of\_guardians.jpg | Lv. 2 | 2 | Thornbeast, Tidalfang, Floramoth, Ignisaur, Abysshell, Pyrehawk | 240 XP (324 XP w/ 1.35x), 15 Shards |
| 1-1 | Sunlit Canopy | emerald\_grotto.png | Lv. 1 | 2 | Thornbeast, Tidalfang, Floramoth, Ignisaur, Abysshell, Pyrehawk | 140 XP, 20 Shards |
| 2-1 | Sunken Caldera | sunken\_caldera.jpg | Lv. 3 | 2 | Ignisaur, Abysshell, Pyrehawk, Tidalfang, Coralisk, Pyroclaw | 280 XP, 40 Shards |
| 3-1 | Citadel of Champions | citadel\_of\_champions.jpg | Lv. 4 | 2 | Emberknight, Thornbeast, Sylvana, Bramblegor, Tidecaller | 400 XP, 55 Shards |
| 4-3 | Emerald Grotto | emerald\_grotto.png | Lv. 5 | 3 | Thornbeast, Abysshell, Coralisk, Floramoth, Ignisaur, Pyrehawk, Pyroclaw | 520 XP, 75 Shards |
| 5-1 | Shattered Crags & Skies | shattered\_crags.jpg | Lv. 7 | 3 | Mossolith, Magmaolith, Ferncrest, Bramblegor, Tidewing, Pyrehawk | 680 XP, 95 Shards |
| 6-1 | Sanctum of Mythic Guardians | sanctum\_of\_guardians.jpg | Lv. 9 | 3 | Yali, Makara, Kaliya, Sylvana, Emberknight, Garuda, Tidecaller | 900 XP, 130 Shards |

## **Default 4-Monster Squad Presets**

* **Team Alpha (Balanced):** Ignisaur, Tidalfang, Coralisk, Floramoth  
* **Team Champions (Humanoid):** Emberknight, Bramblegor, Tidecaller, Sylvana  
* **Team Sky & Stone:** Mossolith, Magmaolith, Tidewing, Ferncrest  
* **Team Mythic (Indian Mythology):** Yali, Makara, Garuda, Kaliya

# **3\. Technical & Antigravity Constraints**

* **Zero External Tooling / Bundlers:** Pure native ES6 modules (`type="module"`), standard HTML5 Canvas 2D contexts, and CSS3 layouts packaged as a progressive web app (`manifest.json` and `sw.js` configured with relative `./` base routes).  
* **Headless Logic Decoupling:** The directory `src/engine/` must remain completely isolated from DOM structures, Canvas contexts, `window`, and `document` handles to facilitate strict deterministic unit execution.  
* **Bounded File Complexity:** Individual JavaScript modules are capped under 250–300 lines of code to prevent context degradation and maintain high token efficiency within Google Antigravity environments.  
* **Surgical Diff Modification:** Code modifications must be produced via contextual targeted line patches without complete file regenerations.  
* **Visual Fallback Systems:** Transparent `.png` monster sprites (20 species), 8 arena/hub backgrounds, and 5 fight VFX sprites are pre-cached in `sw.js` (cache version `monster-rps-rpg-v5`, 58 total assets) for offline mobile PWA play; in the absence of primary image assets within `./assets/`, the view layer procedurally renders canvas-based elemental shields, crest badges, and flat token silhouettes.

# **4\. Combat Mathematical Formulas**

## **4.1 4-Monster Squad Elemental Resonance**

Evaluated dynamically at combat initialization based on the composition of the four active party members:

* **Tri-Element Harmony:** Triggered when the squad contains at least 1 Pyro, 1 Verdant, and 1 Tide combatant.  
  * `M_atk = 1.10` (+10% Attack)  
  * `M_spd = 1.05` (+5% Speed)  
* **Elemental Pair:** Triggered when at least 2 combatants share an identical element.  
  * `M_hp = 1.08` (+8% Max HP)  
  * `M_def = 1.05` (+5% Defense)  
* *Composition Note:* Hybrid squads (e.g., 2 Tide, 1 Pyro, 1 Verdant) simultaneously fulfill both conditions, stacking both resonance benefits additively.

## **4.2 Effective Stat Resolution**

For any core combat attribute `S` within `{atk, def, spd}`:

`S_eff = max(1, S_base × M_synergy × max(0.25, 1 + Sum(buff_modifiers) - Sum(debuff_modifiers)))`

## **4.3 Offensive Damage & Mitigation**

Damage execution models asymptotic reduction to prevent hard defense cutoffs:

* **Effective Ranked Skill Power:** `P_eff = P_base × (1 + 0.10 × (R - 1))`, where `R >= 1` is the caster's current rank for that skill slot (Basic or Special).  
* **Effective Status Proc Chance:** `p_proc = min(1.00, p_base + 0.02 × (R - 1))`  
* **Mitigation Ratio:** `Mitigation = ATK_eff / (ATK_eff + DEF_eff)`  
* **Frontline Guard Scalar:** `G_guard = 0.90` if target is in Slot 2 or 3 AND at least one allied Slot 0 or 1 entity has `HP > 0`; otherwise `1.00`.  
* **Variance Distribution:** `U = Uniform(0.95, 1.05)`  
* **Uncritical Raw Damage:** `D_raw = P_eff × ATK_eff × Mitigation × M_rps × G_guard × U`  
* **Critical Resolution:** Independent Bernoulli trial where `p = critRate`:  
  * `C_mult = critDmg` if `rand() < critRate`, otherwise `1.00`  
* **Final Executed Damage:** `D_final = max(1, round(D_raw × C_mult))`

## **4.4 Restoration Resolution**

Direct healing scaling from support casting power:

`H_final = max(1, round(ATK_eff × P_eff × Uniform(0.95, 1.05)))`

## **4.5 Speed-Gauge Turn Order Engine**

Battle time advances continuously across up to 8 living combatants. Each entity maintains an Action Gauge `a_i` within the bounded interval `[0, 1000]` incrementing proportional to `SPD_(i,eff)`:

1. **Calculate Delta Time to Next Turn:**  
   `delta_t = min over all living i of [ max(0, 1000 - a_i) / SPD_(i,eff) ]`  
2. **Global Gauge Advancement:**  
   `a_i = a_i + (SPD_(i,eff) × delta_t)`  
3. **Turn Consumption & Reset:**  
   The combatant satisfying `a_i >= 1000` with the highest accumulated gauge acts (ties broken by highest baseline unbuffed `SPD`). Upon turn consumption:  
   `a_actor = max(0, a_actor - 1000)`

## **4.6 Experience & Level Progression**

Mathematical formulations for level-up progression, quest reward distribution, survivor bonuses, bench trickle, repeat farming, and shard training:

* **Level-Up Threshold:** `XP_next(L) = round(100 × L^1.35)`  
* **Quest & Farming XP Distribution:** Given quest base XP `XP_quest`, quest farming multiplier `M_farm` (1.35 for `XP-1`, 1.00 otherwise), and deployed squad size `N_dep` (typically 4):  
  * **Base Share:** `XP_base = round((XP_quest × M_farm) / N_dep)`  
  * **Deployed Survivor Bonus:** `XP_dep = round(XP_base × 1.15)` if surviving at quest victory, else `XP_base`  
  * **Bench Resonance Trickle:** `XP_bench = round(0.25 × XP_base)` awarded to every non-deployed roster monster  
* **Repeat Farming Shard Scaling:** `Shards_earned = Shards_base` on first clear; `max(1, round(0.50 × Shards_base))` on repeat clears or batch x3 auto-farm runs.  
* **Shard-to-XP Training & Skill Upgrade Costs:**  
  * **Roster Training:** `20 Shards -> +180 XP` directly to a chosen monster  
  * **Skill Rank Upgrade:** `Cost_skill(R) = 25 × R` Shards to advance from Rank `R` to `R + 1`  
  * **Star Ascension Multiplier:** `M_star(S) = 1 + 0.12 × (S - 1)` for `S ∈ [1..5]`, applied to `maxHp`, `atk`, `def`, and `spd` inside `recalculateMonsterStats`.

---

# **5\. Rune System, Set Bonuses & 3-for-1 Sacrifice Forge**

Each roster monster has `MAX_RUNE_SLOTS = 3` Rune sockets persisted in `localStorage`. Equipped runes apply both percentage (`stats`) and flat (`flatStats`) stat modifiers plus deterministic combat procs in `src/engine/combatMath.js` and `src/engine/battleState.js`.

## **5.1 Rune Rarity Multipliers & Forge Costs (`src/data/runes.js`)**

| Rarity | Tier | Stat Multiplier (`M_rar`) | Base Drop Weight | 3→1 Forge Dust Cost | Next Tier |
| :---- | :---- | :---- | :---- | :---- | :---- |
| Common | 1 | `1.00x` | 56% | `20✧` Dust | Rare |
| Rare | 2 | `1.50x` | 28% | `45✧` Dust | Epic |
| Epic | 3 | `2.15x` | 12% | `90✧` Dust | Mythic |
| Mythic | 4 | `3.00x` | 4% | — (Max) | — |

* **Scaled Rune Stats:** `flat_scaled = round(flat_base × M_rar)`, `pct_scaled = round3(pct_base × M_rar)`.
* **Unit Stat Application (`applyRuneBonusesToUnit`):**  
  `S_baked = round((S_base + Σ S_flat) × (1 + Σ S_pct))` for `S ∈ {maxHp, atk, def, spd}` (marks `unit.runeStatsBaked = true` to prevent double-counting in `getEffectiveStat`).
* **Affinity Resonance Bonus:** Each equipped rune whose `synergyTag` matches the unit's `element` or `category` grants an additional `+3% ATK` and `+2% Status Proc Chance`.
* **Effective Combat Caps:** `critRate ≤ 0.85`, passive `dmgReduction ≤ 0.30`, `RUNE_WARD ≤ 0.30`, `p_proc = min(1.00, p_base + 0.02 × (R - 1) + Σ pct.statusChance)`.

## **5.2 Rune Classes & 2-/3-Piece Set Procs**

| Class ID | Name | Element / Tag | Base Stats (Common 1.00x) | 2-Piece Set Bonus | 3-Piece Set Bonus |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `PYRO_FURY` | Pyro Fury | Pyro / `PYRO` | `ATK +8%`, `+10 ATK`, `Bonus Dmg +3%` | 22% `RUNE_SURGE` (`+15%` dmg) | 35% `RUNE_SURGE` (`+22%` dmg) |
| `TIDE_AEGIS` | Tide Aegis | Tide / `GUARD` | `DEF +9%`, `+12 DEF`, `Mitigation +3%` | `+4%` Mitigation; 20% `RUNE_WARD` (`-15%` dmg) & 15% `RUNE_THORNS` (`12%` reflect) | `+8%` Mitigation; 32% `RUNE_WARD` (`-22%` dmg) & 25% `RUNE_THORNS` (`12%` reflect) |
| `VERDANT_WARD` | Verdant Ward | Verdant / `VERDANT` | `HP +9%`, `+65 HP`, `Heal +6%` | `+10%` Heal Power; 30% `RUNE_LEECH` (`9%` lifesteal) | `+18%` Heal Power; 45% `RUNE_LEECH` (`14%` lifesteal) |
| `CRIT_EDGE` | Crit Edge | Any / `FURY` | `Crit +5%`, `Crit Dmg +12%`, `+6 ATK` | 22% `RUNE_SURGE` (`+15%` dmg) | 35% `RUNE_SURGE` (`+22%` dmg) |
| `SWIFT_RUNE` | Swift Rune | Any / `SWIFT` | `SPD +6%`, `+5 SPD`, `Proc +4%` | `+6%` Status Proc; 22% `RUNE_TEMPO` (`+110` Gauge) | `+12%` Status Proc; 35% `RUNE_TEMPO` (`+160` Gauge) |

## **5.3 3-for-1 Sacrifice Forge Odds & Quest Drop Tables (`src/engine/runeForge.js`)**

* **Sacrifice Rule:** Requires `FORGE_SACRIFICE_COUNT = 3` unique runes of identical rarity (`COMMON`, `RARE`, or `EPIC`) plus `dustCostByRarity[rarity]` Rune Dust. Any equipped sacrificed runes are cleanly unequipped first.
* **Result Class Probability (`sameClassMatchBonus = 0.65`):**  
  * If `≥ 2` sacrificed runes share a dominant class `C`: `P(C) = 0.65 + 0.35 × (1 / 5) = 72%`, and `7%` for each of the other 4 classes.  
  * If all 3 sacrificed runes have distinct classes: uniform `20%` per class across all 5 classes.
* **Campaign / Farm Drop Tables (`RUNE_DROP_TABLES`):**

| Table | Drop Chance | Rune Dust Roll | Common | Rare | Epic | Mythic |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `XP_FARM` | 65% | `10–18✧` | 58% | 30% | 10% | 2% |
| `EARLY` (Ch. 1–2) | 72% | `8–15✧` | 65% | 27% | 7% | 1% |
| `MID` (Ch. 3–4) | 82% | `14–24✧` | 42% | 38% | 16% | 4% |
| `LATE` (Ch. 5–6) | 92% | `22–36✧` | 20% | 42% | 28% | 10% |

---

# **6\. Shard Summoning, Mythic Pity & Fodder / Star Ascension (`src/engine/summonForge.js`)**

## **6.1 Shard Summoning & Pity Threshold**

* **Costs:** `1× Summon = 30 Shards`, `5× Multi-Summon = 135 Shards` (10% discount).
* **Summon Pool Tiers & Rates:**

| Pull Tier | Stars | Base Rate (Pulls 1–6) | Soft Pity (Pulls 7–9) | Hard Pity (Pull 10) |
| :---- | :---- | :---- | :---- | :---- |
| Common Duplicate | `★1` | 68% | Scales down as Mythic climbs | 0% |
| Elite Duplicate | `★2` | 24% | Scales down as Mythic climbs | 0% |
| Mythic / Champion | `★3` | 8% | `+15%` per pull above 6 (`23% / 38% / 53%`) | **100% Guaranteed** |

* **Pity Counter (`summonState.pity`):** Increments by `+1` on each non-`★3` pull and resets to `0` immediately upon pulling any `★3` Mythic/Champion. All summoned monsters are stored in `saveData.spareMonsters` and persisted in `localStorage`.

## **6.2 Monster-to-Monster Fodder Training & Star Ascension Math**

* **Fodder Bulk XP:** Consuming a spare monster of star rating `S_spare` into a target roster monster grants:  
  `XP_fodder = round(220 × S_spare × M_affinity)`  
  where `M_affinity = 1.60` (exact species duplicate), `1.30` (same element), or `1.00` (different element), plus `+10✧` Rune Dust.
* **Fodder Skill & Star Bonuses:**  
  * **Exact Duplicate:** `+1★` Star Ascension (if `target.stars < 5`, triggering `recalculateMonsterStats`) **and** `+1` Rank to the target's lowest-rank skill.  
  * **Same Element:** `+1` Rank to the target's lowest-rank skill.
* **Direct Star Ascension (`ascendMonsterStar`):**  
  * **Shard Cost:** `Cost_star(S) = 40 × S` (`40✦` for `1★→2★`, `80✦` for `2★→3★`, `120✦` for `3★→4★`, `160✦` for `4★→5★`; cap `5★`).  
  * **Stat Scaling:** `M_star(S) = 1 + 0.12 × (S - 1)` (`1.00x / 1.12x / 1.24x / 1.36x / 1.48x`) across `maxHp`, `atk`, `def`, and `spd`, plus `+1` lowest skill rank.

---

# **7\. Campaign Story Arcs, Dungeon Raids & Mini-Quests**

## **7.1 Campaign Story Arcs (`src/data/quests.js`)**

| Code | Lore Tag | Chapter Title | Prologue (`storyIntro`) | Epilogue (`storyOutro`) |
| :---- | :---- | :---- | :---- | :---- |
| `1-1` | `CH.I · AWAKENING` | Sunlit Canopy | Elemental sprites test fledgling Wardens crossing the first sanctuary bridge. | The vanguard yields; volcanic steam rises ahead from the Sunken Caldera. |
| `2-1` | `CH.II · EMBER RIFT` | Sunken Caldera | Boiling tide-pools and obsidian vents forge fierce pyro-tidal packs. | The caldera yields, revealing the obsidian causeway to the Citadel. |
| `3-1` | `CH.III · IRON TRIAL` | Citadel of Champions | Disciplined tri-element battalions test Warden squad synergy. | Citadel bells salute your squad with the Champion Seal and Grotto passage. |
| `4-3` | `CH.IV · DEEP ROOTS` | Emerald Grotto | Bioluminescent caverns hide ambush predators across tide-ledges and fissures. | A primordial rune-stone surfaces, resonating toward the Shattered Crags. |
| `5-1` | `CH.V · TITAN ASCENT` | Shattered Crags & Skies | Living stone colossi and gale-borne hunters guard the storm-wreathed ascent. | Titans crumble into glowing runes, unveiling the High Sanctum gates. |
| `6-1` | `CH.VI · APEX SANCTUM` | Sanctum of Mythic Guardians | Yali, Makara, Garuda, and Kaliya awaken to judge your squad. | The Mythic Guardians bow in resonance, opening the deepest Raid Sanctums. |

## **7.2 Dungeon Raid Bosses, Mechanics & Class-Weighted Drop Tables (`src/data/dungeons.js`)**

All Raid Bosses share two headless enrage rules in `src/engine/battleState.js` & `src/engine/combatMath.js`:
* **50% HP Enrage:** At `HP ≤ 50% Max HP`, triggers `enraged = true` (`+20% ATK`, `+10% SPD`, `ATK_UP` 3 turns, and crimson canvas aura).
* **4-Turn Escalation Pulse:** Every 4th boss turn grants `+1` Energy and `ATK_UP` (`+20%`, 2 turns).

| Raid Code & Boss | Element / Rec. Lv | Boss Scaling & Mechanics | Rewards | Guaranteed / Bonus Drops | Rarity Weights (R / E / M) | Top Class Weights |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `RAID-1` Magma Core Leviathan (`magmaolith`) | Pyro · Lv. 5 | `1.75x HP`, `1.20x ATK`; **Molten Carapace** (even-turn Burn reflect), **Caldera Eruption** (50% HP enrage) | `620 XP`, `80✦`, `45✧` | `1×` guaranteed + `45%` bonus | `55% / 35% / 10%` | `PYRO_FURY` 45%, `CRIT_EDGE` 35%, `SWIFT_RUNE` 10% |
| `RAID-2` Verdant Elder Titan (`mossolith`) | Verdant · Lv. 7 | `1.90x HP`, `1.20x ATK`; **Ancient Rootbind** (3-turn control/regen), **Canopy Bulwark** (`-15%` dmg while escorts live) | `820 XP`, `110✦`, `65✧` | `1×` guaranteed + `55%` bonus | `40% / 45% / 15%` | `VERDANT_WARD` 45%, `TIDE_AEGIS` 30%, `SWIFT_RUNE` 15% |
| `RAID-3` Celestial Naga Warden (`kaliya`) | Tide · Lv. 9 | `2.00x HP`, `1.25x ATK`; **Tidal Maelstrom** (3-turn AoE), **Astral Coil** (`+200` Gauge on non-advantaged hits) | `1100 XP`, `150✦`, `95✧` | `2×` guaranteed + `40%` bonus | `25% / 50% / 25%` | `TIDE_AEGIS` 35%, `SWIFT_RUNE` 35%, `CRIT_EDGE` 20% |

## **7.3 Mini-Quests (`src/data/miniQuests.js`)**

| ID | Title | Metric & Target | Rewards |
| :---- | :---- | :---- | :---- |
| `mq_rps_wins` | Elemental Tactician | `rpsAdvantageHits ≥ 3` | `+25✦`, `+20✧`, Common `PYRO_FURY` Rune |
| `mq_farm_clear` | Lotus Discipline | `farmClears ≥ 1` | `+30✦`, `+25✧`, Rare `VERDANT_WARD` Rune |
| `mq_special_casts` | Arcane Overdrive | `specialCasts ≥ 5` | `+35✦`, `+30✧`, Rare `CRIT_EDGE` Rune |
| `mq_battle_victories` | Sanctuary Champion | `battleVictories ≥ 3` | `+50✦`, `+45✧`, Epic `SWIFT_RUNE` Rune |
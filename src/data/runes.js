/**
 * Pure static Rune class, rarity, and forge configuration definitions.
 * Zero DOM or runtime logic.
 */

export const MAX_RUNE_SLOTS = 3;
export const FORGE_SACRIFICE_COUNT = 3;
export const RUNE_RARITY_ORDER = Object.freeze(["COMMON", "RARE", "EPIC", "MYTHIC"]);

export const RUNE_FORGE_CONFIG = Object.freeze({
  sacrificeCount: 3,
  sameClassMatchBonus: 0.65,
  dustCostByRarity: Object.freeze({ COMMON: 20, RARE: 45, EPIC: 90, MYTHIC: 0 }),
  salvageDustByRarity: Object.freeze({ COMMON: 8, RARE: 18, EPIC: 40, MYTHIC: 90 }),
});

export const RUNE_DROP_TABLES = Object.freeze({
  DEFAULT: Object.freeze({ dropChance: 0.75, dustMin: 10, dustMax: 18, weights: Object.freeze({ COMMON: 0.58, RARE: 0.28, EPIC: 0.11, MYTHIC: 0.03 }) }),
  XP_FARM: Object.freeze({ dropChance: 0.65, dustMin: 10, dustMax: 18, weights: Object.freeze({ COMMON: 0.58, RARE: 0.3, EPIC: 0.1, MYTHIC: 0.02 }) }),
  EARLY: Object.freeze({ dropChance: 0.72, dustMin: 8, dustMax: 15, weights: Object.freeze({ COMMON: 0.65, RARE: 0.27, EPIC: 0.07, MYTHIC: 0.01 }) }),
  MID: Object.freeze({ dropChance: 0.82, dustMin: 14, dustMax: 24, weights: Object.freeze({ COMMON: 0.42, RARE: 0.38, EPIC: 0.16, MYTHIC: 0.04 }) }),
  LATE: Object.freeze({ dropChance: 0.92, dustMin: 22, dustMax: 36, weights: Object.freeze({ COMMON: 0.2, RARE: 0.42, EPIC: 0.28, MYTHIC: 0.1 }) }),
});

export const RUNE_RARITIES = Object.freeze({
  COMMON: Object.freeze({
    id: "COMMON",
    name: "Common",
    label: "Common",
    tier: 1,
    color: "#90a4ae",
    mult: 1.0,
    multiplier: 1.0,
    dropWeight: 0.56,
    forgeDustCost: 20,
    nextRarity: "RARE",
  }),
  RARE: Object.freeze({
    id: "RARE",
    name: "Rare",
    label: "Rare",
    tier: 2,
    color: "#4fc3f7",
    mult: 1.5,
    multiplier: 1.5,
    dropWeight: 0.28,
    forgeDustCost: 45,
    nextRarity: "EPIC",
  }),
  EPIC: Object.freeze({
    id: "EPIC",
    name: "Epic",
    label: "Epic",
    tier: 3,
    color: "#ce93d8",
    mult: 2.15,
    multiplier: 2.15,
    dropWeight: 0.12,
    forgeDustCost: 90,
    nextRarity: "MYTHIC",
  }),
  MYTHIC: Object.freeze({
    id: "MYTHIC",
    name: "Mythic",
    label: "Mythic",
    tier: 4,
    color: "#ffd54f",
    mult: 3.0,
    multiplier: 3.0,
    dropWeight: 0.04,
    forgeDustCost: 0,
    nextRarity: null,
  }),
});

export const RUNE_CLASSES = Object.freeze({
  PYRO_FURY: Object.freeze({
    id: "PYRO_FURY",
    name: "Pyro Fury",
    label: "Pyro Fury",
    icon: "🔥",
    sprite: "./assets/runes/pyro_fury.png",
    element: "PYRO",
    synergyTag: "PYRO",
    color: "#ff7043",
    description: "Ignites raw attack power; 2+ set triggers Rune Surge bonus damage.",
    baseStats: Object.freeze({ atkPct: 0.08, atkFlat: 10, bonusDmg: 0.03 }),
    setBonus2: "2-Set: 22% chance on hit for Rune Surge (+15% dmg)",
    setBonus3: "3-Set: 35% chance on hit for Rune Surge (+22% dmg)",
  }),
  TIDE_AEGIS: Object.freeze({
    id: "TIDE_AEGIS",
    name: "Tide Aegis",
    label: "Tide Aegis",
    icon: "🛡",
    sprite: "./assets/runes/tide_aegis.png",
    element: "TIDE",
    synergyTag: "GUARD",
    color: "#4fc3f7",
    description: "Hardens defense & mitigation; 2+ set triggers Rune Ward & Thorns.",
    baseStats: Object.freeze({ defPct: 0.09, defFlat: 12, dmgReduction: 0.03 }),
    setBonus2: "2-Set: +4% Mitigation, Rune Ward (-15% dmg) & Thorns",
    setBonus3: "3-Set: +8% Mitigation, Rune Ward (-22% dmg) & Thorns",
  }),
  VERDANT_WARD: Object.freeze({
    id: "VERDANT_WARD",
    name: "Verdant Ward",
    label: "Verdant Ward",
    icon: "🌿",
    sprite: "./assets/runes/verdant_ward.png",
    element: "VERDANT",
    synergyTag: "VERDANT",
    color: "#66bb6a",
    description: "Bolsters Max HP & healing; 2+ set triggers Rune Leech sustain.",
    baseStats: Object.freeze({ hpPct: 0.09, hpFlat: 65, healPct: 0.06 }),
    setBonus2: "2-Set: +10% Heal Power & 30% Rune Leech (9% lifesteal)",
    setBonus3: "3-Set: +18% Heal Power & 45% Rune Leech (14% lifesteal)",
  }),
  CRIT_EDGE: Object.freeze({
    id: "CRIT_EDGE",
    name: "Crit Edge",
    label: "Crit Edge",
    icon: "⚡",
    sprite: "./assets/runes/crit_edge.png",
    element: null,
    synergyTag: "FURY",
    color: "#ffd54f",
    description: "Sharpens critical strike chance and critical multiplier.",
    baseStats: Object.freeze({ critRate: 0.05, critDmg: 0.12, atkFlat: 6 }),
    setBonus2: "2-Set: 22% chance on hit for Rune Surge (+15% dmg)",
    setBonus3: "3-Set: 35% chance on hit for Rune Surge (+22% dmg)",
  }),
  SWIFT_RUNE: Object.freeze({
    id: "SWIFT_RUNE",
    name: "Swift Rune",
    label: "Swift Rune",
    icon: "💨",
    sprite: "./assets/runes/swift_rune.png",
    element: null,
    synergyTag: "SWIFT",
    color: "#80deea",
    description: "Accelerates turn order & status accuracy; 2+ set triggers Tempo Surge.",
    baseStats: Object.freeze({ spdPct: 0.06, spdFlat: 5, statusChance: 0.04 }),
    setBonus2: "2-Set: +6% Status Chance & 22% Tempo Surge (+110 Gauge)",
    setBonus3: "3-Set: +12% Status Chance & 35% Tempo Surge (+160 Gauge)",
  }),
});

export const RUNE_CLASS_IDS = Object.freeze(Object.keys(RUNE_CLASSES));

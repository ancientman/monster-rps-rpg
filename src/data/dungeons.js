/**
 * Dungeon Raid Boss encounters with rich chronicles, mechanics, and rune/piece drop tables.
 */

export const DUNGEON_RAIDS = Object.freeze([
  {
    id: "raid_magma_leviathan",
    code: "RAID-1",
    title: "Agnirok · Magma Core",
    loreTag: "CALDERA SOVEREIGN",
    storyIntro:
      "Chained beneath the Sunken Caldera since the First Eruption, Agnirok feeds on tectonic fault-lines. Its molten carapace punishes reckless multi-hit volleys with lingering burn.",
    storyOutro:
      "The obsidian wyvern's core cools into an Ember Relic, tempering your squad's offensive resonance.",
    element: "PYRO",
    bossSpeciesId: "agnirok",
    background: "./assets/backgrounds/sunken_caldera.jpg",
    recommendedLevel: 5,
    rewards: { xp: 620, shards: 85, runeDust: 45 },
    pieceDrops: { pool: ["agnirok", "yali", "emberknight", "pyroclaw"], bossSpeciesId: "agnirok", bossChance: 0.75, min: 3, max: 5 },
    runeDropTable: {
      guaranteedDrops: 1, bonusDropChance: 0.45,
      rarityWeights: { COMMON: 0.0, RARE: 0.45, EPIC: 0.4, MYTHIC: 0.15 },
      classWeights: { PYRO_FURY: 0.55, CRIT_EDGE: 0.25, SWIFT_RUNE: 0.1, TIDE_AEGIS: 0.05, VERDANT_WARD: 0.05 },
    },
    bossMechanics: [
      { id: "molten_carapace", name: "Molten Carapace", description: "Every 2nd hit inflicts 6% Max HP Burn on the attacker." },
      { id: "enrage_50", name: "Core Overdrive", description: "Below 50% HP, gains +20% ATK & +10% SPD." },
    ],
    waves: [
      [
        { speciesId: "ignisaur", level: 5, slot: 0 },
        { speciesId: "pyroclaw", level: 5, slot: 1 },
        { speciesId: "pyrehawk", level: 6, slot: 2 },
      ],
      [
        { speciesId: "agnirok", level: 7, slot: 0, isBoss: true, hpScale: 1.75, atkScale: 1.2 },
        { speciesId: "magmaolith", level: 6, slot: 1 },
        { speciesId: "emberknight", level: 6, slot: 2 },
        { speciesId: "sylvana", level: 6, slot: 3 },
      ],
    ],
  },
  {
    id: "raid_verdant_titan",
    code: "RAID-2",
    title: "Vanaheimr Stag · Elder Grove",
    loreTag: "WORLDTREE WARDEN",
    storyIntro:
      "Crown-bearer of the deep root-vaults, the Vanaheimr Stag channels centuries of sap and starlight. Flanking wardens weave canopy shields to absorb stray bursts.",
    storyOutro:
      "Jade antlers chime in harmony, blessing your roster with enduring vitality and ward runes.",
    element: "VERDANT",
    bossSpeciesId: "vanaheimr_stag",
    background: "./assets/backgrounds/emerald_grotto.png",
    recommendedLevel: 7,
    rewards: { xp: 820, shards: 110, runeDust: 65 },
    pieceDrops: { pool: ["vanaheimr_stag", "mossolith", "bramblegor", "sylvana"], bossSpeciesId: "vanaheimr_stag", bossChance: 0.75, min: 3, max: 6 },
    runeDropTable: {
      guaranteedDrops: 1, bonusDropChance: 0.5,
      rarityWeights: { COMMON: 0.0, RARE: 0.35, EPIC: 0.45, MYTHIC: 0.2 },
      classWeights: { VERDANT_WARD: 0.55, TIDE_AEGIS: 0.2, SWIFT_RUNE: 0.15, CRIT_EDGE: 0.05, PYRO_FURY: 0.05 },
    },
    bossMechanics: [
      { id: "canopy_bulwark", name: "Canopy Bulwark", description: "While escort allies live, absorbs 15% of incoming damage." },
      { id: "enrage_50", name: "Verdant Wrath", description: "Below 50% HP, gains +20% ATK & +10% SPD." },
    ],
    waves: [
      [
        { speciesId: "mossolith", level: 7, slot: 0 },
        { speciesId: "bramblegor", level: 7, slot: 1 },
        { speciesId: "ferncrest", level: 8, slot: 2 },
      ],
      [
        { speciesId: "vanaheimr_stag", level: 9, slot: 0, isBoss: true, hpScale: 1.85, atkScale: 1.25 },
        { speciesId: "mossolith", level: 8, slot: 1 },
        { speciesId: "sylvana", level: 8, slot: 2 },
        { speciesId: "tidewing", level: 8, slot: 3 },
      ],
    ],
  },
  {
    id: "raid_celestial_naga",
    code: "RAID-3",
    title: "Nidhira · Abyssal Trench",
    loreTag: "PEARL SOVEREIGN",
    storyIntro:
      "Gliding through luminescent trenches, Nidhira bends current and starlight alike. Attacks that fail to exploit elemental advantage feed her next surge on the turn gauge.",
    storyOutro:
      "The trench currents calm, yielding pearl-etched glyphs that sharpen both tempo and precision.",
    element: "TIDE",
    bossSpeciesId: "nidhira",
    background: "./assets/backgrounds/sanctum_of_guardians.jpg",
    recommendedLevel: 9,
    rewards: { xp: 1050, shards: 140, runeDust: 85 },
    pieceDrops: { pool: ["nidhira", "makara", "kaliya", "tidecaller"], bossSpeciesId: "nidhira", bossChance: 0.75, min: 4, max: 6 },
    runeDropTable: {
      guaranteedDrops: 1, bonusDropChance: 0.55,
      rarityWeights: { COMMON: 0.0, RARE: 0.25, EPIC: 0.48, MYTHIC: 0.27 },
      classWeights: { TIDE_AEGIS: 0.45, SWIFT_RUNE: 0.3, CRIT_EDGE: 0.15, PYRO_FURY: 0.05, VERDANT_WARD: 0.05 },
    },
    bossMechanics: [
      { id: "astral_coil", name: "Astral Coil", description: "Non-advantage hits advance Nidhira's gauge by +200." },
      { id: "enrage_50", name: "Tidal Surge", description: "Below 50% HP, gains +20% ATK & +10% SPD." },
    ],
    waves: [
      [
        { speciesId: "makara", level: 8, slot: 0 },
        { speciesId: "kaliya", level: 9, slot: 1 },
        { speciesId: "tidecaller", level: 9, slot: 2 },
      ],
      [
        { speciesId: "nidhira", level: 11, slot: 0, isBoss: true, hpScale: 1.9, atkScale: 1.3 },
        { speciesId: "makara", level: 10, slot: 1 },
        { speciesId: "garuda", level: 10, slot: 2 },
        { speciesId: "sylvana", level: 10, slot: 3 },
      ],
    ],
  },
  {
    id: "raid_vajraketu_storm",
    code: "RAID-4",
    title: "Vajraketu · Storm Citadel",
    loreTag: "THUNDERBANNER APEX",
    storyIntro:
      "At the highest spire of the realm, Vajraketu crowns its bronze horns with living lightning. Only a coordinated squad with ranked skills and tuned runes can weather its apex cadence.",
    storyOutro:
      "Thunder rolls into applause across the sky-citadel. Your Warden seal now rivals the founding sovereigns.",
    element: "PYRO",
    bossSpeciesId: "vajraketu",
    background: "./assets/backgrounds/citadel_of_champions.jpg",
    recommendedLevel: 10,
    rewards: { xp: 1300, shards: 175, runeDust: 110 },
    pieceDrops: { pool: ["vajraketu", "garuda", "yali", "agnirok"], bossSpeciesId: "vajraketu", bossChance: 0.8, min: 4, max: 7 },
    runeDropTable: {
      guaranteedDrops: 1, bonusDropChance: 0.65,
      rarityWeights: { COMMON: 0.0, RARE: 0.15, EPIC: 0.5, MYTHIC: 0.35 },
      classWeights: { CRIT_EDGE: 0.35, PYRO_FURY: 0.3, SWIFT_RUNE: 0.2, TIDE_AEGIS: 0.1, VERDANT_WARD: 0.05 },
    },
    bossMechanics: [
      { id: "molten_carapace", name: "Storm Mantle", description: "Every 2nd hit inflicts 6% Max HP Burn on the attacker." },
      { id: "astral_coil", name: "Thunder Tempo", description: "Non-advantage hits advance Vajraketu's gauge by +200." },
      { id: "enrage_50", name: "Apex Tempest", description: "Below 50% HP, gains +20% ATK & +10% SPD." },
    ],
    waves: [
      [
        { speciesId: "yali", level: 10, slot: 0 },
        { speciesId: "garuda", level: 10, slot: 1 },
        { speciesId: "vanaheimr_stag", level: 10, slot: 2 },
      ],
      [
        { speciesId: "vajraketu", level: 12, slot: 0, isBoss: true, hpScale: 2.0, atkScale: 1.35 },
        { speciesId: "agnirok", level: 11, slot: 1 },
        { speciesId: "nidhira", level: 11, slot: 2 },
        { speciesId: "makara", level: 11, slot: 3 },
      ],
    ],
  },
]);

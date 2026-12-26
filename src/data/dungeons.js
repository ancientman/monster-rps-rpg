/**
 * Pure static Dungeon Raid boss encounters featuring Agnirok, Vanaheimr Stag, Nidhira, and Vajraketu,
 * with progressive per-enemy level offsets, boss mechanics, and class-weighted Rune drop tables.
 */

export const DUNGEON_RAIDS = Object.freeze([
  {
    id: "raid_magma_leviathan",
    code: "RAID-1",
    title: "Agnirok · Magma Core",
    loreTag: "ABYSSAL FORGE · PYRO RAID",
    element: "PYRO",
    recommendedLevel: 5,
    background: "./assets/backgrounds/sunken_caldera.jpg",
    bossSpeciesId: "agnirok",
    bossTitle: "Caldera Molten Behemoth",
    storyIntro: "Beneath the Sunken Caldera, Agnirok slumbers inside a sea of molten rune-slag, superheating all fire-attuned relics.",
    storyOutro: "Agnirok's obsidian heart cools and fractures into blazing Fury and Crit runes ready for your squad.",
    bossMechanics: Object.freeze([
      { id: "molten_carapace", name: "Molten Carapace", trigger: "ON_HIT", cadenceTurns: 2, description: "Every 2nd turn, reflects scorching ash that applies BURN (2t) to attackers." },
      { id: "caldera_eruption", name: "Caldera Eruption", trigger: "HP_THRESHOLD_50", powerMult: 1.45, description: "At 50% HP, enrages (+20% ATK, +10% SPD) and gains ATK+ for 3 turns." },
    ]),
    rewards: Object.freeze({ xp: 620, shards: 80, runeDust: 45 }),
    runeDropTable: Object.freeze({
      guaranteedDrops: 1, bonusDropChance: 0.45,
      rarityWeights: Object.freeze({ COMMON: 0.0, RARE: 0.55, EPIC: 0.35, MYTHIC: 0.1 }),
      classWeights: Object.freeze({ PYRO_FURY: 0.45, CRIT_EDGE: 0.35, SWIFT_RUNE: 0.1, TIDE_AEGIS: 0.05, VERDANT_WARD: 0.05 }),
    }),
    waves: Object.freeze([
      [
        { speciesId: "ignisaur", level: 4, levelOffset: -1, slot: 0 },
        { speciesId: "emberknight", level: 5, levelOffset: 0, slot: 1 },
        { speciesId: "pyrehawk", level: 5, levelOffset: 0, slot: 2 },
      ],
      [
        { speciesId: "agnirok", level: 7, levelOffset: 2, slot: 0, isBoss: true, hpScale: 1.75, atkScale: 1.2 },
        { speciesId: "emberknight", level: 5, levelOffset: 0, slot: 1 },
        { speciesId: "pyroclaw", level: 6, levelOffset: 1, slot: 2 },
        { speciesId: "pyrehawk", level: 5, levelOffset: 0, slot: 3 },
      ],
    ]),
  },
  {
    id: "raid_verdant_titan",
    code: "RAID-2",
    title: "Vanaheimr Stag · Elder Grove",
    loreTag: "PRIMORDIAL GROVE · VERDANT RAID",
    element: "VERDANT",
    recommendedLevel: 7,
    background: "./assets/backgrounds/emerald_grotto.png",
    bossSpeciesId: "vanaheimr_stag",
    bossTitle: "Worldtree Antler Warden",
    storyIntro: "Deep beneath the Emerald Grotto, the Vanaheimr Stag weaves centuries-old worldtree roots into an unyielding living fortress.",
    storyOutro: "Shedding its runic antler blossoms, the Vanaheimr Stag yields lush Verdant Ward and Tide Aegis runes.",
    bossMechanics: Object.freeze([
      { id: "ancient_rootbind", name: "Ancient Rootbind", trigger: "EVERY_3_TURNS", cadenceTurns: 3, description: "Every 3rd turn, entangles foes with SPD- and sustains with Worldtree vitality." },
      { id: "canopy_bulwark", name: "Canopy Bulwark", trigger: "PASSIVE_ESCORTS_ALIVE", defBonusPct: 0.25, description: "Reduces incoming damage by 15% while any Verdant escort remains standing." },
    ]),
    rewards: Object.freeze({ xp: 820, shards: 110, runeDust: 65 }),
    runeDropTable: Object.freeze({
      guaranteedDrops: 1, bonusDropChance: 0.55,
      rarityWeights: Object.freeze({ COMMON: 0.0, RARE: 0.4, EPIC: 0.45, MYTHIC: 0.15 }),
      classWeights: Object.freeze({ VERDANT_WARD: 0.45, TIDE_AEGIS: 0.3, SWIFT_RUNE: 0.15, CRIT_EDGE: 0.05, PYRO_FURY: 0.05 }),
    }),
    waves: Object.freeze([
      [
        { speciesId: "thornbeast", level: 6, levelOffset: -1, slot: 0 },
        { speciesId: "bramblegor", level: 7, levelOffset: 0, slot: 1 },
        { speciesId: "ferncrest", level: 7, levelOffset: 0, slot: 2 },
      ],
      [
        { speciesId: "vanaheimr_stag", level: 9, levelOffset: 2, slot: 0, isBoss: true, hpScale: 1.9, atkScale: 1.2 },
        { speciesId: "mossolith", level: 7, levelOffset: 0, slot: 1 },
        { speciesId: "sylvana", level: 8, levelOffset: 1, slot: 2 },
        { speciesId: "ferncrest", level: 7, levelOffset: 0, slot: 3 },
      ],
    ]),
  },
  {
    id: "raid_celestial_naga",
    code: "RAID-3",
    title: "Nidhira · Abyssal Vault",
    loreTag: "ASTRAL TIDE · SERPENT RAID",
    element: "TIDE",
    recommendedLevel: 9,
    background: "./assets/backgrounds/sanctum_of_guardians.jpg",
    bossSpeciesId: "nidhira",
    bossTitle: "Abyssal Jewel Serpent",
    storyIntro: "Crowned in starlight above the Sanctum's mirror pool, Nidhira bends turn-order currents and poisons unprepared squads.",
    storyOutro: "The starlit waters calm. Twin chests of Epic and Mythic Tide Aegis and Swift runes ascend from Nidhira's vault.",
    bossMechanics: Object.freeze([
      { id: "tidal_maelstrom", name: "Tidal Maelstrom", trigger: "EVERY_3_TURNS", cadenceTurns: 3, description: "Sweeps foes with venomous abyssal currents and escalates every 4th turn." },
      { id: "astral_coil", name: "Astral Coil", trigger: "ON_NON_ADVANTAGE_HIT", gaugeGain: 200, description: "Whenever struck by a non-advantaged hit, surges +200 Action Gauge." },
    ]),
    rewards: Object.freeze({ xp: 1100, shards: 150, runeDust: 95 }),
    runeDropTable: Object.freeze({
      guaranteedDrops: 2, bonusDropChance: 0.4,
      rarityWeights: Object.freeze({ COMMON: 0.0, RARE: 0.25, EPIC: 0.5, MYTHIC: 0.25 }),
      classWeights: Object.freeze({ TIDE_AEGIS: 0.35, SWIFT_RUNE: 0.35, CRIT_EDGE: 0.2, PYRO_FURY: 0.05, VERDANT_WARD: 0.05 }),
    }),
    waves: Object.freeze([
      [
        { speciesId: "makara", level: 8, levelOffset: -1, slot: 0 },
        { speciesId: "tidecaller", level: 9, levelOffset: 0, slot: 1 },
        { speciesId: "tidewing", level: 9, levelOffset: 0, slot: 2 },
      ],
      [
        { speciesId: "nidhira", level: 11, levelOffset: 2, slot: 0, isBoss: true, hpScale: 2.0, atkScale: 1.25 },
        { speciesId: "makara", level: 9, levelOffset: 0, slot: 1 },
        { speciesId: "kaliya", level: 10, levelOffset: 1, slot: 2 },
        { speciesId: "tidecaller", level: 9, levelOffset: 0, slot: 3 },
      ],
    ]),
  },
  {
    id: "raid_vajraketu_storm",
    code: "RAID-4",
    title: "Vajraketu · Storm Sovereign",
    loreTag: "APEX TEMPEST · MYTHIC RAID",
    element: "TIDE",
    recommendedLevel: 10,
    background: "./assets/backgrounds/shattered_crags.jpg",
    bossSpeciesId: "vajraketu",
    bossTitle: "Thunderbanner Sovereign",
    storyIntro: "High atop the Shattered Crags, Vajraketu rallies the realm's mythic titans beneath a thunderbanner of crackling stormlight.",
    storyOutro: "The stormbanner lowers in salute. Radiant Mythic Crit Edge and Swift runes rain down across the crags.",
    bossMechanics: Object.freeze([
      { id: "astral_coil", name: "Storm Surge", trigger: "ON_NON_ADVANTAGE_HIT", gaugeGain: 200, description: "Gains +200 Action Gauge whenever struck without elemental advantage." },
      { id: "molten_carapace", name: "Static Backlash", trigger: "ON_HIT", cadenceTurns: 2, description: "Every 2nd turn, discharges thunder-ash that sears attackers." },
    ]),
    rewards: Object.freeze({ xp: 1350, shards: 190, runeDust: 120 }),
    runeDropTable: Object.freeze({
      guaranteedDrops: 2, bonusDropChance: 0.6,
      rarityWeights: Object.freeze({ COMMON: 0.0, RARE: 0.15, EPIC: 0.5, MYTHIC: 0.35 }),
      classWeights: Object.freeze({ CRIT_EDGE: 0.35, SWIFT_RUNE: 0.35, PYRO_FURY: 0.15, TIDE_AEGIS: 0.1, VERDANT_WARD: 0.05 }),
    }),
    waves: Object.freeze([
      [
        { speciesId: "yali", level: 9, levelOffset: -1, slot: 0 },
        { speciesId: "garuda", level: 10, levelOffset: 0, slot: 1 },
        { speciesId: "tidewing", level: 10, levelOffset: 0, slot: 2 },
      ],
      [
        { speciesId: "vajraketu", level: 12, levelOffset: 2, slot: 0, isBoss: true, hpScale: 2.1, atkScale: 1.25 },
        { speciesId: "agnirok", level: 10, levelOffset: 0, slot: 1 },
        { speciesId: "vanaheimr_stag", level: 11, levelOffset: 1, slot: 2 },
        { speciesId: "nidhira", level: 11, levelOffset: 1, slot: 3 },
      ],
    ]),
  },
]);

export const DUNGEONS = DUNGEON_RAIDS;

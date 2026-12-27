/**
 * Multi-wave quest chapters, 4v4 enemy squad lineups, elaborate world/chapter lore,
 * and completion rewards.
 */

export const MAX_TEAM_SIZE = 4;

export const WORLD_LORE = Object.freeze({
  title: "The Sundering of Aethel-Veda",
  era: "Third Epoch of the Sanctum",
  summary:
    "Before the banners of Pyro, Verdant, and Tide were raised, the Three Monoliths held the sky-rivers in balance. When a rogue Rift cracked the Sunken Caldera, primal beasts and mythic guardians scattered across the archipelago—leaving Wardens to reforge their bonds through tactical 4v4 trials.",
  pillars: [
    { name: "Pyro Ember", rule: "Overwhelms Verdant (+50% DMG); fuels burn & siege pressure." },
    { name: "Verdant Jade", rule: "Overwhelms Tide (+50% DMG); anchors regen, toxins & wards." },
    { name: "Tide Sapphire", rule: "Overwhelms Pyro (+50% DMG); commands tempo, slows & shields." },
  ],
});

export const QUESTS = Object.freeze([
  {
    id: "q_farm_xp",
    chapter: 0,
    code: "XP-1",
    title: "Lotus Training Grounds",
    mode: "XP_FARM",
    xpMultiplier: 1.35,
    loreTag: "SANCTUARY · DRILL",
    storyIntro:
      "Beneath the floating lotus terraces, illusion-constructs mimic the realm's elemental patrols so rookie Wardens can drill turn timing without risking the outer frontiers.",
    storyOutro:
      "The courtyard chimes ring clear. Your squad's formation tightens, storing extra resonance for the next expedition.",
    background: "./assets/backgrounds/sanctum_of_guardians.jpg",
    recommendedLevel: 2,
    rewards: { xp: 240, shards: 15, runeDust: 20 },
    runeDropTable: {
      guaranteedDrops: 1, bonusDropChance: 0.2,
      rarityWeights: { COMMON: 0.65, RARE: 0.3, EPIC: 0.05, MYTHIC: 0.0 },
      classWeights: { PYRO_FURY: 0.2, TIDE_AEGIS: 0.2, VERDANT_WARD: 0.2, CRIT_EDGE: 0.2, SWIFT_RUNE: 0.2 },
    },
    pieceDrops: { pool: ["ignisaur", "tidalfang", "floramoth", "thornbeast"], min: 1, max: 3 },
    waves: [
      [
        { speciesId: "thornbeast", level: 1, levelOffset: -1, slot: 0 },
        { speciesId: "tidalfang", level: 1, levelOffset: -1, slot: 1 },
        { speciesId: "floramoth", level: 2, levelOffset: 0, slot: 2 },
      ],
      [
        { speciesId: "ignisaur", level: 2, levelOffset: 0, slot: 0 },
        { speciesId: "abysshell", level: 2, levelOffset: 0, slot: 1 },
        { speciesId: "pyrehawk", level: 3, levelOffset: 1, slot: 2 },
        { speciesId: "floramoth", level: 2, levelOffset: 0, slot: 3 },
      ],
    ],
  },
  {
    id: "q_1_1",
    chapter: 1,
    code: "1-1",
    title: "Sunlit Canopy",
    loreTag: "CH.I · AWAKENING",
    storyIntro:
      "Sun-dappled boughs arch over the first causeway of the Sanctum. Wild sprites and briar wardens test every fledgling keeper's discipline before granting passage to the volcanic straits.",
    storyOutro:
      "The canopy stills as the vanguard yields. Warm ash drifts across the water from the Sunken Caldera beyond.",
    background: "./assets/backgrounds/emerald_grotto.png",
    recommendedLevel: 1,
    rewards: { xp: 140, shards: 20, runeDust: 18 },
    runeDropTable: {
      guaranteedDrops: 1, bonusDropChance: 0.15,
      rarityWeights: { COMMON: 0.7, RARE: 0.28, EPIC: 0.02, MYTHIC: 0.0 },
      classWeights: { VERDANT_WARD: 0.35, SWIFT_RUNE: 0.25, PYRO_FURY: 0.15, TIDE_AEGIS: 0.15, CRIT_EDGE: 0.1 },
    },
    pieceDrops: { pool: ["pyroclaw", "thornbeast", "coralisk", "floramoth"], min: 2, max: 3 },
    waves: [
      [
        { speciesId: "thornbeast", level: 1, levelOffset: 0, slot: 0 },
        { speciesId: "tidalfang", level: 1, levelOffset: 0, slot: 1 },
        { speciesId: "floramoth", level: 1, levelOffset: 0, slot: 2 },
      ],
      [
        { speciesId: "ignisaur", level: 2, levelOffset: 1, slot: 0 },
        { speciesId: "tidalfang", level: 1, levelOffset: 0, slot: 1 },
        { speciesId: "pyrehawk", level: 2, levelOffset: 1, slot: 2 },
      ],
    ],
  },
  {
    id: "q_2_1",
    chapter: 2,
    code: "2-1",
    title: "Sunken Caldera",
    loreTag: "CH.II · EMBER RIFT",
    storyIntro:
      "Superheated tide-pools hiss against split basalt vents inside the Sunken Caldera. Packs forged in steam and cinders ambush squads that neglect frontline guard or elemental counters.",
    storyOutro:
      "As the caldera vents cool, a carved obsidian bridge rises from the surf, pointing toward the Citadel of Champions.",
    background: "./assets/backgrounds/sunken_caldera.jpg",
    recommendedLevel: 3,
    rewards: { xp: 280, shards: 40, runeDust: 26 },
    runeDropTable: {
      guaranteedDrops: 1, bonusDropChance: 0.25,
      rarityWeights: { COMMON: 0.45, RARE: 0.43, EPIC: 0.11, MYTHIC: 0.01 },
      classWeights: { PYRO_FURY: 0.38, TIDE_AEGIS: 0.27, CRIT_EDGE: 0.15, SWIFT_RUNE: 0.1, VERDANT_WARD: 0.1 },
    },
    pieceDrops: { pool: ["pyrehawk", "abysshell", "coralisk", "ignisaur"], min: 2, max: 4 },
    waves: [
      [
        { speciesId: "ignisaur", level: 2, levelOffset: -1, slot: 0 },
        { speciesId: "abysshell", level: 3, levelOffset: 0, slot: 1 },
        { speciesId: "pyrehawk", level: 3, levelOffset: 0, slot: 2 },
      ],
      [
        { speciesId: "tidalfang", level: 3, levelOffset: 0, slot: 0 },
        { speciesId: "ignisaur", level: 4, levelOffset: 1, slot: 1 },
        { speciesId: "coralisk", level: 4, levelOffset: 1, slot: 2 },
        { speciesId: "pyroclaw", level: 5, levelOffset: 2, slot: 3 },
      ],
    ],
  },
  {
    id: "q_3_1",
    chapter: 3,
    code: "3-1",
    title: "Citadel of Champions",
    loreTag: "CH.III · IRON TRIAL",
    storyIntro:
      "Towering marble ramparts guard the oath-hall of former Wardens. Disciplined battalions test whether your squad balances frontline durability, backline burst, and timed specials.",
    storyOutro:
      "The bronze bells toll in honor. Your banner is inscribed upon the Citadel gate, unlocking Raid Sanctums and Summon rites.",
    background: "./assets/backgrounds/citadel_of_champions.jpg",
    recommendedLevel: 4,
    rewards: { xp: 400, shards: 55, runeDust: 34 },
    runeDropTable: {
      guaranteedDrops: 1, bonusDropChance: 0.3,
      rarityWeights: { COMMON: 0.25, RARE: 0.52, EPIC: 0.2, MYTHIC: 0.03 },
      classWeights: { CRIT_EDGE: 0.3, PYRO_FURY: 0.25, VERDANT_WARD: 0.2, TIDE_AEGIS: 0.15, SWIFT_RUNE: 0.1 },
    },
    pieceDrops: { pool: ["emberknight", "bramblegor", "tidecaller", "sylvana"], min: 3, max: 4 },
    waves: [
      [
        { speciesId: "emberknight", level: 3, levelOffset: -1, slot: 0 },
        { speciesId: "thornbeast", level: 3, levelOffset: -1, slot: 1 },
        { speciesId: "sylvana", level: 4, levelOffset: 0, slot: 2 },
      ],
      [
        { speciesId: "emberknight", level: 5, levelOffset: 1, slot: 0 },
        { speciesId: "bramblegor", level: 4, levelOffset: 0, slot: 1 },
        { speciesId: "tidecaller", level: 5, levelOffset: 1, slot: 2 },
        { speciesId: "sylvana", level: 4, levelOffset: 0, slot: 3 },
      ],
    ],
  },
  {
    id: "q_4_3",
    chapter: 4,
    code: "4-3",
    title: "Emerald Grotto",
    loreTag: "CH.IV · DEEP ROOTS",
    storyIntro:
      "Beneath phosphorescent roots and echoing waterfalls, ancient ambushers guard a sealed rune-spring. Patient focus-fire and status cleansing decide who claims its relics.",
    storyOutro:
      "A resonant jade seal surfaces from the pool, charting the wind-scoured ascent into the Shattered Crags.",
    background: "./assets/backgrounds/emerald_grotto.png",
    recommendedLevel: 5,
    rewards: { xp: 520, shards: 75, runeDust: 42 },
    runeDropTable: {
      guaranteedDrops: 1, bonusDropChance: 0.35,
      rarityWeights: { COMMON: 0.1, RARE: 0.48, EPIC: 0.34, MYTHIC: 0.08 },
      classWeights: { VERDANT_WARD: 0.32, TIDE_AEGIS: 0.28, SWIFT_RUNE: 0.2, CRIT_EDGE: 0.1, PYRO_FURY: 0.1 },
    },
    pieceDrops: { pool: ["tidewing", "ferncrest", "vanaheimr_stag", "nidhira"], min: 3, max: 5 },
    waves: [
      [
        { speciesId: "thornbeast", level: 4, levelOffset: -1, slot: 0 },
        { speciesId: "abysshell", level: 4, levelOffset: -1, slot: 1 },
        { speciesId: "coralisk", level: 5, levelOffset: 0, slot: 2 },
      ],
      [
        { speciesId: "ignisaur", level: 5, levelOffset: 0, slot: 0 },
        { speciesId: "vanaheimr_stag", level: 5, levelOffset: 0, slot: 1 },
        { speciesId: "pyrehawk", level: 6, levelOffset: 1, slot: 2 },
      ],
      [
        { speciesId: "vanaheimr_stag", level: 6, levelOffset: 1, slot: 0 },
        { speciesId: "abysshell", level: 5, levelOffset: 0, slot: 1 },
        { speciesId: "pyroclaw", level: 6, levelOffset: 1, slot: 2 },
        { speciesId: "nidhira", level: 6, levelOffset: 1, slot: 3 },
      ],
    ],
  },
  {
    id: "q_5_1",
    chapter: 5,
    code: "5-1",
    title: "Shattered Crags & Skies",
    loreTag: "CH.V · TITAN ASCENT",
    storyIntro:
      "Floating monoliths and gale-lashed ridges form the final stairway to the High Sanctum. Living stone colossi punish unguarded backlines with seismic volleys.",
    storyOutro:
      "The colossi kneel into dormant rune-stone, and storm clouds part before the golden gates of the Mythic Guardians.",
    background: "./assets/backgrounds/shattered_crags.jpg",
    recommendedLevel: 7,
    rewards: { xp: 680, shards: 95, runeDust: 54 },
    runeDropTable: {
      guaranteedDrops: 1, bonusDropChance: 0.4,
      rarityWeights: { COMMON: 0.0, RARE: 0.42, EPIC: 0.44, MYTHIC: 0.14 },
      classWeights: { PYRO_FURY: 0.3, CRIT_EDGE: 0.3, SWIFT_RUNE: 0.2, TIDE_AEGIS: 0.1, VERDANT_WARD: 0.1 },
    },
    pieceDrops: { pool: ["mossolith", "magmaolith", "agnirok", "vajraketu"], min: 4, max: 5 },
    waves: [
      [
        { speciesId: "mossolith", level: 6, levelOffset: -1, slot: 0 },
        { speciesId: "magmaolith", level: 6, levelOffset: -1, slot: 1 },
        { speciesId: "ferncrest", level: 7, levelOffset: 0, slot: 2 },
      ],
      [
        { speciesId: "agnirok", level: 7, levelOffset: 0, slot: 0 },
        { speciesId: "bramblegor", level: 7, levelOffset: 0, slot: 1 },
        { speciesId: "tidewing", level: 8, levelOffset: 1, slot: 2 },
      ],
      [
        { speciesId: "agnirok", level: 8, levelOffset: 1, slot: 0 },
        { speciesId: "mossolith", level: 7, levelOffset: 0, slot: 1 },
        { speciesId: "vajraketu", level: 8, levelOffset: 1, slot: 2 },
        { speciesId: "pyrehawk", level: 7, levelOffset: 0, slot: 3 },
      ],
    ],
  },
  {
    id: "q_6_1",
    chapter: 6,
    code: "6-1",
    title: "Sanctum of Mythic Guardians",
    loreTag: "CH.VI · APEX SANCTUM",
    storyIntro:
      "At the zenith of the realm, Yali, Makara, Garuda, and Kaliya awaken in concert to judge whether your squad has mastered every element and formation.",
    storyOutro:
      "Harmonic light sweeps the Sanctum. Balance returns to the archipelago, and your Warden legend stands unchallenged.",
    background: "./assets/backgrounds/sanctum_of_guardians.jpg",
    recommendedLevel: 9,
    rewards: { xp: 900, shards: 130, runeDust: 70 },
    runeDropTable: {
      guaranteedDrops: 1, bonusDropChance: 0.5,
      rarityWeights: { COMMON: 0.0, RARE: 0.25, EPIC: 0.5, MYTHIC: 0.25 },
      classWeights: { CRIT_EDGE: 0.25, SWIFT_RUNE: 0.25, PYRO_FURY: 0.2, TIDE_AEGIS: 0.15, VERDANT_WARD: 0.15 },
    },
    pieceDrops: { pool: ["yali", "makara", "garuda", "kaliya"], min: 4, max: 6 },
    waves: [
      [
        { speciesId: "yali", level: 8, levelOffset: -1, slot: 0 },
        { speciesId: "makara", level: 8, levelOffset: -1, slot: 1 },
        { speciesId: "nidhira", level: 9, levelOffset: 0, slot: 2 },
      ],
      [
        { speciesId: "agnirok", level: 9, levelOffset: 0, slot: 0 },
        { speciesId: "vanaheimr_stag", level: 9, levelOffset: 0, slot: 1 },
        { speciesId: "vajraketu", level: 10, levelOffset: 1, slot: 2 },
      ],
      [
        { speciesId: "yali", level: 9, levelOffset: 0, slot: 0 },
        { speciesId: "makara", level: 9, levelOffset: 0, slot: 1 },
        { speciesId: "garuda", level: 10, levelOffset: 1, slot: 2 },
        { speciesId: "vajraketu", level: 11, levelOffset: 2, slot: 3 },
      ],
    ],
  },
]);

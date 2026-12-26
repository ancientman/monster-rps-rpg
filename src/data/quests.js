/**
 * Multi-wave quest chapters, 4v4 enemy squad lineups, and completion rewards.
 * Squad Format: Up to 4 Monsters (Slots 0-1 Frontline, Slots 2-3 Backline).
 */

export const MAX_TEAM_SIZE = 4;

export const QUESTS = Object.freeze([
  {
    id: "q_farm_xp",
    chapter: 0,
    code: "XP-1",
    title: "Lotus Training Grounds",
    mode: "XP_FARM",
    xpMultiplier: 1.35,
    background: "./assets/backgrounds/sanctum_of_guardians.jpg",
    recommendedLevel: 2,
    rewards: { xp: 240, shards: 15 },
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
    storyIntro: "Restless elemental sprites stir beneath the ancient emerald canopy, testing every fledgling Warden who dares cross the first sanctuary bridge.",
    storyOutro: "The canopy falls quiet as the wild vanguard yields. Ahead, plumes of volcanic steam rise from the Sunken Caldera.",
    background: "./assets/backgrounds/emerald_grotto.png",
    recommendedLevel: 1,
    rewards: { xp: 140, shards: 20 },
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
    storyIntro: "Boiling tide-pools clash with obsidian vents inside the Sunken Caldera, forging fierce pyro-tidal packs that guard the crater's heart.",
    storyOutro: "With the caldera guardians subdued, an ancient obsidian causeway parts to reveal the bannered spires of the Citadel.",
    background: "./assets/backgrounds/sunken_caldera.jpg",
    recommendedLevel: 3,
    rewards: { xp: 280, shards: 40 },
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
    storyIntro: "At the Citadel of Champions, disciplined tri-element battalions uphold the Warden Oath—none pass without mastering squad synergy.",
    storyOutro: "The Citadel bells toll in salute. Your squad earns the Champion Seal and passage into the deep Emerald Grotto.",
    background: "./assets/backgrounds/citadel_of_champions.jpg",
    recommendedLevel: 4,
    rewards: { xp: 400, shards: 55 },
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
    storyIntro: "Bioluminescent moss illuminates a labyrinth of sunken caverns where ambush predators strike from both tide-ledge and burning fissure.",
    storyOutro: "A shard of primordial rune-stone surfaces from the grotto spring, resonating toward the jagged peaks of the Shattered Crags.",
    background: "./assets/backgrounds/emerald_grotto.png",
    recommendedLevel: 5,
    rewards: { xp: 520, shards: 75 },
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
    storyIntro: "Living stone colossi and gale-borne hunters patrol the Shattered Crags, defending the storm-wreathed stairway to the High Sanctum.",
    storyOutro: "The titans crumble into glowing runes and the storm clouds split, unveiling the golden gates of the Sanctum of Mythic Guardians.",
    background: "./assets/backgrounds/shattered_crags.jpg",
    recommendedLevel: 7,
    rewards: { xp: 680, shards: 95 },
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
    storyIntro: "Yali, Makara, Garuda, and Kaliya—the four Mythic Guardians of the elemental cycle—awaken to judge whether your squad is worthy of the Crown.",
    storyOutro: "The Mythic Guardians bow in harmonic resonance. Balance returns to the Realm, and the deepest Raid Sanctums open to your banner.",
    background: "./assets/backgrounds/sanctum_of_guardians.jpg",
    recommendedLevel: 9,
    rewards: { xp: 900, shards: 130 },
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

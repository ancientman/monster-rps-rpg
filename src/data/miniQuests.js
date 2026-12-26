/**
 * Pure static Mini-Quest definitions awarding Shards, Rune Dust, and guaranteed Runes.
 * Zero DOM or runtime logic.
 */

export const MINI_QUESTS = Object.freeze([
  {
    id: "mq_rps_wins",
    title: "Elemental Tactician",
    description: "Land 3 RPS Advantage hits in battle.",
    metric: "rpsAdvantageHits",
    target: 3,
    rewards: Object.freeze({ shards: 25, runeDust: 20, runeRarity: "COMMON", runeClassId: "PYRO_FURY" }),
  },
  {
    id: "mq_farm_clear",
    title: "Lotus Discipline",
    description: "Clear 1 Lotus Training Grounds (XP-1) farm run.",
    metric: "farmClears",
    target: 1,
    rewards: Object.freeze({ shards: 30, runeDust: 25, runeRarity: "RARE", runeClassId: "VERDANT_WARD" }),
  },
  {
    id: "mq_special_casts",
    title: "Arcane Overdrive",
    description: "Cast 5 Advanced (T3) skills with your squad.",
    metric: "specialCasts",
    target: 5,
    rewards: Object.freeze({ shards: 35, runeDust: 30, runeRarity: "RARE", runeClassId: "CRIT_EDGE" }),
  },
  {
    id: "mq_battle_victories",
    title: "Sanctuary Champion",
    description: "Win 3 squad battles across Campaign or Raids.",
    metric: "battleVictories",
    target: 3,
    rewards: Object.freeze({ shards: 50, runeDust: 45, runeRarity: "EPIC", runeClassId: "SWIFT_RUNE" }),
  },
]);

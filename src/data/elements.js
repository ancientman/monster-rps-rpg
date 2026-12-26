/**
 * Elemental Rock-Paper-Scissors (RPS) triangle and multiplier matrix.
 * Pyro (Fire) > Verdant (Nature) > Tide (Water) > Pyro (Fire)
 */

export const ELEMENTS = Object.freeze({
  PYRO: "PYRO",
  VERDANT: "VERDANT",
  TIDE: "TIDE",
});

export const ELEMENT_META = Object.freeze({
  PYRO: {
    id: "PYRO",
    label: "Pyro",
    color: "#e85d3f",
    beats: "VERDANT",
    weakTo: "TIDE",
  },
  VERDANT: {
    id: "VERDANT",
    label: "Verdant",
    color: "#4caf50",
    beats: "TIDE",
    weakTo: "PYRO",
  },
  TIDE: {
    id: "TIDE",
    label: "Tide",
    color: "#3b9eff",
    beats: "PYRO",
    weakTo: "VERDANT",
  },
});

export const RPS_MULTIPLIERS = Object.freeze({
  ADVANTAGE: 1.5,
  NEUTRAL: 1.0,
  DISADVANTAGE: 0.75,
});

/**
 * Returns the RPS damage multiplier and relation tag for attacker vs defender.
 */
export function getRpsAdvantage(attackerElement, defenderElement) {
  const meta = ELEMENT_META[attackerElement];
  if (!meta) {
    return { multiplier: RPS_MULTIPLIERS.NEUTRAL, relation: "NEUTRAL" };
  }
  if (meta.beats === defenderElement) {
    return { multiplier: RPS_MULTIPLIERS.ADVANTAGE, relation: "ADVANTAGE" };
  }
  if (meta.weakTo === defenderElement) {
    return { multiplier: RPS_MULTIPLIERS.DISADVANTAGE, relation: "DISADVANTAGE" };
  }
  return { multiplier: RPS_MULTIPLIERS.NEUTRAL, relation: "NEUTRAL" };
}

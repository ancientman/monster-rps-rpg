/**
 * 3-Tier skill definitions balanced for 4v4 squad battles:
 * - Basic (T1, CD 0): 0 energy cost, +1 energy gain.
 * - Medium (T2, CD 2): 1 energy cost, +1 energy gain (preserves energy), tactical burst/utility.
 * - Advanced (T3, CD 4): 3 energy cost, 0 energy gain, signature AoE/burst/squad support.
 */

export const SKILL_TIERS = Object.freeze({
  BASIC: { tier: 1, key: "basic", cooldown: 0 },
  MEDIUM: { tier: 2, key: "medium", cooldown: 2 },
  ADVANCED: { tier: 3, key: "advanced", cooldown: 4 },
});

const mk = (id, name, type, element, target, power, effect, description) => {
  const cfg = SKILL_TIERS[type] || SKILL_TIERS.BASIC;
  const energyCost = cfg.tier === 3 ? 3 : cfg.tier === 2 ? 1 : 0;
  const energyGain = cfg.tier === 3 ? 0 : 1;
  return {
    id,
    name,
    type,
    tier: cfg.tier,
    cooldown: cfg.cooldown,
    element,
    target,
    power,
    energyCost,
    energyGain,
    effect,
    description,
  };
};

export const SKILLS = Object.freeze({
  // --- TIDE SKILLS ---
  riptide_swipe: mk(
    "riptide_swipe", "Riptide Swipe", "BASIC", "TIDE", "SINGLE_ENEMY", 1.0, null,
    "Slashes a single target with pressurized water (+1 Energy)."
  ),
  undertow_lash: mk(
    "undertow_lash", "Undertow Lash", "MEDIUM", "TIDE", "SINGLE_ENEMY", 1.4,
    { type: "SPD_DOWN", value: 0.16, turns: 2, chance: 0.6 },
    "Whips a foe with dragging reef currents, 60% chance to slow SPD by 16% (CD 2)."
  ),
  tsunami_surge: mk(
    "tsunami_surge", "Tsunami Surge", "ADVANCED", "TIDE", "ALL_ENEMIES", 1.35,
    { type: "SPD_DOWN", value: 0.2, turns: 2, chance: 0.75 },
    "Crashes a tidal wave over all 4 enemies, reducing SPD by 20% for 2 turns (CD 4)."
  ),

  abyssal_bite: mk(
    "abyssal_bite", "Abyssal Bite", "BASIC", "TIDE", "SINGLE_ENEMY", 1.05, null,
    "A crushing deep-sea lunge that deals physical Tide damage (+1 Energy)."
  ),
  crushing_surf: mk(
    "crushing_surf", "Crushing Surf", "MEDIUM", "TIDE", "SINGLE_ENEMY", 1.45,
    { type: "DEF_DOWN", value: 0.18, turns: 2, chance: 0.65 },
    "Slams a target with dense ocean pressure, 65% chance to cut DEF by 18% (CD 2)."
  ),
  maelstrom_vortex: mk(
    "maelstrom_vortex", "Maelstrom Vortex", "ADVANCED", "TIDE", "SINGLE_ENEMY", 2.15,
    { type: "DEF_DOWN", value: 0.25, turns: 2, chance: 1.0 },
    "Traps a foe in a spinning vortex, dealing heavy damage and lowering DEF by 25% (CD 4)."
  ),

  crystal_clamp: mk(
    "crystal_clamp", "Crystal Clamp", "BASIC", "TIDE", "SINGLE_ENEMY", 0.95,
    { type: "SPD_DOWN", value: 0.12, turns: 1, chance: 0.4 },
    "Crushes with reef-crystal claws with a 40% chance to slow SPD (+1 Energy)."
  ),
  frost_shell_mend: mk(
    "frost_shell_mend", "Frost Shell Mend", "MEDIUM", "TIDE", "SINGLE_ALLY", 0.85,
    { type: "REGEN", value: 0.1, turns: 2, chance: 1.0 },
    "Mends the most wounded ally and grants 10% HP regeneration for 2 turns (CD 2)."
  ),
  glacial_bastion: mk(
    "glacial_bastion", "Glacial Bastion", "ADVANCED", "TIDE", "ALL_ALLIES", 0.85,
    { type: "REGEN", value: 0.12, turns: 2, chance: 1.0 },
    "Restores HP to all 4 allies and fortifies the squad with 12% HP regeneration (CD 4)."
  ),

  trident_surge: mk(
    "trident_surge", "Trident Surge", "BASIC", "TIDE", "SINGLE_ENEMY", 1.05, null,
    "Lances an enemy with a high-pressure water spear (+1 Energy)."
  ),
  whirlpool_lance: mk(
    "whirlpool_lance", "Whirlpool Lance", "MEDIUM", "TIDE", "SINGLE_ENEMY", 1.4,
    { type: "DEF_DOWN", value: 0.18, turns: 2, chance: 0.6 },
    "Pierces armor with a spiraling hydro lance, 60% chance to lower DEF by 18% (CD 2)."
  ),
  abyssal_tempest: mk(
    "abyssal_tempest", "Abyssal Tempest", "ADVANCED", "TIDE", "ALL_ENEMIES", 1.45,
    { type: "DEF_DOWN", value: 0.2, turns: 2, chance: 0.7 },
    "Summons a crushing whirlpool over all 4 enemies, lowering DEF by 20% (CD 4)."
  ),

  squall_talon: mk(
    "squall_talon", "Squall Talon", "BASIC", "TIDE", "SINGLE_ENEMY", 1.05, null,
    "Strikes at blinding speed with wave-forged talons (+1 Energy)."
  ),
  cyclone_rake: mk(
    "cyclone_rake", "Cyclone Rake", "MEDIUM", "TIDE", "SINGLE_ENEMY", 1.5,
    { type: "SPD_DOWN", value: 0.18, turns: 2, chance: 0.6 },
    "Tears across a target in a monsoon arc, 60% chance to slow SPD by 18% (CD 2)."
  ),
  typhoon_dive: mk(
    "typhoon_dive", "Typhoon Dive", "ADVANCED", "TIDE", "SINGLE_ENEMY", 2.25,
    { type: "SPD_DOWN", value: 0.25, turns: 2, chance: 0.85 },
    "Plummets in a spiraling hydro-vortex for massive burst and heavy SPD reduction (CD 4)."
  ),

  venom_strike: mk(
    "venom_strike", "Venom Strike", "BASIC", "TIDE", "SINGLE_ENEMY", 1.05,
    { type: "POISON", value: 0.08, turns: 1, chance: 0.4 },
    "Strikes with venomous serpent heads with a 40% chance to Poison (+1 Energy)."
  ),
  serpent_fangs: mk(
    "serpent_fangs", "Serpent Fangs", "MEDIUM", "TIDE", "SINGLE_ENEMY", 1.5,
    { type: "POISON", value: 0.11, turns: 2, chance: 0.7 },
    "Fanged river strike with a 70% chance to inflict virulent Poison for 2 turns (CD 2)."
  ),
  abyssal_coil: mk(
    "abyssal_coil", "Abyssal Coil", "ADVANCED", "TIDE", "SINGLE_ENEMY", 2.3,
    { type: "POISON", value: 0.15, turns: 2, chance: 0.9 },
    "Ensnaring venomous surge that crushes a foe and inflicts heavy Poison over 2 turns (CD 4)."
  ),

  river_clamp: mk(
    "river_clamp", "River Clamp", "BASIC", "TIDE", "SINGLE_ENEMY", 1.0, null,
    "Snaps at a single target with heavy crocodile jaws (+1 Energy)."
  ),
  current_sweep: mk(
    "current_sweep", "Current Sweep", "MEDIUM", "TIDE", "ALL_ENEMIES", 1.15,
    { type: "SPD_DOWN", value: 0.15, turns: 2, chance: 0.55 },
    "Sweeps all 4 enemies with sacred river swells, 55% chance to slow SPD (CD 2)."
  ),
  tsunami_vortex: mk(
    "tsunami_vortex", "Tsunami Vortex", "ADVANCED", "TIDE", "ALL_ENEMIES", 1.4,
    { type: "SPD_DOWN", value: 0.2, turns: 2, chance: 0.8 },
    "Shatters the battlefield with a celestial tidal vortex, slowing all 4 enemies (CD 4)."
  ),

  // --- PYRO SKILLS ---
  ember_claw: mk(
    "ember_claw", "Ember Claw", "BASIC", "PYRO", "SINGLE_ENEMY", 1.05, null,
    "Rakes an enemy with superheated talons (+1 Energy)."
  ),
  searing_pounce: mk(
    "searing_pounce", "Searing Pounce", "MEDIUM", "PYRO", "SINGLE_ENEMY", 1.5,
    { type: "BURN", value: 0.1, turns: 2, chance: 0.55 },
    "Leaps through embers to rend a target, 55% chance to Burn for 2 turns (CD 2)."
  ),
  hellfire_pounce: mk(
    "hellfire_pounce", "Hellfire Pounce", "ADVANCED", "PYRO", "SINGLE_ENEMY", 2.2,
    { type: "BURN", value: 0.12, turns: 2, chance: 0.85 },
    "Explosive leap that scorches a target and inflicts Burn for 2 turns (CD 4)."
  ),

  magma_fang: mk(
    "magma_fang", "Magma Fang", "BASIC", "PYRO", "SINGLE_ENEMY", 1.0,
    { type: "BURN", value: 0.08, turns: 1, chance: 0.3 },
    "Molten bite with a 30% chance to inflict Burn (+1 Energy)."
  ),
  molten_stomp: mk(
    "molten_stomp", "Molten Stomp", "MEDIUM", "PYRO", "ALL_ENEMIES", 1.15,
    { type: "BURN", value: 0.09, turns: 1, chance: 0.45 },
    "Cracks the ground with lava ripples across all 4 enemies, 45% chance to Burn (CD 2)."
  ),
  volcanic_eruption: mk(
    "volcanic_eruption", "Volcanic Eruption", "ADVANCED", "PYRO", "ALL_ENEMIES", 1.4,
    { type: "BURN", value: 0.1, turns: 2, chance: 0.65 },
    "Rains molten rock across all 4 enemies with a 65% chance to Burn (CD 4)."
  ),

  solar_talon: mk(
    "solar_talon", "Solar Talon", "BASIC", "PYRO", "SINGLE_ENEMY", 1.05, null,
    "Dives with blazing wings to slash an enemy (+1 Energy)."
  ),
  ember_swoop: mk(
    "ember_swoop", "Ember Swoop", "MEDIUM", "PYRO", "ALL_ENEMIES", 1.15,
    { type: "BURN", value: 0.09, turns: 1, chance: 0.45 },
    "Skims the enemy line in flames, dealing AoE damage with a 45% Burn chance (CD 2)."
  ),
  phoenix_dive: mk(
    "phoenix_dive", "Phoenix Dive", "ADVANCED", "PYRO", "ALL_ENEMIES", 1.45,
    { type: "BURN", value: 0.1, turns: 2, chance: 0.7 },
    "Engulfs all 4 enemies in a firestorm with a 70% chance to inflict Burn (CD 4)."
  ),

  cinder_slash: mk(
    "cinder_slash", "Cinder Slash", "BASIC", "PYRO", "SINGLE_ENEMY", 1.05, null,
    "Cleaves with a molten greatsword (+1 Energy)."
  ),
  blazing_thrust: mk(
    "blazing_thrust", "Blazing Thrust", "MEDIUM", "PYRO", "SINGLE_ENEMY", 1.5,
    { type: "DEF_DOWN", value: 0.18, turns: 2, chance: 0.55 },
    "Drives a glowing blade through armor, 55% chance to lower DEF by 18% (CD 2)."
  ),
  infernal_cleave: mk(
    "infernal_cleave", "Infernal Cleave", "ADVANCED", "PYRO", "SINGLE_ENEMY", 2.25,
    { type: "BURN", value: 0.12, turns: 2, chance: 0.8 },
    "Executes a devastating volcanic arc that inflicts Burn for 2 turns (CD 4)."
  ),

  basalt_fist: mk(
    "basalt_fist", "Basalt Fist", "BASIC", "PYRO", "SINGLE_ENEMY", 1.0,
    { type: "BURN", value: 0.08, turns: 1, chance: 0.35 },
    "Smashes a target with magma-veined stone knuckles (+1 Energy)."
  ),
  slag_shockwave: mk(
    "slag_shockwave", "Slag Shockwave", "MEDIUM", "PYRO", "ALL_ENEMIES", 1.15,
    { type: "DEF_DOWN", value: 0.16, turns: 2, chance: 0.5 },
    "Sends a molten tremor across all 4 enemies, 50% chance to fracture DEF (CD 2)."
  ),
  cataclysm_quake: mk(
    "cataclysm_quake", "Cataclysm Quake", "ADVANCED", "PYRO", "ALL_ENEMIES", 1.45,
    { type: "DEF_DOWN", value: 0.2, turns: 2, chance: 0.75 },
    "Ruptures the earth with molten fissures, damaging all 4 enemies and lowering DEF (CD 4)."
  ),

  solar_peck: mk(
    "solar_peck", "Solar Peck", "BASIC", "PYRO", "SINGLE_ENEMY", 1.05, null,
    "Strikes with a celestial golden beak imbued with solar heat (+1 Energy)."
  ),
  radiant_wingbeat: mk(
    "radiant_wingbeat", "Radiant Wingbeat", "MEDIUM", "PYRO", "ALL_ENEMIES", 1.2,
    { type: "BURN", value: 0.09, turns: 1, chance: 0.55 },
    "Unleashes a golden thermal gust over all 4 enemies, 55% chance to Burn (CD 2)."
  ),
  celestial_dive: mk(
    "celestial_dive", "Celestial Dive", "ADVANCED", "PYRO", "ALL_ENEMIES", 1.5,
    { type: "BURN", value: 0.1, turns: 2, chance: 0.75 },
    "Summons a divine solar firestorm across all 4 enemies, inflicting Burn (CD 4)."
  ),

  temple_roar: mk(
    "temple_roar", "Temple Roar", "BASIC", "PYRO", "SINGLE_ENEMY", 1.0, null,
    "Rears up and strikes with sacred stone claws and roaring force (+1 Energy)."
  ),
  sanctum_pounce: mk(
    "sanctum_pounce", "Sanctum Pounce", "MEDIUM", "PYRO", "SINGLE_ENEMY", 1.5,
    { type: "DEF_DOWN", value: 0.2, turns: 2, chance: 0.6 },
    "Crushing temple leap with a 60% chance to shatter DEF by 20% (CD 2)."
  ),
  guardian_fury: mk(
    "guardian_fury", "Guardian Fury", "ADVANCED", "PYRO", "SINGLE_ENEMY", 2.25,
    { type: "DEF_DOWN", value: 0.25, turns: 2, chance: 0.8 },
    "Unleashes ancient temple wrath on a target, lowering DEF by 25% for 2 turns (CD 4)."
  ),

  // --- VERDANT SKILLS ---
  pollen_gust: mk(
    "pollen_gust", "Pollen Gust", "BASIC", "VERDANT", "SINGLE_ENEMY", 0.95, null,
    "Slices with razor-sharp wing scales (+1 Energy)."
  ),
  nectar_veil: mk(
    "nectar_veil", "Nectar Veil", "MEDIUM", "VERDANT", "SINGLE_ALLY", 0.9,
    { type: "REGEN", value: 0.1, turns: 2, chance: 1.0 },
    "Envelops a wounded ally in healing pollen and grants 10% HP regen (CD 2)."
  ),
  verdant_sanctuary: mk(
    "verdant_sanctuary", "Verdant Sanctuary", "ADVANCED", "VERDANT", "ALL_ALLIES", 1.05,
    { type: "REGEN", value: 0.1, turns: 2, chance: 1.0 },
    "Heals all 4 allies based on ATK and grants 10% HP regeneration for 2 turns (CD 4)."
  ),

  briar_lash: mk(
    "briar_lash", "Briar Lash", "BASIC", "VERDANT", "SINGLE_ENEMY", 1.0,
    { type: "POISON", value: 0.08, turns: 1, chance: 0.35 },
    "Whips with thorny vines with a 35% chance to Poison (+1 Energy)."
  ),
  razor_thicket: mk(
    "razor_thicket", "Razor Thicket", "MEDIUM", "VERDANT", "SINGLE_ENEMY", 1.45,
    { type: "POISON", value: 0.11, turns: 2, chance: 0.6 },
    "Impales a target in thorny brambles, 60% chance to Poison for 2 turns (CD 2)."
  ),
  overgrowth_maul: mk(
    "overgrowth_maul", "Overgrowth Maul", "ADVANCED", "VERDANT", "SINGLE_ENEMY", 2.1,
    { type: "POISON", value: 0.14, turns: 2, chance: 0.9 },
    "Savagely rends a foe, inflicting heavy Poison damage over 2 turns (CD 4)."
  ),

  verdant_bolt: mk(
    "verdant_bolt", "Verdant Bolt", "BASIC", "VERDANT", "SINGLE_ENEMY", 1.0, null,
    "Fires a concentrated emerald nature beam (+1 Energy)."
  ),
  canopy_blessing: mk(
    "canopy_blessing", "Canopy Blessing", "MEDIUM", "VERDANT", "SINGLE_ALLY", 0.85,
    { type: "ATK_UP", value: 0.18, turns: 2, chance: 1.0 },
    "Heals an ally and channels elderwood power for +18% ATK over 2 turns (CD 2)."
  ),
  elderwood_bloom: mk(
    "elderwood_bloom", "Elderwood Bloom", "ADVANCED", "VERDANT", "ALL_ALLIES", 1.15,
    { type: "ATK_UP", value: 0.2, turns: 2, chance: 1.0 },
    "Heals all 4 allies and empowers the squad with +20% ATK for 2 turns (CD 4)."
  ),

  boulder_slam: mk(
    "boulder_slam", "Boulder Slam", "BASIC", "VERDANT", "SINGLE_ENEMY", 1.0, null,
    "Crushes an enemy with mossy stone fists (+1 Energy)."
  ),
  tremor_stomp: mk(
    "tremor_stomp", "Tremor Stomp", "MEDIUM", "VERDANT", "ALL_ENEMIES", 1.1,
    { type: "SPD_DOWN", value: 0.15, turns: 2, chance: 0.55 },
    "Shakes the arena floor beneath all 4 enemies, 55% chance to slow SPD (CD 2)."
  ),
  earthen_aegis: mk(
    "earthen_aegis", "Earthen Aegis", "ADVANCED", "VERDANT", "ALL_ENEMIES", 1.35,
    { type: "SPD_DOWN", value: 0.2, turns: 2, chance: 0.8 },
    "Shatters the arena floor beneath all 4 enemies, slowing SPD by 20% (CD 4)."
  ),

  gale_feather: mk(
    "gale_feather", "Gale Feather", "BASIC", "VERDANT", "SINGLE_ENEMY", 1.0,
    { type: "POISON", value: 0.08, turns: 1, chance: 0.3 },
    "Launches razor-edged forest plumes with a 30% chance to Poison (+1 Energy)."
  ),
  sporeshot_volley: mk(
    "sporeshot_volley", "Sporeshot Volley", "MEDIUM", "VERDANT", "ALL_ENEMIES", 1.12,
    { type: "POISON", value: 0.09, turns: 2, chance: 0.5 },
    "Fires toxic emerald plumes over all 4 enemies, 50% chance to Poison (CD 2)."
  ),
  canopy_tempest: mk(
    "canopy_tempest", "Canopy Tempest", "ADVANCED", "VERDANT", "ALL_ENEMIES", 1.4,
    { type: "POISON", value: 0.1, turns: 2, chance: 0.75 },
    "Whips up a storm of thorn-laced leaves across all 4 enemies (CD 4)."
  ),

  monolith_crush: mk(
    "monolith_crush", "Monolith Crush", "BASIC", "VERDANT", "SINGLE_ENEMY", 0.95, null,
    "Slams down a rune-carved granite arm (+1 Energy)."
  ),
  granite_pulse: mk(
    "granite_pulse", "Granite Pulse", "MEDIUM", "VERDANT", "SINGLE_ALLY", 0.8,
    { type: "REGEN", value: 0.12, turns: 2, chance: 1.0 },
    "Emits an earthen rune wave to heal a wounded ally and grant 12% regen (CD 2)."
  ),
  runic_bulwark: mk(
    "runic_bulwark", "Runic Bulwark", "ADVANCED", "VERDANT", "ALL_ALLIES", 0.8,
    { type: "REGEN", value: 0.14, turns: 2, chance: 1.0 },
    "Pulses emerald stone runes to heal all 4 allies and grant 14% HP regeneration (CD 4)."
  ),

  // --- MYTHIC RAID / CHAMPION SKILLS (Vajraketu, Nidhira, Vanaheimr Stag, Agnirok) ---
  vajra_arc: mk(
    "vajra_arc", "Vajra Arc", "BASIC", "TIDE", "SINGLE_ENEMY", 1.02, null,
    "Strikes a target with crackling monsoon lightning (+1 Energy)."
  ),
  stormbanner_lance: mk(
    "stormbanner_lance", "Stormbanner Lance", "MEDIUM", "TIDE", "SINGLE_ENEMY", 1.48,
    { type: "DEF_DOWN", value: 0.2, turns: 2, chance: 0.7 },
    "Hurls a thunder-forged spear with a 70% chance to shred DEF by 20% (CD 2)."
  ),
  thunder_cataclysm: mk(
    "thunder_cataclysm", "Thunder Cataclysm", "ADVANCED", "TIDE", "ALL_ENEMIES", 1.48,
    { type: "SPD_DOWN", value: 0.22, turns: 2, chance: 0.8 },
    "Calls tempest lightning down on all 4 foes, slowing SPD by 22% (CD 4)."
  ),

  abyss_fang: mk(
    "abyss_fang", "Abyss Fang", "BASIC", "TIDE", "SINGLE_ENEMY", 0.98,
    { type: "POISON", value: 0.07, turns: 2, chance: 0.45 },
    "Bites with deep-vault venom, 45% chance to inflict Poison (+1 Energy)."
  ),
  serpent_undertow: mk(
    "serpent_undertow", "Serpent Undertow", "MEDIUM", "TIDE", "SINGLE_ENEMY", 1.42,
    { type: "SPD_DOWN", value: 0.2, turns: 2, chance: 0.75 },
    "Coils a foe in abyssal drag, 75% chance to slow SPD by 20% (CD 2)."
  ),
  sunken_vortex: mk(
    "sunken_vortex", "Sunken Vortex", "ADVANCED", "TIDE", "ALL_ENEMIES", 1.42,
    { type: "POISON", value: 0.1, turns: 2, chance: 0.8 },
    "Engulfs all 4 enemies in toxic jewel-waters, inflicting heavy Poison (CD 4)."
  ),

  antler_charge: mk(
    "antler_charge", "Antler Charge", "BASIC", "VERDANT", "SINGLE_ENEMY", 0.98,
    { type: "DEF_DOWN", value: 0.12, turns: 1, chance: 0.4 },
    "Rams forward with runic antlers, 40% chance to crack DEF (+1 Energy)."
  ),
  grove_renewal: mk(
    "grove_renewal", "Grove Renewal", "MEDIUM", "VERDANT", "SINGLE_ALLY", 0.92,
    { type: "REGEN", value: 0.12, turns: 2, chance: 1.0 },
    "Channels worldtree sap to heal the most wounded ally and grant 12% Regen (CD 2)."
  ),
  worldtree_aegis: mk(
    "worldtree_aegis", "Worldtree Aegis", "ADVANCED", "VERDANT", "ALL_ALLIES", 0.95,
    { type: "ATK_UP", value: 0.22, turns: 2, chance: 1.0 },
    "Restores HP to all 4 allies and blesses the squad with +22% ATK for 2 turns (CD 4)."
  ),

  cinder_maul: mk(
    "cinder_maul", "Cinder Maul", "BASIC", "PYRO", "SINGLE_ENEMY", 1.02,
    { type: "BURN", value: 0.06, turns: 2, chance: 0.4 },
    "Crushes a foe with magma-plated gauntlets, 40% chance to Burn (+1 Energy)."
  ),
  pyroclast_slam: mk(
    "pyroclast_slam", "Pyroclast Slam", "MEDIUM", "PYRO", "SINGLE_ENEMY", 1.5,
    { type: "BURN", value: 0.08, turns: 2, chance: 0.7 },
    "Shatters the earth beneath a target, 70% chance to inflict Burn (CD 2)."
  ),
  ragnarok_flare: mk(
    "ragnarok_flare", "Ragnarok Flare", "ADVANCED", "PYRO", "ALL_ENEMIES", 1.46,
    { type: "BURN", value: 0.1, turns: 2, chance: 0.85 },
    "Erupts a caldera nova across all 4 enemies with an 85% Burn chance (CD 4)."
  ),

  // --- BOLLYWOOD MYTHIC OVERLORD SKILLS (Mogambo Rex, Kokila Matriarch, Gabbar Fiend, Shakaal Dread) ---
  skull_scepter_bolt: mk(
    "skull_scepter_bolt", "Skull Scepter Bolt", "BASIC", "PYRO", "SINGLE_ENEMY", 1.06, null,
    "Fires a gilded crimson bolt from the skull scepter (+1 Energy)."
  ),
  golden_tyrant_decree: mk(
    "golden_tyrant_decree", "Golden Tyrant Decree", "MEDIUM", "PYRO", "SINGLE_ENEMY", 1.52,
    { type: "DEF_DOWN", value: 0.22, turns: 2, chance: 0.75 },
    "Commands volcanic wyvern flames onto a target, 75% chance to cut DEF by 22% (CD 2)."
  ),
  mogambo_khush_nova: mk(
    "mogambo_khush_nova", "Mogambo Khush Nova", "ADVANCED", "PYRO", "ALL_ENEMIES", 1.54,
    { type: "BURN", value: 0.12, turns: 2, chance: 0.85 },
    "Unleashes a theatrical golden-skull firestorm over all 4 enemies with 85% Burn chance (CD 4)."
  ),

  iron_key_lash: mk(
    "iron_key_lash", "Iron Key Lash", "BASIC", "VERDANT", "SINGLE_ENEMY", 1.0,
    { type: "SPD_DOWN", value: 0.14, turns: 1, chance: 0.45 },
    "Whips an enemy with heavy vault keys, 45% chance to slow SPD (+1 Energy)."
  ),
  matriarch_scold: mk(
    "matriarch_scold", "Matriarch Scold", "MEDIUM", "VERDANT", "SINGLE_ALLY", 0.94,
    { type: "ATK_UP", value: 0.2, turns: 2, chance: 1.0 },
    "Restores an ally's resolve with thunderous discipline, granting +20% ATK for 2 turns (CD 2)."
  ),
  rasoda_thunder_edict: mk(
    "rasoda_thunder_edict", "Rasoda Thunder Edict", "ADVANCED", "VERDANT", "ALL_ALLIES", 1.02,
    { type: "REGEN", value: 0.14, turns: 2, chance: 1.0 },
    "Slams the lightning-spiked mace to heal all 4 allies and grant 14% HP Regen for 2 turns (CD 4)."
  ),

  bandit_buckshot: mk(
    "bandit_buckshot", "Bandit Buckshot", "BASIC", "PYRO", "SINGLE_ENEMY", 1.04,
    { type: "BURN", value: 0.08, turns: 1, chance: 0.4 },
    "Blasts a foe with an arcane flintlock blunderbuss, 40% chance to Burn (+1 Energy)."
  ),
  canyon_howl: mk(
    "canyon_howl", "Canyon Howl", "MEDIUM", "PYRO", "ALL_ENEMIES", 1.18,
    { type: "DEF_DOWN", value: 0.18, turns: 2, chance: 0.65 },
    "Lets out a manic warlord roar across all 4 enemies, 65% chance to lower DEF by 18% (CD 2)."
  ),
  kitne_aadmi_barrage: mk(
    "kitne_aadmi_barrage", "Kitne Aadmi Barrage", "ADVANCED", "PYRO", "ALL_ENEMIES", 1.48,
    { type: "SPD_DOWN", value: 0.22, turns: 2, chance: 0.8 },
    "Rains explosive outlaw volleys over all 4 enemies, slowing SPD by 22% (CD 4)."
  ),

  twin_venom_slash: mk(
    "twin_venom_slash", "Twin Venom Slash", "BASIC", "TIDE", "SINGLE_ENEMY", 1.06,
    { type: "POISON", value: 0.08, turns: 2, chance: 0.45 },
    "Strikes with emerald and amethyst daggers, 45% chance to Poison (+1 Energy)."
  ),
  obsidian_ambush: mk(
    "obsidian_ambush", "Obsidian Ambush", "MEDIUM", "TIDE", "SINGLE_ENEMY", 1.56,
    { type: "DEF_DOWN", value: 0.2, turns: 2, chance: 0.7 },
    "Swoops from the shadows to pierce armor, 70% chance to lower DEF by 20% (CD 2)."
  ),
  crimson_trap_execution: mk(
    "crimson_trap_execution", "Crimson Trap Execution", "ADVANCED", "TIDE", "SINGLE_ENEMY", 2.38,
    { type: "POISON", value: 0.15, turns: 2, chance: 0.95 },
    "Springs a ruthless dual-dagger trap for massive burst and heavy Poison (CD 4)."
  ),
});

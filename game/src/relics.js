// Every relic in Cinder Pact. A relic is a passive rule combat.js and main.js read by id.
//   trigger: when its rule runs — combatStart | turnStart | turnOne | onKill | burnTick | afterCombat
export const RELIC_DEFS = {
  'cinder-charm': {
    name: 'Cinder Charm', trigger: 'combatStart',
    text: 'Start each combat with 5 Block.',
    flavor: 'Warm to the touch, even in the dark.',
  },
  'whetstone': {
    name: 'Whetstone', trigger: 'onAttack',
    text: 'Your first attack each combat deals +4 damage.',
    flavor: 'Every edge in the Deep was honed on one of these.',
  },
  'lantern-echoes': {
    name: 'Lantern of Echoes', trigger: 'turnOne',
    text: 'Draw 1 extra card on the first turn of each combat.',
    flavor: 'It burns with the light of runs long finished.',
  },
  'ashen-coin': {
    name: 'Ashen Coin', trigger: 'gold',
    text: 'Gain 60 gold now. Combat pays +25% gold.',
    flavor: 'Stamped with a face no one remembers.',
  },
  'smoldering-heart': {
    name: 'Smoldering Heart', trigger: 'burnTick',
    text: 'When an enemy takes Burn damage, heal 1 HP.',
    flavor: 'It beats once for every ember it has eaten.',
  },
  'iron-flask': {
    name: 'Iron Flask', trigger: 'combatStart',
    text: 'Start each combat with 2 Might.',
    flavor: 'A draught of liquid courage, bottled in iron.',
  },
  'pocket-bellows': {
    name: 'Pocket Bellows', trigger: 'turnOne',
    text: 'Gain 1 Energy on the first turn of each combat.',
    flavor: 'A small puff, right when the fire needs it.',
  },
  'ember-locket': {
    name: 'Ember Locket', trigger: 'afterCombat',
    text: 'Heal 4 HP after each combat.',
    flavor: 'A portrait inside, too soot-black to see.',
  },
  'warden-shard': {
    name: 'Shard of the Warden', trigger: 'combatStart',
    text: 'Raise your max HP by 8 and heal 8. Start each combat with 8 Block.',
    flavor: 'A cold splinter of the thing that guards the Deep.',
  },
};

export const ALL_RELIC_IDS = Object.keys(RELIC_DEFS);

/** Relics the treasure and elite pools draw from. */
export const TREASURE_RELIC_IDS = [
  'cinder-charm', 'whetstone', 'lantern-echoes', 'smoldering-heart',
  'iron-flask', 'pocket-bellows', 'ember-locket', 'warden-shard',
];

/** Does the run already hold this relic? */
export function hasRelic(relics, id) {
  return relics.includes(id);
}

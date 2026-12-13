// Every card in Cinder Pact. A card is data: its effect runs through combat.js, which
// reads these fields, so a card never carries code of its own.
//   type: attack | skill | power
//   cost: energy to play it
//   target: none | enemy | allEnemies
//   effect: the key combat.js switches on
//   amount / amount2 / upAmount / upAmount2: numbers, upgraded where the up* field exists
//   exhaust: the card leaves the combat when played
export const CARD_DEFS = {
  'ember-cut': {
    name: 'Ember Cut', cost: 1, type: 'attack', target: 'enemy', effect: 'damage',
    amount: 6, upAmount: 9, text: 'Deal 6 damage.', upText: 'Deal 9 damage.',
  },
  'twin-sparks': {
    name: 'Twin Sparks', cost: 1, type: 'attack', target: 'enemy', effect: 'damageTwice',
    amount: 3, upAmount: 4, text: 'Deal 3 damage twice.', upText: 'Deal 4 damage twice.',
  },
  'wildfire': {
    name: 'Wildfire', cost: 2, type: 'attack', target: 'enemy', effect: 'damageBurn',
    amount: 8, upAmount: 11, amount2: 2, upAmount2: 3,
    text: 'Deal 8 damage. Apply 2 Burn.', upText: 'Deal 11 damage. Apply 3 Burn.',
  },
  'cinder-crash': {
    name: 'Cinder Crash', cost: 2, type: 'attack', target: 'enemy', effect: 'damage',
    amount: 13, upAmount: 17, text: 'Deal 13 damage.', upText: 'Deal 17 damage.',
  },
  'backdraft': {
    name: 'Backdraft', cost: 1, type: 'attack', target: 'enemy', effect: 'damagePerBurn',
    amount: 4, upAmount: 6, amount2: 3, upAmount2: 4,
    text: 'Deal 4 damage, +3 for each Burn on the enemy.', upText: 'Deal 6 damage, +4 for each Burn on the enemy.',
  },
  'sweeping-flame': {
    name: 'Sweeping Flame', cost: 1, type: 'attack', target: 'allEnemies', effect: 'damageAll',
    amount: 4, upAmount: 6, text: 'Deal 4 damage to ALL enemies.', upText: 'Deal 6 damage to ALL enemies.',
  },
  'puncture': {
    name: 'Puncture', cost: 0, type: 'attack', target: 'enemy', effect: 'damageExpose',
    amount: 3, upAmount: 5, text: 'Deal 3 damage. Apply Exposed.', upText: 'Deal 5 damage. Apply Exposed.',
  },
  'cinder-fang': {
    name: 'Cinder Fang', cost: 1, type: 'attack', target: 'enemy', effect: 'damageDrawOnKill',
    amount: 7, upAmount: 9, text: 'Deal 7 damage. If it kills, draw 1 card.', upText: 'Deal 9 damage. If it kills, draw 1 card.',
  },
  'guard-stance': {
    name: 'Guard Stance', cost: 1, type: 'skill', target: 'none', effect: 'block',
    amount: 5, upAmount: 8, text: 'Gain 5 Block.', upText: 'Gain 8 Block.',
  },
  'stonewall': {
    name: 'Stonewall', cost: 2, type: 'skill', target: 'none', effect: 'block',
    amount: 10, upAmount: 14, text: 'Gain 10 Block.', upText: 'Gain 14 Block.',
  },
  'kindle': {
    name: 'Kindle', cost: 1, type: 'skill', target: 'enemy', effect: 'burn',
    amount: 3, upAmount: 4, text: 'Apply 3 Burn.', upText: 'Apply 4 Burn.',
  },
  'stoke': {
    name: 'Stoke', cost: 1, type: 'skill', target: 'none', effect: 'draw',
    amount: 2, upAmount: 3, text: 'Draw 2 cards.', upText: 'Draw 3 cards.',
  },
  'ember-ward': {
    name: 'Ember Ward', cost: 1, type: 'skill', target: 'none', effect: 'blockPerBurn',
    amount: 4, upAmount: 6, text: 'Gain 4 Block, +1 for each Burn on all enemies.', upText: 'Gain 6 Block, +1 for each Burn on all enemies.',
  },
  'second-wind': {
    name: 'Second Wind', cost: 0, type: 'skill', target: 'none', effect: 'energy', exhaust: true,
    amount: 1, upAmount: 2, text: 'Gain 1 Energy. Exhaust.', upText: 'Gain 2 Energy. Exhaust.',
  },
  'ash-veil': {
    name: 'Ash Veil', cost: 1, type: 'skill', target: 'none', effect: 'blockDouseAll',
    amount: 6, upAmount: 9, text: 'Gain 6 Block. Apply Doused to ALL enemies.', upText: 'Gain 9 Block. Apply Doused to ALL enemies.',
  },
  'pact-blood': {
    name: 'Pact of Blood', cost: 0, type: 'skill', target: 'none', effect: 'bloodEnergy', exhaust: true,
    amount: 3, upAmount: 2, amount2: 2, upAmount2: 2,
    text: 'Lose 3 HP. Gain 2 Energy. Exhaust.', upText: 'Lose 2 HP. Gain 2 Energy. Exhaust.',
  },
  'salvage': {
    name: 'Salvage', cost: 1, type: 'skill', target: 'none', effect: 'salvage',
    amount: 1, upAmount: 2, text: 'Return 1 card from your discard pile to your hand.', upText: 'Return 2 cards from your discard pile to your hand.',
  },
  'pyre-heart': {
    name: 'Pyre Heart', cost: 2, type: 'power', target: 'none', effect: 'powerPyre',
    amount: 1, upAmount: 2, text: 'At the start of your turn, apply 1 Burn to ALL enemies.', upText: 'At the start of your turn, apply 2 Burn to ALL enemies.',
  },
  'forge-might': {
    name: 'Forge Might', cost: 1, type: 'power', target: 'none', effect: 'powerMight',
    amount: 2, upAmount: 3, text: 'Gain 2 Might.', upText: 'Gain 3 Might.',
  },
  'kindled-focus': {
    name: 'Kindled Focus', cost: 1, type: 'power', target: 'none', effect: 'powerFocus',
    amount: 1, upAmount: 1, text: 'Draw 1 extra card each turn.', upText: 'Draw 1 extra card each turn. At the start of your turn, gain 4 Block.',
  },
  'ember-aegis': {
    name: 'Ember Aegis', cost: 2, type: 'power', target: 'none', effect: 'powerAegis',
    amount: 6, upAmount: 9, text: 'At the start of your turn, gain 6 Block.', upText: 'At the start of your turn, gain 9 Block.',
  },
  'spark-siphon': {
    name: 'Spark Siphon', cost: 1, type: 'power', target: 'none', effect: 'powerSiphon',
    amount: 1, upAmount: 2, text: 'When an enemy takes Burn damage, gain 1 Block.', upText: 'When an enemy takes Burn damage, gain 2 Block.',
  },
  'cinder-storm': {
    name: 'Cinder Storm', cost: 2, type: 'power', target: 'none', effect: 'powerStorm',
    amount: 3, upAmount: 5, amount2: 1, upAmount2: 2,
    text: 'At the start of combat, deal 3 damage and apply 1 Burn to ALL enemies.', upText: 'At the start of combat, deal 5 damage and apply 2 Burn to ALL enemies.',
  },
  'smolder': {
    name: 'Smolder', cost: 1, type: 'power', target: 'none', effect: 'powerSmolder',
    amount: 2, upAmount: 3, text: 'Burn deals +2 damage when it ticks.', upText: 'Burn deals +3 damage when it ticks.',
  },
};

/** All card ids, for rewards and shops. */
export const ALL_CARD_IDS = Object.keys(CARD_DEFS);

/** A fresh card instance as it sits in a deck. */
export function newCard(id) {
  return { id, up: false };
}

/** The numbers of a card instance (upgraded where it is upgraded). */
export function cardNumbers(card) {
  const def = CARD_DEFS[card.id];
  return {
    amount: card.up && def.upAmount !== undefined ? def.upAmount : def.amount,
    amount2: card.up && def.upAmount2 !== undefined ? def.upAmount2 : def.amount2,
  };
}

/** The rules text of a card instance. */
export function cardText(card) {
  const def = CARD_DEFS[card.id];
  return card.up && def.upText ? def.upText : def.text;
}

/** The display name of a card instance (a + marks an upgraded card). */
export function cardName(card) {
  const def = CARD_DEFS[card.id];
  return card.up ? `${def.name}+` : def.name;
}

/** The starting deck: 10 cards that teach the loop (hit, block, burn, draw). */
export function startingDeck() {
  return [
    newCard('ember-cut'), newCard('ember-cut'), newCard('ember-cut'), newCard('ember-cut'),
    newCard('guard-stance'), newCard('guard-stance'), newCard('guard-stance'),
    newCard('kindle'), newCard('kindle'), newCard('stoke'),
  ];
}

/** Three different reward cards, weighted toward what the deck lacks. */
export function rewardChoices(deck, rng) {
  const have = new Set(deck.map((c) => c.id));
  const fresh = ALL_CARD_IDS.filter((id) => !have.has(id));
  const pool = fresh.length >= 3 ? fresh : ALL_CARD_IDS;
  const ids = [];
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const t = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = t;
  }
  for (const id of shuffled) {
    if (ids.length >= 3) break;
    if (!ids.includes(id)) ids.push(id);
  }
  return ids.map(newCard);
}

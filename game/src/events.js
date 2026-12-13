// The events and the shop: the rooms that are not a fight.
// An event: { id, title, text, choices: [{ label, detail, apply(G) }] }.
// apply() returns a short line for the log; it mutates the run state directly.
import { pick, pickMany } from './random.js';
import { ALL_CARD_IDS, newCard } from './cards.js';
import { TREASURE_RELIC_IDS } from './relics.js';

export const EVENTS = [
  {
    id: 'tinker',
    title: 'The Wandering Tinker',
    text: 'A soot-covered tinker offers to hone one of your cards — for a price. Her whetstone hums like a hive.',
    choices: [
      {
        label: 'Hone a card — 30 gold',
        detail: 'Upgrade a random card in your deck.',
        can: (G) => G.gold >= 30 && G.deck.some((c) => !c.up),
        apply: (G) => {
          G.gold -= 30;
          const ups = G.deck.filter((c) => !c.up);
          const card = pick(ups, G.rng);
          card.up = true;
          return `The tinker hones a card. It gleams.`;
        },
      },
      {
        label: 'Trade stories',
        detail: 'Heal 6 HP. The road feels shorter.',
        can: () => true,
        apply: (G) => {
          G.hp = Math.min(G.maxHp, G.hp + 6);
          return 'You trade stories by the fire. +6 HP.';
        },
      },
      { label: 'Walk on', detail: 'Leave without a word.', can: () => true, apply: () => 'You walk on.' },
    ],
  },
  {
    id: 'shrine',
    title: 'Ashen Shrine',
    text: 'A small shrine of cold ash. Someone left an offering bowl — and something glints beneath the soot.',
    choices: [
      {
        label: 'Dig for the glint — lose 6 HP',
        detail: 'The ash bites. Gain a random relic.',
        can: (G) => G.hp > 6,
        apply: (G) => {
          G.hp -= 6;
          const pool = TREASURE_RELIC_IDS.filter((id) => !G.relics.includes(id));
          if (pool.length === 0) { G.gold += 40; return 'Nothing but an old coin. +40 gold.'; }
          const id = pick(pool, G.rng);
          G.relics.push(id);
          return `Beneath the ash: a relic.`;
        },
      },
      {
        label: 'Pray at the shrine',
        detail: 'Heal 10 HP.',
        can: () => true,
        apply: (G) => {
          G.hp = Math.min(G.maxHp, G.hp + 10);
          return 'The ash settles. +10 HP.';
        },
      },
      { label: 'Walk on', detail: 'Some doors stay shut.', can: () => true, apply: () => 'You walk on.' },
    ],
  },
  {
    id: 'coal-cart',
    title: 'The Overturned Coal Cart',
    text: 'A cart lies on its side, coal spilled across the path. Its owner is nowhere — but a strongbox sits, locked, under the seat.',
    choices: [
      {
        label: 'Pry the strongbox open',
        detail: 'Gain 50 gold.',
        can: () => true,
        apply: (G) => { G.gold += 50; return 'The strongbox gives up 50 gold.'; },
      },
      {
        label: 'Take the loose coal',
        detail: 'Gain a random card.',
        can: () => true,
        apply: (G) => {
          const id = pick(ALL_CARD_IDS, G.rng);
          G.deck.push(newCard(id));
          return 'The coal hides a card, warm as a coal itself.';
        },
      },
      { label: 'Walk on', detail: 'Not yours to take.', can: () => true, apply: () => 'You walk on.' },
    ],
  },
  {
    id: 'ember-well',
    title: 'The Ember Well',
    text: 'A well glows from below, its water lit by embers that never go out. Steam rises in slow ribbons.',
    choices: [
      {
        label: 'Drink deep',
        detail: 'Heal 14 HP.',
        can: () => true,
        apply: (G) => {
          G.hp = Math.min(G.maxHp, G.hp + 14);
          return 'The water tastes of smoke and honey. +14 HP.';
        },
      },
      {
        label: 'Bottle the embers',
        detail: 'Gain the Pocket Bellows relic, or 40 gold if you hold it.',
        can: () => true,
        apply: (G) => {
          if (G.relics.includes('pocket-bellows')) { G.gold += 40; return 'You already carry bellows. The well pays 40 gold instead.'; }
          G.relics.push('pocket-bellows');
          return 'You bottle the embers: Pocket Bellows.';
        },
      },
      { label: 'Walk on', detail: 'The glow fades behind you.', can: () => true, apply: () => 'You walk on.' },
    ],
  },
];

/** Pick a random event for an event node. */
export function pickEvent(rng) {
  return pick(EVENTS, rng);
}

/** Stock a shop: 5 cards, 2 relics, and a removal service. */
export function stockShop(G) {
  const cardIds = pickMany(ALL_CARD_IDS, 5, G.rng);
  const cards = cardIds.map((id) => ({ id, price: 40 + Math.floor(G.rng() * 35) }));
  const relicPool = TREASURE_RELIC_IDS.filter((id) => !G.relics.includes(id));
  const relicIds = pickMany(relicPool, Math.min(2, relicPool.length), G.rng);
  const relics = relicIds.map((id) => ({ id, price: 120 + Math.floor(G.rng() * 45) }));
  return { cards, relics, removalPrice: 75 };
}

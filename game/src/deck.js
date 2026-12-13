// The piles of a combat: draw, hand, discard, exhaust. Pure operations on combat state.
import { shuffle } from './random.js';

/** A fresh set of piles from the run deck, shuffled with the combat seed. */
export function newPiles(deck, rng) {
  return { draw: shuffle(deck, rng), hand: [], discard: [], exhaust: [] };
}

/** Draw `n` cards into the hand, reshuffling the discard pile when the draw pile runs out. */
export function drawCards(combat, n, log) {
  for (let i = 0; i < n; i += 1) {
    if (combat.piles.draw.length === 0) {
      if (combat.piles.discard.length === 0) return;
      combat.piles.draw = shuffle(combat.piles.discard, combat.rng);
      combat.piles.discard = [];
      log('The discard pile shuffles back into the draw pile.');
    }
    combat.piles.hand.push(combat.piles.draw.pop());
  }
}

/** Move a card from the hand to the discard pile (or the exhaust pile, when it exhausts). */
export function spendCard(combat, handIndex, exhaust) {
  const card = combat.piles.hand.splice(handIndex, 1)[0];
  if (exhaust) combat.piles.exhaust.push(card);
  else combat.piles.discard.push(card);
  return card;
}

/** End of turn: everything left in the hand is discarded. */
export function discardHand(combat) {
  while (combat.piles.hand.length > 0) {
    combat.piles.discard.push(combat.piles.hand.pop());
  }
}

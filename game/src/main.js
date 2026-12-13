// Cinder Pact: bootstrap, game flow (run, nodes, rewards) and input.
// The state G is one object; render(G) redraws the screen after every change.
import { CARD_DEFS, newCard, rewardChoices, startingDeck } from './cards.js';
import { endPlayerTurn, playCard, startCombat } from './combat.js';
import { buildMap, combatEnemiesFor, completeNode, eliteEnemyFor } from './map.js';
import { pickEvent, stockShop } from './events.js';
import { TREASURE_RELIC_IDS } from './relics.js';
import { mulberry32, pick } from './random.js';
import { render } from './render.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const START_HP = 70;
const START_GOLD = 50;

/** A fresh run from a seed. */
function startRun(G, seed) {
  const rng = mulberry32(seed);
  G.rng = rng;
  G.hp = START_HP;
  G.maxHp = START_HP;
  G.gold = START_GOLD;
  G.deck = startingDeck();
  G.relics = [];
  G.map = buildMap(rng);
  G.floor = 1;
  G.kills = 0;
  G.combat = null;
  G.reward = null;
  G.shop = null;
  G.event = null;
  G.treasureRelic = null;
  G.currentNodeId = null;
  G.modal = null;
  G.modalCards = [];
  G.targeting = null;
  G.restPick = null;
  G.shopPick = null;
  G.eventResult = null;
  G.settled = false;
  G.screen = 'map';
}

/** Leave the current node behind: mark it done, open the road on, back to the map. */
function leaveNode(G) {
  if (G.currentNodeId !== null) {
    completeNode(G.map, G.currentNodeId);
    G.currentNodeId = null;
    G.floor += 1;
  }
  G.restPick = null;
  G.shopPick = null;
  G.eventResult = null;
  G.screen = 'map';
}

/** Enter a map node. */
function enterNode(G, nodeId) {
  const node = G.map.nodes.find((n) => n.id === nodeId);
  if (!node || !node.available) return;
  G.currentNodeId = nodeId;
  G.targeting = null;
  if (node.kind === 'combat') {
    startCombat(G, combatEnemiesFor(node.col, G.rng), false);
    G.screen = 'combat';
  } else if (node.kind === 'elite') {
    startCombat(G, [eliteEnemyFor(G.rng)], true);
    G.screen = 'combat';
  } else if (node.kind === 'boss') {
    startCombat(G, ['hollow-warden'], true);
    G.screen = 'combat';
  } else if (node.kind === 'rest') {
    G.screen = 'rest';
  } else if (node.kind === 'treasure') {
    const pool = TREASURE_RELIC_IDS.filter((id) => !G.relics.includes(id));
    G.treasureRelic = pool.length > 0 ? pick(pool, G.rng) : 'ashen-coin';
    G.screen = 'treasure';
  } else if (node.kind === 'event') {
    G.event = pickEvent(G.rng);
    G.screen = 'event';
  } else if (node.kind === 'shop') {
    G.shop = stockShop(G);
    G.screen = 'shop';
  }
  render(G);
}

/** Settle a finished combat: win pays gold and a card reward (a relic for elites),
 *  the boss ends the run in victory, a loss ends it in defeat. */
function settleCombat(G) {
  const combat = G.combat;
  if (!combat || !combat.over || G.settled) return;
  G.settled = true;
  if (!combat.won) {
    G.screen = 'defeat';
    sfx.lose();
    render(G);
    return;
  }
  const node = G.map.nodes.find((n) => n.id === G.currentNodeId);
  if (node && node.kind === 'boss') {
    leaveNode(G);
    G.screen = 'victory';
    sfx.win();
    render(G);
    return;
  }
  let relic = null;
  if (combat.elite) {
    const pool = TREASURE_RELIC_IDS.filter((id) => !G.relics.includes(id));
    if (pool.length > 0) {
      relic = pick(pool, G.rng);
      G.relics.push(relic);
    }
  }
  G.reward = {
    gold: combat.goldEarned || 0,
    choices: rewardChoices(G.deck, G.rng),
    relic,
  };
  sfx.coin();
  G.screen = 'reward';
  render(G);
}

/** Take reward card `index` (0-2), or -1 to skip, then walk on. */
function pickReward(G, index) {
  if (index >= 0 && G.reward.choices[index]) G.deck.push(G.reward.choices[index]);
  G.reward = null;
  leaveNode(G);
  render(G);
}

function restHeal(G) {
  const heal = Math.floor(G.maxHp * 0.3);
  G.hp = Math.min(G.maxHp, G.hp + heal);
  sfx.heal();
  leaveNode(G);
  render(G);
}

function eventChoose(G, index) {
  const choice = G.event.choices[index];
  if (!choice || !choice.can(G)) return;
  G.eventResult = choice.apply(G);
  render(G);
}

function eventLeave(G) {
  G.event = null;
  leaveNode(G);
  render(G);
}

function shopLeave(G) {
  G.shop = null;
  leaveNode(G);
  render(G);
}

function treasureTake(G) {
  if (G.treasureRelic && !G.relics.includes(G.treasureRelic)) G.relics.push(G.treasureRelic);
  G.treasureRelic = null;
  sfx.coin();
  leaveNode(G);
  render(G);
}

/** The flow functions the screenshot stager drives. */
const flow = {
  startRun: (G, seed) => { startRun(G, seed); render(G); },
  enterNode,
  settleCombat,
  pickReward,
  restHeal,
  eventChoose,
  eventLeave,
  shopLeave,
  treasureTake,
};

/** After a card play or an end turn, settle a finished combat (after a beat, so the
 *  last hit is seen). */
function maybeSettle(G) {
  const combat = G.combat;
  if (!combat || !combat.over) return;
  if (G.settled) return;
  setTimeout(() => settleCombat(G), 700);
}

/** All clicks go through here, by data-action. */
function onClick(G, event) {
  const el = event.target.closest('[data-action]');
  if (!el) {
    if (G.targeting !== null) { G.targeting = null; render(G); }
    return;
  }
  const action = el.dataset.action;
  const index = el.dataset.index !== undefined ? Number(el.dataset.index) : -1;
  ensureAudio();
  const combat = G.combat;
  switch (action) {
    case 'start-run':
      startRun(G, (Date.now() % 2147483647) || 1);
      sfx.turn();
      render(G);
      break;
    case 'play-again':
      G.screen = 'title';
      render(G);
      break;
    case 'play-card': {
      if (!combat || combat.over) break;
      const card = combat.piles.hand[index];
      if (!card) break;
      const def = CARD_DEFS[card.id];
      if (combat.energy < def.cost) { combat.log.push('Not enough energy.'); render(G); break; }
      if (def.target === 'enemy') {
        const living = combat.enemies.filter((e) => !e.dead);
        if (living.length === 1) {
          if (playCard(G, index, living[0].slot)) { sfx.play(); render(G); maybeSettle(G); }
        } else if (G.targeting === index) {
          G.targeting = null;
          render(G);
        } else {
          G.targeting = index;
          render(G);
        }
      } else if (playCard(G, index, -1)) {
        sfx.play();
        render(G);
        maybeSettle(G);
      }
      break;
    }
    case 'target-enemy': {
      if (G.targeting === null || !combat || combat.over) break;
      if (playCard(G, G.targeting, index)) sfx.play();
      G.targeting = null;
      render(G);
      maybeSettle(G);
      break;
    }
    case 'end-turn':
      if (!combat || combat.over) break;
      sfx.turn();
      endPlayerTurn(G);
      render(G);
      maybeSettle(G);
      break;
    case 'enter-node':
      sfx.click();
      enterNode(G, index);
      break;
    case 'pick-reward':
      sfx.click();
      pickReward(G, index);
      break;
    case 'skip-reward':
      sfx.click();
      pickReward(G, -1);
      break;
    case 'rest-heal':
      restHeal(G);
      break;
    case 'rest-upgrade':
      G.restPick = 'upgrade';
      render(G);
      break;
    case 'upgrade-card': {
      const card = G.deck[index];
      if (card && !card.up) {
        card.up = true;
        sfx.heal();
        leaveNode(G);
        render(G);
      }
      break;
    }
    case 'rest-leave':
      leaveNode(G);
      render(G);
      break;
    case 'buy-card': {
      const item = G.shop.cards[index];
      if (!item || item.sold || G.gold < item.price) break;
      G.gold -= item.price;
      item.sold = true;
      G.deck.push(newCard(item.id));
      sfx.coin();
      render(G);
      break;
    }
    case 'buy-relic': {
      const item = G.shop.relics[index];
      if (!item || item.sold || G.gold < item.price) break;
      G.gold -= item.price;
      item.sold = true;
      G.relics.push(item.id);
      sfx.coin();
      render(G);
      break;
    }
    case 'buy-removal':
      G.shopPick = 'remove';
      render(G);
      break;
    case 'remove-card': {
      if (G.deck.length <= 1) break;
      G.gold -= G.shop.removalPrice;
      G.deck.splice(index, 1);
      G.shopPick = null;
      sfx.click();
      render(G);
      break;
    }
    case 'shop-leave':
      shopLeave(G);
      break;
    case 'event-choice':
      eventChoose(G, index);
      break;
    case 'event-leave':
      eventLeave(G);
      break;
    case 'treasure-take':
      treasureTake(G);
      break;
    case 'view-deck':
      G.modal = 'deck';
      G.modalCards = G.deck.slice();
      render(G);
      break;
    case 'view-draw':
      if (!combat) break;
      G.modal = 'draw';
      G.modalCards = combat.piles.draw.slice();
      render(G);
      break;
    case 'view-discard':
      if (!combat) break;
      G.modal = 'discard';
      G.modalCards = combat.piles.discard.slice();
      render(G);
      break;
    case 'view-exhaust':
      if (!combat) break;
      G.modal = 'exhaust';
      G.modalCards = combat.piles.exhaust.slice();
      render(G);
      break;
    case 'close-modal':
      G.modal = null;
      G.modalCards = [];
      render(G);
      break;
    case 'toggle-mute': {
      const muted = toggleMute();
      render(G);
      if (!muted) sfx.click();
      break;
    }
    default:
      break;
  }
}

/** Keyboard: 1-9 plays a card, E ends the turn, Esc cancels, M mutes. */
function onKey(G, event) {
  if (G.screen !== 'combat') return;
  const combat = G.combat;
  if (!combat || combat.over) return;
  if (event.key >= '1' && event.key <= '9') {
    const index = Number(event.key) - 1;
    const card = combat.piles.hand[index];
    if (!card) return;
    const def = CARD_DEFS[card.id];
    if (def.target === 'enemy') {
      const living = combat.enemies.filter((e) => !e.dead);
      if (living.length === 1 && playCard(G, index, living[0].slot)) { sfx.play(); render(G); maybeSettle(G); }
      else { G.targeting = index; render(G); }
    } else if (playCard(G, index, -1)) { sfx.play(); render(G); maybeSettle(G); }
  } else if (event.key === 'e' || event.key === 'E' || event.key === 'Enter') {
    sfx.turn();
    endPlayerTurn(G);
    render(G);
    maybeSettle(G);
  } else if (event.key === 'Escape') {
    G.targeting = null;
    G.modal = null;
    render(G);
  } else if (event.key === 'm' || event.key === 'M') {
    toggleMute();
    render(G);
  }
}

const G = { screen: 'title' };

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('app').addEventListener('click', (e) => onClick(G, e));
  document.addEventListener('keydown', (e) => onKey(G, e));
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    document.body.classList.add('shot');
    try {
      stageShot(G, flow, shot);
      render(G);
    } catch (err) {
      document.getElementById('app').innerHTML = `<pre class="shot-error">SHOT FAILED: ${err.message}</pre>`;
    }
    // Let the layout settle, then tell the screenshot driver the frame is ready.
    setTimeout(() => { window.__shotReady = true; }, 350);
  } else {
    render(G);
  }
});

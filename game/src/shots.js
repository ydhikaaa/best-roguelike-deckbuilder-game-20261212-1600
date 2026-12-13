// Screenshot scenes: each one plays the real rules forward from a fixed seed, steered by
// a simple autopilot, so the frame is what a short game really looks like and the same
// seed always gives the same frame. The driver (shots-maze.mjs) waits for __shotReady.
// `flow` is the set of game-flow functions main.js owns, passed in to avoid a cycle.
import { endPlayerTurn, playCard } from './combat.js';
import { CARD_DEFS } from './cards.js';

/** Play one combat to the end: attacks first, then burn, then block, then the rest. */
export function autoplayCombat(G) {
  const combat = G.combat;
  let guard = 0;
  while (!combat.over && guard < 60) {
    guard += 1;
    let played = true;
    while (played && !combat.over) {
      played = false;
      const hand = combat.piles.hand;
      const living = combat.enemies.filter((e) => !e.dead);
      if (living.length === 0) break;
      const weakest = living.reduce((a, b) => (a.hp <= b.hp ? a : b));
      // 1. Any attack on the weakest enemy.
      for (let i = 0; i < hand.length; i += 1) {
        const def = CARD_DEFS[hand[i].id];
        if (def.type === 'attack' && combat.energy >= def.cost) {
          const slot = def.target === 'allEnemies' ? -1 : weakest.slot;
          if (playCard(G, i, slot)) { played = true; break; }
        }
      }
      if (played) continue;
      // 2. Burn and powers.
      for (let i = 0; i < hand.length; i += 1) {
        const def = CARD_DEFS[hand[i].id];
        if ((def.effect === 'burn' || def.type === 'power') && combat.energy >= def.cost) {
          const slot = def.target === 'enemy' ? weakest.slot : -1;
          if (playCard(G, i, slot)) { played = true; break; }
        }
      }
      if (played) continue;
      // 3. Block when something is about to hit, and draw/energy cards.
      for (let i = 0; i < hand.length; i += 1) {
        const def = CARD_DEFS[hand[i].id];
        if (combat.energy < def.cost) continue;
        if (def.effect === 'block' || def.effect === 'blockPerBurn' || def.effect === 'blockDouseAll'
          || def.effect === 'draw' || def.effect === 'energy' || def.effect === 'salvage') {
          if (playCard(G, i, -1)) { played = true; break; }
        }
      }
    }
    if (!combat.over) endPlayerTurn(G);
  }
  if (!combat.over) throw new Error('autopilot could not finish the combat');
  if (!combat.won) throw new Error('autopilot lost the combat');
}

/** Play a fixed number of turns of a combat, then stop mid-turn with a full hand. */
function playTurns(G, turns) {
  const combat = G.combat;
  for (let t = 0; t < turns; t += 1) {
    let played = true;
    let guard = 0;
    while (played && guard < 20 && !combat.over) {
      played = false;
      guard += 1;
      const hand = combat.piles.hand;
      const living = combat.enemies.filter((e) => !e.dead);
      if (living.length === 0) break;
      const weakest = living.reduce((a, b) => (a.hp <= b.hp ? a : b));
      for (let i = 0; i < hand.length; i += 1) {
        const def = CARD_DEFS[hand[i].id];
        if (def.type !== 'attack' || combat.energy < def.cost) continue;
        const slot = def.target === 'allEnemies' ? -1 : weakest.slot;
        if (playCard(G, i, slot)) { played = true; break; }
      }
    }
    if (combat.over) break;
    endPlayerTurn(G);
  }
}

/** Walk the map with the autopilot until the boss room opens, then fight it. */
function walkToBoss(G, flow) {
  let guard = 0;
  while (guard < 60) {
    guard += 1;
    if (G.screen === 'combat') {
      const boss = G.combat.enemies.some((e) => e.boss);
      if (boss) { playTurns(G, 1); return; }
      autoplayCombat(G);
      flow.settleCombat(G);
      continue;
    }
    if (G.screen === 'reward') { flow.pickReward(G, 0); continue; }
    if (G.screen === 'rest') { flow.restHeal(G); continue; }
    if (G.screen === 'event') { flow.eventChoose(G, 0); flow.eventLeave(G); continue; }
    if (G.screen === 'shop') { flow.shopLeave(G); continue; }
    if (G.screen === 'treasure') { flow.treasureTake(G); continue; }
    if (G.screen === 'map') {
      const bossNode = G.map.nodes.find((n) => n.kind === 'boss' && n.available);
      if (bossNode) { flow.enterNode(G, bossNode.id); continue; }
      // Walk one road forward: the available room in the furthest column, not the
      // first by id (every room in the first column starts open).
      const open = G.map.nodes.filter((n) => n.available).sort((a, b) => b.col - a.col);
      if (open.length === 0) throw new Error('no available map node');
      flow.enterNode(G, open[0].id);
      continue;
    }
    throw new Error(`walkToBoss stuck on screen ${G.screen}`);
  }
  throw new Error('walkToBoss ran out of steps');
}

/**
 * Set the game to the named scene (combat, map, reward, boss) and return the screen
 * to show. Every scene is real play from a fixed seed.
 */
export function stageShot(G, flow, name) {
  if (name === 'combat') {
    flow.startRun(G, 7);
    const node = G.map.nodes.find((n) => n.col === 0 && n.available);
    flow.enterNode(G, node.id);
    playTurns(G, 1);
    return;
  }
  if (name === 'map') {
    flow.startRun(G, 7);
    const node = G.map.nodes.find((n) => n.col === 0 && n.available);
    flow.enterNode(G, node.id);
    autoplayCombat(G);
    flow.settleCombat(G);
    flow.pickReward(G, 0);
    return;
  }
  if (name === 'reward') {
    flow.startRun(G, 7);
    const node = G.map.nodes.find((n) => n.col === 0 && n.available);
    flow.enterNode(G, node.id);
    autoplayCombat(G);
    flow.settleCombat(G);
    // Leave the reward screen up: the choices are already staged by settleCombat.
    return;
  }
  if (name === 'boss') {
    flow.startRun(G, 11);
    walkToBoss(G, flow);
    return;
  }
  // Any other name is the combat scene.
  flow.startRun(G, 7);
  const node = G.map.nodes.find((n) => n.col === 0 && n.available);
  flow.enterNode(G, node.id);
  playTurns(G, 1);
}

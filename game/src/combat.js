// The combat engine: turns, damage, statuses, relic and power triggers, card effects.
// Combat state lives on G.combat; the run state (hp, gold, deck, relics) lives on G.
import { CARD_DEFS, cardNumbers } from './cards.js';
import { drawCards, discardHand, newPiles, spendCard } from './deck.js';
import { intentText, nextMove, spawnEnemy } from './enemies.js';

const BASE_ENERGY = 3;
const BASE_DRAW = 5;

/** Damage an attacker deals before the defender's Block, with Might, Exposed and Doused. */
export function outgoingDamage(base, attacker, defender) {
  let amount = base + (attacker.might || 0);
  if (defender.exposed > 0) amount = Math.floor(amount * 1.5);
  if (attacker.doused > 0) amount = Math.floor(amount * 0.75);
  return Math.max(0, amount);
}

/** Apply `amount` damage to a target that may hold Block. Returns the HP lost. */
export function takeHit(target, amount) {
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const hpLost = amount - blocked;
  target.hp -= hpLost;
  return hpLost;
}

/** Deal damage to one enemy, track the floating number, and mark a kill. */
export function hitEnemy(combat, enemy, amount, label) {
  const hpLost = takeHit(enemy, amount);
  combat.hits.push({ id: `e${enemy.slot}`, text: `-${hpLost}`, kind: 'damage', at: Date.now() });
  if (label) combat.log.push(label);
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    enemy.hp = 0;
    combat.log.push(`${enemy.name} is slain.`);
  }
  return hpLost;
}

/** Deal damage to the player. */
export function hitPlayer(combat, amount, label) {
  const hpLost = takeHit(combat.player, amount);
  combat.hits.push({ id: 'player', text: `-${hpLost}`, kind: 'damage', at: Date.now() });
  if (label) combat.log.push(label);
  return hpLost;
}

/** Gain Block, shown as a floating number. */
export function gainBlock(combat, target, amount, id) {
  target.block += amount;
  combat.hits.push({ id, text: `+${amount} 🛡`, kind: 'block', at: Date.now() });
}

/** Set every living enemy's intent from its next move. */
export function refreshIntents(combat) {
  for (const enemy of combat.enemies) {
    if (enemy.dead) continue;
    const move = nextMove(enemy);
    enemy.intent = intentText(move);
    enemy.intentKind = move.kind;
  }
}

/** Begin a combat against the named enemies. */
export function startCombat(G, enemyIds, elite) {
  const combat = {
    enemies: enemyIds.map((id, i) => {
      const e = spawnEnemy(id, G.rng);
      e.slot = i;
      return e;
    }),
    piles: null,
    player: { hp: G.hp, maxHp: G.maxHp, block: 0, burn: 0, exposed: 0, doused: 0, might: 0 },
    energy: BASE_ENERGY,
    energyMax: BASE_ENERGY,
    turn: 0,
    powers: [],
    log: [],
    hits: [],
    whetstoneUsed: false,
    elite: !!elite,
    over: false,
    won: false,
    rng: G.rng,
  };
  combat.piles = newPiles(G.deck, G.rng);
  G.combat = combat;
  G.settled = false;
  // Relics that fire when combat starts.
  if (G.relics.includes('cinder-charm')) gainBlock(combat, combat.player, 5, 'player');
  if (G.relics.includes('iron-flask')) { combat.player.might += 2; combat.log.push('Iron Flask: +2 Might.'); }
  if (G.relics.includes('warden-shard')) gainBlock(combat, combat.player, 8, 'player');
  // Powers already held that fire at combat start (Cinder Storm).
  for (const power of G.powersHeld || []) {
    if (power.id === 'cinder-storm') {
      for (const enemy of combat.enemies) {
        hitEnemy(combat, enemy, power.amount, '');
        enemy.burn += power.amount2;
      }
      combat.log.push(`Cinder Storm: ${power.amount} damage and ${power.amount2} Burn to all enemies.`);
    }
  }
  refreshIntents(combat);
  const isBoss = combat.enemies.some((e) => e.boss);
  combat.log.push(isBoss ? 'The Hollow Warden rises before you!' : elite ? 'An elite bars the way!' : 'Combat begins. Your move.');
  startPlayerTurn(G, true);
  return combat;
}

/** Begin the player's turn: clear Block, tick Burn, fire turn-start powers, draw. */
export function startPlayerTurn(G, first = false) {
  const combat = G.combat;
  combat.turn += 1;
  combat.player.block = 0;
  for (const enemy of combat.enemies) {
    if (!enemy.dead) enemy.block = 0;
  }
  // Your Burn ticks, then fades by 1.
  if (combat.player.burn > 0) {
    const dmg = combat.player.burn;
    hitPlayer(combat, dmg, `Burn sears you for ${dmg}.`);
    combat.player.burn = Math.max(0, combat.player.burn - 1);
  }
  // Debuffs on you fade by 1 each of your turns.
  combat.player.exposed = Math.max(0, combat.player.exposed - 1);
  combat.player.doused = Math.max(0, combat.player.doused - 1);
  combat.energy = combat.energyMax;
  // Turn-start powers.
  for (const power of combat.powers) {
    if (power.id === 'pyre-heart') {
      for (const enemy of combat.enemies) if (!enemy.dead) enemy.burn += power.amount;
      combat.log.push(`Pyre Heart kindles ${power.amount} Burn on all enemies.`);
    }
    if (power.id === 'ember-aegis') gainBlock(combat, combat.player, power.amount, 'player');
    if (power.id === 'kindled-focus' && power.up) gainBlock(combat, combat.player, 4, 'player');
  }
  // Turn-one relics.
  if (combat.turn === 1) {
    if (G.relics.includes('pocket-bellows')) { combat.energy += 1; combat.log.push('Pocket Bellows: +1 Energy.'); }
  }
  let draw = BASE_DRAW;
  for (const power of combat.powers) if (power.id === 'kindled-focus') draw += power.amount;
  if (combat.turn === 1 && G.relics.includes('lantern-echoes')) draw += 1;
  drawCards(combat, draw, (m) => combat.log.push(m));
  checkCombatEnd(G);
}

/** Play the card at `handIndex`, aimed at enemy `targetSlot` (or -1 for no target). */
export function playCard(G, handIndex, targetSlot) {
  const combat = G.combat;
  if (!combat || combat.over) return false;
  const card = combat.piles.hand[handIndex];
  if (!card) return false;
  const def = CARD_DEFS[card.id];
  const n = cardNumbers(card);
  if (combat.energy < def.cost) {
    combat.log.push('Not enough energy for that card.');
    return false;
  }
  const target = targetSlot >= 0 ? combat.enemies[targetSlot] : null;
  if ((def.target === 'enemy' && (!target || target.dead))) return false;

  combat.energy -= def.cost;
  const isAttack = def.type === 'attack';
  let whetstone = 0;
  if (isAttack && G.relics.includes('whetstone') && !combat.whetstoneUsed) {
    whetstone = 4;
    combat.whetstoneUsed = true;
  }
  const player = { might: combat.player.might, doused: combat.player.doused };
  // Whetstone's +4 belongs to the first hit of the first attack card, not every hit.
  const dmg = (base, useWhet = true) => outgoingDamage(base + (useWhet ? whetstone : 0), player, target || { exposed: 0 });

  switch (def.effect) {
    case 'damage':
      hitEnemy(combat, target, dmg(n.amount), `${def.name} hits ${target.name} for ${dmg(n.amount)}.`);
      break;
    case 'damageTwice':
      hitEnemy(combat, target, dmg(n.amount, true), '');
      if (!target.dead) hitEnemy(combat, target, dmg(n.amount, false), `${def.name} hits ${target.name} twice.`);
      break;
    case 'damageBurn':
      hitEnemy(combat, target, dmg(n.amount), '');
      if (!target.dead) { target.burn += n.amount2; combat.log.push(`${def.name}: ${n.amount} damage, ${n.amount2} Burn on ${target.name}.`); }
      break;
    case 'damagePerBurn': {
      const amount = n.amount + n.amount2 * (target.burn || 0);
      hitEnemy(combat, target, dmg(amount), `${def.name} erupts for ${dmg(amount)} on ${target.name}.`);
      break;
    }
    case 'damageAll':
      for (const e of combat.enemies) if (!e.dead) hitEnemy(combat, e, outgoingDamage(n.amount + whetstone, player, e), '');
      combat.log.push(`${def.name} sweeps all enemies for ${n.amount}.`);
      break;
    case 'damageExpose':
      hitEnemy(combat, target, dmg(n.amount), '');
      if (!target.dead) { target.exposed += 1; combat.log.push(`${def.name}: ${n.amount} damage, ${target.name} is Exposed.`); }
      break;
    case 'damageDrawOnKill': {
      const wasAlive = !target.dead;
      hitEnemy(combat, target, dmg(n.amount), '');
      if (wasAlive && target.dead) { drawCards(combat, 1, () => {}); combat.log.push(`${def.name} kills ${target.name} — draw 1.`); }
      break;
    }
    case 'block':
      gainBlock(combat, combat.player, n.amount, 'player');
      break;
    case 'burn':
      target.burn += n.amount;
      combat.log.push(`${def.name}: ${n.amount} Burn on ${target.name}.`);
      break;
    case 'draw':
      drawCards(combat, n.amount, (m) => combat.log.push(m));
      break;
    case 'blockPerBurn': {
      const totalBurn = combat.enemies.reduce((s, e) => s + (e.dead ? 0 : e.burn), 0);
      gainBlock(combat, combat.player, n.amount + totalBurn, 'player');
      combat.log.push(`${def.name}: +${n.amount + totalBurn} Block from the burning.`);
      break;
    }
    case 'energy':
      combat.energy += n.amount;
      combat.log.push(`${def.name}: +${n.amount} Energy.`);
      break;
    case 'blockDouseAll':
      gainBlock(combat, combat.player, n.amount, 'player');
      for (const e of combat.enemies) if (!e.dead) e.doused += 1;
      combat.log.push(`${def.name}: +${n.amount} Block, all enemies Doused.`);
      break;
    case 'bloodEnergy':
      combat.player.hp = Math.max(1, combat.player.hp - n.amount);
      G.hp = combat.player.hp;
      combat.energy += n.amount2;
      combat.log.push(`${def.name}: -${n.amount} HP, +${n.amount2} Energy.`);
      break;
    case 'salvage': {
      const taken = combat.piles.discard.splice(0, n.amount);
      combat.piles.hand.push(...taken);
      combat.log.push(`${def.name}: salvaged ${taken.length} card${taken.length === 1 ? '' : 's'}.`);
      break;
    }
    case 'powerPyre':
    case 'powerFocus':
    case 'powerAegis':
    case 'powerSiphon':
    case 'powerSmolder':
    case 'powerStorm': {
      const pid = def.effect.replace('power', '').toLowerCase();
      const key = { pyre: 'pyre-heart', focus: 'kindled-focus', aegis: 'ember-aegis', siphon: 'spark-siphon', smolder: 'smolder', storm: 'cinder-storm' }[pid];
      combat.powers.push({ id: key, amount: n.amount, amount2: n.amount2, up: card.up });
      if (key === 'cinder-storm') {
        for (const e of combat.enemies) {
          if (e.dead) continue;
          hitEnemy(combat, e, n.amount, '');
          e.burn += n.amount2;
        }
        combat.log.push(`Cinder Storm: ${n.amount} damage, ${n.amount2} Burn to all enemies.`);
      } else {
        combat.log.push(`${def.name} takes hold.`);
      }
      break;
    }
    case 'powerMight':
      combat.player.might += n.amount;
      combat.powers.push({ id: 'forge-might', amount: n.amount, up: card.up });
      combat.log.push(`${def.name}: +${n.amount} Might.`);
      break;
    default:
      combat.log.push(`${def.name} does nothing yet.`);
  }
  spendCard(combat, handIndex, !!def.exhaust);
  checkCombatEnd(G);
  return true;
}

/** End the player's turn: discard the hand, then the enemies act. */
export function endPlayerTurn(G) {
  const combat = G.combat;
  if (!combat || combat.over) return;
  discardHand(combat);
  enemyTurn(G);
  if (combat.over) return;
  startPlayerTurn(G);
}

/** Every living enemy ticks its Burn, then plays its intent. */
export function enemyTurn(G) {
  const combat = G.combat;
  for (const enemy of combat.enemies) {
    if (enemy.dead) continue;
    // Burn ticks, then fades by 1.
    if (enemy.burn > 0) {
      let dmg = enemy.burn;
      for (const power of combat.powers) if (power.id === 'smolder') dmg += power.amount;
      const lost = takeHit(enemy, dmg);
      combat.hits.push({ id: `e${enemy.slot}`, text: `-${lost} 🔥`, kind: 'burn', at: Date.now() });
      for (const power of combat.powers) if (power.id === 'spark-siphon') gainBlock(combat, combat.player, power.amount, 'player');
      if (G.relics.includes('smoldering-heart') && lost > 0) {
        combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + 1);
        G.hp = combat.player.hp;
      }
      enemy.burn = Math.max(0, enemy.burn - 1);
      if (enemy.hp <= 0 && !enemy.dead) { enemy.dead = true; enemy.hp = 0; combat.log.push(`${enemy.name} burns out.`); }
      if (enemy.dead) continue;
    }
    enemy.exposed = Math.max(0, enemy.exposed - 1);
    enemy.doused = Math.max(0, enemy.doused - 1);
    const move = nextMove(enemy);
    const atk = { might: enemy.might, doused: enemy.doused };
    switch (move.kind) {
      case 'attack':
        hitPlayer(combat, outgoingDamage(move.amount, atk, combat.player), `${enemy.name} strikes you for ${outgoingDamage(move.amount, atk, combat.player)}.`);
        break;
      case 'multi':
        for (let i = 0; i < move.amount2; i += 1) {
          if (combat.player.hp <= 0) break;
          hitPlayer(combat, outgoingDamage(move.amount, atk, combat.player), '');
        }
        combat.log.push(`${enemy.name} hits you ${move.amount2} times.`);
        break;
      case 'block':
        enemy.block += move.amount;
        combat.log.push(`${enemy.name} raises ${move.amount} Block.`);
        break;
      case 'might':
        enemy.might += move.amount;
        combat.log.push(`${enemy.name} grows stronger (+${move.amount} Might).`);
        break;
      case 'burn':
        combat.player.burn += move.amount;
        combat.log.push(`${enemy.name} sets you Burning (${move.amount}).`);
        break;
      case 'douse':
        combat.player.doused += 1;
        combat.log.push(`${enemy.name} douses your fire.`);
        break;
      case 'expose':
        combat.player.exposed += 1;
        combat.log.push(`${enemy.name} leaves you Exposed.`);
        break;
      case 'heal':
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.amount);
        combat.log.push(`${enemy.name} recovers ${move.amount} HP.`);
        break;
      default: break;
    }
    enemy.moveIndex += 1;
    G.hp = combat.player.hp;
    if (combat.player.hp <= 0) break;
  }
  G.hp = combat.player.hp;
  refreshIntents(combat);
  checkCombatEnd(G);
}

/** Settle a finished combat: win (gold, rewards) or loss. */
export function checkCombatEnd(G) {
  const combat = G.combat;
  if (!combat || combat.over) return;
  if (combat.player.hp <= 0) {
    combat.over = true;
    combat.won = false;
    G.hp = 0;
    return;
  }
  if (combat.enemies.every((e) => e.dead)) {
    combat.over = true;
    combat.won = true;
    let gold = combat.enemies.reduce((s, e) => s + e.gold, 0);
    if (G.relics.includes('ashen-coin')) gold = Math.floor(gold * 1.25);
    G.gold += gold;
    combat.goldEarned = gold;
    G.hp = combat.player.hp;
    if (G.relics.includes('ember-locket')) {
      G.hp = Math.min(G.maxHp, G.hp + 4);
      combat.log.push('Ember Locket: +4 HP.');
    }
    G.kills += combat.enemies.length;
  }
}

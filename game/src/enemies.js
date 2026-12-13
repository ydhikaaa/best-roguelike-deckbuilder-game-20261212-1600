// Every enemy in Cinder Pact. An enemy is data: its moves are a repeating pattern of
// intents, so the player can always read what comes next.
//   hp: [min, max] rolled with the run seed
//   moves: [{ kind, amount, amount2 }] in order, cycling; kind is one of:
//     attack (deal `amount` damage), multi (deal `amount` damage `amount2` times),
//     block (gain `amount` Block), might (gain `amount` Might),
//     burn (apply `amount` Burn to you), douse (apply Doused to you),
//     expose (apply Exposed to you), heal (recover `amount` HP)
//   gold: [min, max] paid when it dies
//   glyph: the big letter drawn on its token; color: its token colour
export const ENEMY_DEFS = {
  'cinder-mite': {
    name: 'Cinder Mite', hp: [22, 26], gold: [12, 18], glyph: 'M', color: '#e07b39',
    moves: [
      { kind: 'attack', amount: 5 },
      { kind: 'block', amount: 6 },
      { kind: 'attack', amount: 6 },
    ],
  },
  'spark-bat': {
    name: 'Spark Bat', hp: [16, 20], gold: [10, 16], glyph: 'B', color: '#c98a2e',
    moves: [
      { kind: 'multi', amount: 3, amount2: 2 },
      { kind: 'attack', amount: 5 },
      { kind: 'multi', amount: 3, amount2: 2 },
    ],
  },
  'ash-wisp': {
    name: 'Ash Wisp', hp: [18, 22], gold: [12, 18], glyph: 'W', color: '#8fa3b8',
    moves: [
      { kind: 'attack', amount: 4 },
      { kind: 'burn', amount: 2 },
      { kind: 'attack', amount: 6 },
    ],
  },
  'gloom-moth': {
    name: 'Gloom Moth', hp: [26, 30], gold: [14, 20], glyph: 'G', color: '#9b7ec4',
    moves: [
      { kind: 'attack', amount: 6 },
      { kind: 'expose', amount: 1 },
      { kind: 'attack', amount: 7 },
    ],
  },
  'rust-hound': {
    name: 'Rust Hound', hp: [30, 34], gold: [16, 22], glyph: 'H', color: '#b0543e',
    moves: [
      { kind: 'attack', amount: 7 },
      { kind: 'might', amount: 2 },
      { kind: 'attack', amount: 9 },
    ],
  },
  'ash-golem': {
    name: 'Ash Golem', hp: [40, 46], gold: [18, 24], glyph: 'A', color: '#7d8a7a',
    moves: [
      { kind: 'block', amount: 10 },
      { kind: 'attack', amount: 9 },
      { kind: 'block', amount: 8 },
      { kind: 'attack', amount: 11 },
    ],
  },
  'ember-knight': {
    name: 'Ember Knight', hp: [52, 58], gold: [30, 38], glyph: 'K', color: '#d84a2f', elite: true,
    moves: [
      { kind: 'attack', amount: 10 },
      { kind: 'block', amount: 12 },
      { kind: 'attack', amount: 8 },
      { kind: 'burn', amount: 2 },
    ],
  },
  'hollow-wight': {
    name: 'Hollow Wight', hp: [48, 54], gold: [30, 38], glyph: 'Y', color: '#6f8fbf', elite: true,
    moves: [
      { kind: 'attack', amount: 8 },
      { kind: 'douse', amount: 1 },
      { kind: 'attack', amount: 11 },
      { kind: 'expose', amount: 1 },
    ],
  },
  'hollow-warden': {
    name: 'The Hollow Warden', hp: [92, 92], gold: [0, 0], glyph: '👑', color: '#e8b23a', boss: true,
    moves: [
      { kind: 'attack', amount: 12 },
      { kind: 'block', amount: 15 },
      { kind: 'multi', amount: 6, amount2: 2 },
      { kind: 'might', amount: 3 },
      { kind: 'attack', amount: 14 },
    ],
  },
};

/** Which enemies can appear in a normal combat on each map column. */
export const COMBAT_POOLS = {
  0: ['cinder-mite', 'spark-bat', 'ash-wisp'],
  1: ['cinder-mite', 'ash-wisp', 'gloom-moth', 'spark-bat'],
  2: ['gloom-moth', 'rust-hound', 'ash-golem', 'ash-wisp'],
  3: ['rust-hound', 'ash-golem', 'gloom-moth'],
  4: ['rust-hound', 'ash-golem'],
};

export const ELITE_POOL = ['ember-knight', 'hollow-wight'];

/** A live enemy instance, rolled from its definition. */
export function spawnEnemy(id, rng) {
  const def = ENEMY_DEFS[id];
  const maxHp = def.hp[0] + Math.floor(rng() * (def.hp[1] - def.hp[0] + 1));
  return {
    id, name: def.name, glyph: def.glyph, color: def.color,
    hp: maxHp, maxHp, block: 0, burn: 0, exposed: 0, doused: 0, might: 0,
    moveIndex: 0, intent: null, dead: false, elite: !!def.elite, boss: !!def.boss,
    gold: def.gold[0] + Math.floor(rng() * (def.gold[1] - def.gold[0] + 1)),
  };
}

/** The enemy's next move, and the intent the screen shows for it. */
export function nextMove(enemy) {
  const def = ENEMY_DEFS[enemy.id];
  return def.moves[enemy.moveIndex % def.moves.length];
}

/** Short human words for an intent, shown beside the enemy. */
export function intentText(move) {
  switch (move.kind) {
    case 'attack': return `⚔ ${move.amount}`;
    case 'multi': return `⚔ ${move.amount}×${move.amount2}`;
    case 'block': return `🛡 ${move.amount}`;
    case 'might': return `▲ +${move.amount} Might`;
    case 'burn': return `🔥 Burn ${move.amount}`;
    case 'douse': return `💧 Doused`;
    case 'expose': return `◎ Exposed`;
    case 'heal': return `✚ ${move.amount}`;
    default: return '';
  }
}

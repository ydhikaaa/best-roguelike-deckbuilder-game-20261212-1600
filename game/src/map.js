// The map: columns of rooms the run walks through, ending at the boss.
// A node: { id, col, row, kind, done, available, next: [ids] }
//   kinds: combat | elite | rest | treasure | event | shop | boss
import { intBetween, pick, pickMany } from './random.js';

const COLS = [
  ['combat', 'combat', 'combat'],
  ['combat', 'event', 'combat'],
  ['combat', 'elite', 'shop'],
  ['rest', 'combat', 'treasure'],
  ['combat', 'elite', 'combat'],
];

const KIND_LABEL = {
  combat: '⚔ Combat', elite: '💀 Elite', rest: '🔥 Rest', treasure: '💎 Treasure',
  event: '❓ Event', shop: '🛒 Shop', boss: '👑 Boss',
};

/** Build a fresh map from the run seed. */
export function buildMap(rng) {
  const nodes = [];
  let id = 0;
  for (let col = 0; col < COLS.length; col += 1) {
    for (let row = 0; row < 3; row += 1) {
      const kind = COLS[col][row];
      nodes.push({ id: id++, col, row, kind, done: false, available: col === 0, next: [] });
    }
  }
  const boss = { id: id++, col: COLS.length, row: 1, kind: 'boss', done: false, available: false, next: [] };
  nodes.push(boss);
  // Wire each node to 1-2 nodes in the next column (boss takes all of the last column).
  for (const node of nodes) {
    if (node.kind === 'boss') continue;
    const nextCol = node.col + 1;
    const targets = nodes.filter((n) => n.col === nextCol);
    if (nextCol === COLS.length) {
      node.next = [boss.id];
      continue;
    }
    const near = targets.filter((n) => Math.abs(n.row - node.row) <= 1);
    const pool = near.length > 0 ? near : targets;
    const count = pool.length > 1 && rng() < 0.6 ? 2 : 1;
    node.next = pickMany(pool, count, rng).map((n) => n.id);
  }
  return { nodes, bossId: boss.id, currentId: null };
}

/** The label a node shows on the map. */
export function kindLabel(kind) {
  return KIND_LABEL[kind] || kind;
}

/** Mark a node done and open the rooms it leads to. */
export function completeNode(map, nodeId) {
  const node = map.nodes.find((n) => n.id === nodeId);
  if (!node) return;
  node.done = true;
  node.available = false;
  for (const nextId of node.next) {
    const next = map.nodes.find((n) => n.id === nextId);
    if (next) next.available = true;
  }
  map.currentId = nodeId;
}

/** How far into the map the run is (columns cleared). */
export function mapProgress(map) {
  const done = map.nodes.filter((n) => n.done).length;
  return { done, total: map.nodes.length - 1 };
}

/** Pick combat enemies for a combat node in this column. */
export function combatEnemiesFor(col, rng) {
  const pool = ['cinder-mite', 'spark-bat', 'ash-wisp', 'gloom-moth', 'rust-hound', 'ash-golem'];
  const tier = col <= 1 ? pool.slice(0, 3) : col <= 2 ? pool.slice(1, 5) : pool.slice(2, 6);
  const first = pick(tier, rng);
  const ids = [first];
  if (col >= 2 && rng() < 0.55) {
    const second = pick(tier.filter((t) => t !== first), rng);
    ids.push(second);
  }
  if (col >= 4 && rng() < 0.3) ids.push(pick(tier, rng));
  return ids;
}

/** Pick an elite for an elite node. */
export function eliteEnemyFor(rng) {
  return pick(['ember-knight', 'hollow-wight'], rng);
}

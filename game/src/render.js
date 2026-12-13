// Every screen of Cinder Pact, rendered to #app from the game state.
// One click listener (wired by main.js) handles [data-action] buttons; this file only
// turns state into HTML. Floating damage numbers are drawn from combat.hits and fade
// out on their own, so a hit never needs a whole re-render to disappear.
import { CARD_DEFS, cardName, cardNumbers, cardText } from './cards.js';
import { RELIC_DEFS } from './relics.js';
import { kindLabel } from './map.js';
import { isMuted } from './audio.js';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
  const cls = pct > 50 ? 'hp-good' : pct > 25 ? 'hp-warn' : 'hp-bad';
  return `<div class="hpbar"><div class="hpfill ${cls}" style="width:${pct}%"></div><span>${hp} / ${maxHp}</span></div>`;
}

function statusChips(o) {
  const chips = [];
  if (o.might > 0) chips.push(`<span class="chip might">▲ Might ${o.might}</span>`);
  if (o.burn > 0) chips.push(`<span class="chip burn">🔥 Burn ${o.burn}</span>`);
  if (o.exposed > 0) chips.push(`<span class="chip exposed">◎ Exposed</span>`);
  if (o.doused > 0) chips.push(`<span class="chip doused">💧 Doused</span>`);
  if (o.block > 0) chips.push(`<span class="chip block">🛡 ${o.block}</span>`);
  return chips.join('');
}

/** One card, as it sits in a hand, a reward, a shop shelf or the deck viewer. */
export function cardHtml(card, opts = {}) {
  const def = CARD_DEFS[card.id];
  const n = cardNumbers(card);
  const playable = opts.playable !== false;
  const cls = [
    'card', `type-${def.type}`,
    opts.up ? 'card-up' : '',
    opts.selected ? 'card-selected' : '',
    opts.disabled ? 'card-disabled' : '',
    playable ? '' : 'card-disabled',
  ].join(' ');
  const action = opts.action || '';
  const idx = opts.index !== undefined ? ` data-index="${opts.index}"` : '';
  const price = opts.price !== undefined ? `<div class="card-price">🪙 ${opts.price}</div>` : '';
  return `<div class="${cls}" ${action}${idx} title="${esc(def.name)}">
    <div class="card-cost">${def.cost}</div>
    <div class="card-name">${esc(cardName(card))}</div>
    <div class="card-type">${def.type}</div>
    <div class="card-text">${esc(cardText(card))}</div>
    ${price}
  </div>`;
}

/** The top bar: HP, gold, floor, deck, relics, mute. Shown on map and combat screens. */
function hudHtml(G) {
  const relics = G.relics.map((id) => {
    const r = RELIC_DEFS[id];
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">✦ ${esc(r.name)}</span>`;
  }).join('');
  return `<header class="hud">
    <div class="hud-hp">❤ ${G.hp} / ${G.maxHp}</div>
    <div class="hud-gold">🪙 ${G.gold}</div>
    <div class="hud-floor">Floor ${G.floor} · ${G.kills} slain</div>
    <div class="hud-relics">${relics || '<span class="hud-none">No relics yet</span>'}</div>
    <button class="hud-btn" data-action="view-deck">🂠 Deck (${G.deck.length})</button>
    <button class="hud-btn" data-action="toggle-mute">${isMuted() ? '🔇 Muted' : '🔊 Sound'}</button>
  </header>`;
}

/** The combat screen: enemies, intents, energy, hand, log. */
function combatHtml(G) {
  const c = G.combat;
  const p = c.player;
  const enemies = c.enemies.map((e, i) => {
    const dead = e.dead ? ' enemy-dead' : '';
    const targetable = !e.dead && G.targeting !== null ? ' enemy-targetable' : '';
    return `<div class="enemy${dead}${targetable}" data-action="target-enemy" data-index="${i}">
      <div class="enemy-token" style="--ec:${e.color}">${esc(e.glyph)}</div>
      <div class="enemy-name">${esc(e.name)}${e.elite ? ' ★ELITE★' : ''}${e.boss ? ' 👑 BOSS' : ''}</div>
      ${hpBar(e.hp, e.maxHp)}
      <div class="enemy-intent">${e.dead ? '☠ Slain' : `Intent: ${esc(e.intent || '')}`}</div>
      <div class="enemy-chips">${statusChips(e)}</div>
    </div>`;
  }).join('');
  const energy = Array.from({ length: c.energyMax }, (_, i) =>
    `<span class="orb${i < c.energy ? ' orb-full' : ''}">●</span>`).join('');
  const hand = c.piles.hand.map((card, i) => {
    const def = CARD_DEFS[card.id];
    const disabled = c.energy < def.cost;
    return cardHtml(card, {
      index: i,
      action: 'data-action="play-card"',
      selected: G.targeting === i,
      disabled,
    });
  }).join('');
  const hits = c.hits.filter((h) => Date.now() - h.at < 950).map((h) =>
    `<div class="hit ${h.kind}" data-hit="${h.id}">${esc(h.text)}</div>`).join('');
  const log = c.log.slice(-4).map((m) => `<div class="log-line">${esc(m)}</div>`).join('');
  const powers = c.powers.map((pw) => {
    const def = CARD_DEFS[pw.id];
    return `<span class="chip power" title="${esc(def.text)}">✦ ${esc(def.name)}${pw.amount > 1 ? ` ${pw.amount}` : ''}</span>`;
  }).join('');
  return `<div class="screen combat">
    ${hudHtml(G)}
    <div class="combat-top">
      <div class="enemies">${enemies}</div>
      <div class="combat-side">
        <div class="turn-label">Turn ${c.turn}</div>
        <div class="energy">${energy} <span class="energy-num">${c.energy} / ${c.energyMax} Energy</span></div>
        <div class="player-box">
          <div class="player-name">🔥 The Spark-Keeper</div>
          ${hpBar(p.hp, p.maxHp)}
          <div class="player-chips">${statusChips(p)}${powers}</div>
        </div>
        <button class="btn end-turn" data-action="end-turn">End Turn ⏎</button>
        <div class="piles">
          <button class="pile" data-action="view-draw">Draw ${c.piles.draw.length}</button>
          <button class="pile" data-action="view-discard">Discard ${c.piles.discard.length}</button>
          <button class="pile" data-action="view-exhaust">Exhaust ${c.piles.exhaust.length}</button>
        </div>
      </div>
    </div>
    <div class="hand">${hand || '<div class="hand-empty">No cards in hand.</div>'}</div>
    ${G.targeting !== null ? '<div class="target-hint">Choose a target — click an enemy, or press Esc to cancel.</div>' : ''}
    <div class="combat-log">${log}</div>
    <div class="hits">${hits}</div>
  </div>`;
}

/** The map screen: columns of rooms with the road between them. */
function mapHtml(G) {
  const map = G.map;
  const cols = [];
  const maxCol = Math.max(...map.nodes.map((n) => n.col));
  for (let col = 0; col <= maxCol; col += 1) {
    const nodes = map.nodes.filter((n) => n.col === col).sort((a, b) => a.row - b.row);
    const cells = nodes.map((n) => {
      const cls = ['map-node', `node-${n.kind}`, n.done ? 'node-done' : '', n.available ? 'node-available' : ''].join(' ');
      const action = n.available ? 'data-action="enter-node"' : '';
      const mark = n.done ? ' ✓' : '';
      return `<button class="${cls}" ${action} data-index="${n.id}">${kindLabel(n.kind)}${mark}</button>`;
    }).join('');
    cols.push(`<div class="map-col" data-col="${col}">${cells}</div>`);
  }
  const prog = map.nodes.filter((n) => n.done).length;
  return `<div class="screen map-screen">
    ${hudHtml(G)}
    <h1 class="screen-title">The Ashen Deep</h1>
    <p class="screen-sub">Choose your road. ${prog} rooms cleared — the Hollow Warden waits at the end.</p>
    <div class="map-wrap">
      <svg class="map-lines" id="map-lines"></svg>
      <div class="map-cols">${cols.join('')}</div>
    </div>
    <p class="screen-hint">⚔ Combat · 💀 Elite (harder, pays a relic) · 🔥 Rest · 💎 Treasure · ❓ Event · 🛒 Shop · 👑 Boss</p>
  </div>`;
}

/** After a combat: pick 1 of 3 cards, or skip. */
function rewardHtml(G) {
  const r = G.reward;
  const cards = r.choices.map((card, i) => cardHtml(card, { index: i, action: 'data-action="pick-reward"' })).join('');
  return `<div class="screen reward-screen">
    ${hudHtml(G)}
    <h1 class="screen-title">Victory — Spoils of the Fight</h1>
    <p class="screen-sub">You earned <b>🪙 ${r.gold}</b> gold${r.relic ? ` and a relic: <b>✦ ${esc(RELIC_DEFS[r.relic].name)}</b> — ${esc(RELIC_DEFS[r.relic].text)}` : ''}.</p>
    <p class="screen-sub">Choose a card to add to your deck:</p>
    <div class="reward-cards">${cards}</div>
    <button class="btn" data-action="skip-reward">Skip — take no card</button>
  </div>`;
}

/** The rest site: heal or upgrade. */
function restHtml(G) {
  const heal = Math.floor(G.maxHp * 0.3);
  return `<div class="screen rest-screen">
    ${hudHtml(G)}
    <h1 class="screen-title">🔥 Rest Site</h1>
    <p class="screen-sub">A safe fire in the dark. Catch your breath — or hone a card.</p>
    <div class="rest-choices">
      <button class="btn big" data-action="rest-heal">Rest — heal ${heal} HP</button>
      <button class="btn big" data-action="rest-upgrade">Upgrade a card</button>
      <button class="btn big" data-action="rest-leave">Leave</button>
    </div>
    ${G.restPick === 'upgrade' ? `<p class="screen-sub">Choose a card to upgrade:</p>
    <div class="deck-grid">${G.deck.map((card, i) => cardHtml(card, { index: i, action: 'data-action="upgrade-card"', disabled: card.up })).join('')}</div>` : ''}
  </div>`;
}

/** The shop: cards, relics, card removal. */
function shopHtml(G) {
  const s = G.shop;
  const cards = s.cards.map((item, i) => {
    const owned = G.deck.some((c) => c.id === item.id && false);
    return cardHtml({ id: item.id, up: false }, {
      index: i, action: 'data-action="buy-card"', price: item.price, disabled: G.gold < item.price || item.sold,
    });
  }).join('');
  const relics = s.relics.map((item, i) => {
    const r = RELIC_DEFS[item.id];
    const sold = item.sold || G.gold < item.price;
    return `<button class="shop-relic${sold ? ' shop-sold' : ''}" data-action="buy-relic" data-index="${i}">
      <b>✦ ${esc(r.name)}</b><span>${esc(r.text)}</span><span class="shop-price">🪙 ${item.price}</span>
    </button>`;
  }).join('');
  return `<div class="screen shop-screen">
    ${hudHtml(G)}
    <h1 class="screen-title">🛒 The Cinder Market</h1>
    <p class="screen-sub">A trader with a cart of warm goods. Your gold: <b>🪙 ${G.gold}</b>.</p>
    <h2 class="shop-head">Cards</h2>
    <div class="shop-cards">${cards}</div>
    <h2 class="shop-head">Relics</h2>
    <div class="shop-relics">${relics || '<p class="screen-sub">No relics left to sell.</p>'}</div>
    <button class="btn" data-action="buy-removal" ${G.gold < s.removalPrice || G.deck.length <= 1 ? 'disabled' : ''}>Remove a card — 🪙 ${s.removalPrice}</button>
    ${G.shopPick === 'remove' ? `<p class="screen-sub">Choose a card to remove from your deck:</p>
    <div class="deck-grid">${G.deck.map((card, i) => cardHtml(card, { index: i, action: 'data-action="remove-card"' })).join('')}</div>` : ''}
    <button class="btn" data-action="shop-leave">Leave the market</button>
  </div>`;
}

/** An event room: story text and three choices. */
function eventHtml(G) {
  const ev = G.event;
  const choices = ev.choices.map((ch, i) => {
    const ok = ch.can(G);
    return `<button class="btn event-choice" data-action="event-choice" data-index="${i}" ${ok ? '' : 'disabled'}>
      <b>${esc(ch.label)}</b><span>${esc(ch.detail)}</span>
    </button>`;
  }).join('');
  return `<div class="screen event-screen">
    ${hudHtml(G)}
    <h1 class="screen-title">${esc(ev.title)}</h1>
    <p class="event-text">${esc(ev.text)}</p>
    <div class="event-choices">${choices}</div>
    ${G.eventResult ? `<p class="event-result">${esc(G.eventResult)}</p><button class="btn" data-action="event-leave">Continue</button>` : ''}
  </div>`;
}

/** The treasure room: a relic, free for the taking. */
function treasureHtml(G) {
  const r = RELIC_DEFS[G.treasureRelic];
  return `<div class="screen treasure-screen">
    ${hudHtml(G)}
    <h1 class="screen-title">💎 Treasure</h1>
    <p class="screen-sub">Something glints in the ash.</p>
    <div class="treasure-card">
      <div class="treasure-name">✦ ${esc(r.name)}</div>
      <div class="treasure-text">${esc(r.text)}</div>
      <div class="treasure-flavor"><i>${esc(r.flavor)}</i></div>
    </div>
    <button class="btn" data-action="treasure-take">Take it and move on</button>
  </div>`;
}

/** The run is won. */
function victoryHtml(G) {
  return `<div class="screen end-screen victory">
    <h1 class="screen-title">👑 THE WARDEN FALLS</h1>
    <p class="screen-sub">The Hollow Warden crumbles to cold ash. The Deep is quiet — and the fire is yours.</p>
    <div class="end-stats">
      <div>Rooms cleared: <b>${G.map.nodes.filter((n) => n.done).length}</b></div>
      <div>Enemies slain: <b>${G.kills}</b></div>
      <div>Gold held: <b>🪙 ${G.gold}</b></div>
      <div>Deck: <b>${G.deck.length} cards</b> · Relics: <b>${G.relics.length}</b></div>
    </div>
    <button class="btn big" data-action="play-again">Descend Again</button>
  </div>`;
}

/** The run is lost. */
function defeatHtml(G) {
  return `<div class="screen end-screen defeat">
    <h1 class="screen-title">THE FIRE GOES OUT</h1>
    <p class="screen-sub">The Spark-Keeper falls. The Deep keeps its embers — for now.</p>
    <div class="end-stats">
      <div>Rooms cleared: <b>${G.map.nodes.filter((n) => n.done).length}</b></div>
      <div>Enemies slain: <b>${G.kills}</b></div>
      <div>Gold held: <b>🪙 ${G.gold}</b></div>
      <div>Deck: <b>${G.deck.length} cards</b> · Relics: <b>${G.relics.length}</b></div>
    </div>
    <button class="btn big" data-action="play-again">Try Again</button>
  </div>`;
}

/** The title screen. */
function titleHtml() {
  return `<div class="screen title-screen">
    <div class="title-ember">🔥</div>
    <h1 class="game-title">CINDER PACT</h1>
    <p class="game-tag">A roguelike deckbuilder in the Ashen Deep</p>
    <p class="game-how">Build a deck of ember-cards. Fight through the map, room by room — combat, elites, rest sites, shops and strange events — and face the Hollow Warden at the end. Every run shuffles a new road.</p>
    <p class="game-how"><b>How to play:</b> each turn you get 3 Energy and draw 5 cards. Click a card, then an enemy, to play it. Watch enemy intents — they tell you the next hit. End Turn when you are done. Burn eats away at whoever carries it.</p>
    <button class="btn big" data-action="start-run">Begin the Descent</button>
    <p class="game-foot">Keyboard: 1–9 play cards · E ends the turn · Esc cancels a target · M mutes sound</p>
  </div>`;
}

/** The deck viewer modal, over whatever screen is showing. */
function deckModalHtml(G) {
  const title = G.modal === 'draw' ? 'Draw Pile' : G.modal === 'discard' ? 'Discard Pile' : G.modal === 'exhaust' ? 'Exhaust Pile' : 'Your Deck';
  const cards = G.modalCards.map((card) => cardHtml(card, { playable: false })).join('');
  return `<div class="modal" data-action="close-modal">
    <div class="modal-box" onclick="event.stopPropagation()">
      <h2>${title} (${G.modalCards.length})</h2>
      <div class="deck-grid">${cards || '<p class="screen-sub">Empty.</p>'}</div>
      <button class="btn" data-action="close-modal">Close</button>
    </div>
  </div>`;
}

/** Render the whole app from the game state. */
export function render(G) {
  const app = document.getElementById('app');
  let html = '';
  switch (G.screen) {
    case 'title': html = titleHtml(); break;
    case 'map': html = mapHtml(G); break;
    case 'combat': html = combatHtml(G); break;
    case 'reward': html = rewardHtml(G); break;
    case 'rest': html = restHtml(G); break;
    case 'shop': html = shopHtml(G); break;
    case 'event': html = eventHtml(G); break;
    case 'treasure': html = treasureHtml(G); break;
    case 'victory': html = victoryHtml(G); break;
    case 'defeat': html = defeatHtml(G); break;
    default: html = titleHtml();
  }
  if (G.modal) html += deckModalHtml(G);
  app.innerHTML = html;
  // Draw the map's roads once the nodes are in the document.
  if (G.screen === 'map') drawMapLines(G);
  // Floating damage numbers leave on their own.
  setTimeout(() => {
    for (const el of document.querySelectorAll('.hit')) el.remove();
  }, 950);
}

/** Connect each map node to the rooms it leads to, with SVG lines. */
function drawMapLines(G) {
  const svg = document.getElementById('map-lines');
  const wrap = document.querySelector('.map-wrap');
  if (!svg || !wrap) return;
  const wrapRect = wrap.getBoundingClientRect();
  svg.setAttribute('width', wrapRect.width);
  svg.setAttribute('height', wrapRect.height);
  const byId = {};
  for (const el of document.querySelectorAll('.map-node')) {
    const r = el.getBoundingClientRect();
    byId[el.dataset.index] = { x: r.left - wrapRect.left + r.width / 2, y: r.top - wrapRect.top + r.height / 2 };
  }
  let lines = '';
  for (const node of G.map.nodes) {
    for (const nextId of node.next) {
      const a = byId[node.id];
      const b = byId[nextId];
      if (!a || !b) continue;
      const done = node.done ? 'line-done' : 'line-open';
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="map-line ${done}" />`;
    }
  }
  svg.innerHTML = lines;
}

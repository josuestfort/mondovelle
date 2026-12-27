// Crazy Eights: the rules and the computer players. A card is a number from 0 to 51: suit (0 spades, 1 hearts, 2 diamonds, 3 clubs) times 13, plus the rank less one.
import { rng, shuffle } from './rng.js';
export const rank = c => c % 13 + 1, suit = c => c / 13 | 0, TWO = 2, EIGHT = 8, QUEEN = 12, ACE = 1;
/** A new round for n players (the first one is the person at the screen). */
export function deal(n, first = 0, rand = Math.random) {
  const d = shuffle(Array.from({ length: 52 }, (_, i) => i), rand), hands = Array.from({ length: n }, () => []); for (let i = 0; i < 7; i++) for (const h of hands) h.push(d.pop()); let i = d.length - 1; while ([EIGHT, TWO, QUEEN, ACE].includes(rank(d[i]))) i--; // the round opens with a plain card
  const [top] = d.splice(i, 1); return { n, hands, stock: d, pile: [top], suit: suit(top), turn: first, dir: 1, drew: false, over: -1 };
}
export const top = g => g.pile[g.pile.length - 1];
export const fits = (g, c) => rank(c) === EIGHT || suit(c) === g.suit || rank(c) === rank(top(g));
export const playable = (g, who = g.turn) => g.hands[who].filter(c => fits(g, c));
export const after = (g, who = g.turn, k = 1) => ((who + g.dir * k) % g.n + g.n) % g.n;
/** As soon as the stock is used up, the pile below its top card is shuffled and becomes the new stock. So there is always a card to tap, unless the players hold them all. */
function fill(g, rand) { if (g.stock.length || g.pile.length < 2) return; const t = g.pile.pop(); g.stock = shuffle(g.pile, rand); g.pile = [t]; }
/** Takes cards from the stock. */
export function take(g, who, k, rand = Math.random) { const got = []; for (; k > 0; k--) { fill(g, rand); if (!g.stock.length) break; const c = g.stock.pop(); g.hands[who].push(c); got.push(c); } fill(g, rand); return { got }; }
/** Plays a card for whoever's turn it is; for an eight, "to" is the new suit. Says what it did to the others. */
export function play(g, c, to = suit(c), rand = Math.random) {
  const who = g.turn, h = g.hands[who], r = rank(c); h.splice(h.indexOf(c), 1); g.pile.push(c); g.suit = r === EIGHT ? to : suit(c); g.drew = false; const e = { who, c, r }; if (!h.length) { g.over = who; return e; }
  if (r === ACE && g.n > 2) { g.dir = -g.dir; e.turned = true; } if (r === TWO) { e.hit = after(g); Object.assign(e, take(g, e.hit, 2, rand)); } if (r === QUEEN || (r === ACE && g.n === 2)) e.skip = after(g); g.turn = after(g, who, e.hit === undefined && e.skip === undefined ? 1 : 2); fill(g, rand); return e;
}
/** Nothing to play: one card from the stock. It may be played at once; otherwise the turn goes on with pass(). */
export function draw(g, rand = Math.random) { const e = take(g, g.turn, 1, rand); g.drew = true; return e; }
export function pass(g) { g.drew = false; g.turn = after(g); }
/** A round for two people in different places. The host's number of chance deals the cards; first: the seat that begins; me: the seat of this page, which sees itself as player 0. */
export function duet(seed, first, me) { const g = deal(2, first, rng(seed)); if (me) { g.hands.reverse(); g.turn = 1 - g.turn; } g.seed = seed; g.count = 0; return g; }
/** One step of such a round, the same on both pages: "c23" plays a card, "c7.2" an eight that asks for color 2, "d" takes a card, "p" passes. Says what play() or draw() say, or null if it is not allowed. */
export function step(g, text) {
  const rand = rng(g.seed + 7919 * (g.count + 1)); let e = null; if (g.over >= 0) return null; if (text === 'd') { if (!g.drew) e = draw(g, rand); } else if (text === 'p') { if (g.drew) { pass(g); e = {}; } } else { const [, c, to] = /^c(\d+)(?:\.([0-3]))?$/.exec(text) || []; if (c && g.hands[g.turn].includes(+c) && fits(g, +c)) e = play(g, +c, to ? +to : undefined, rand); }
  if (e) g.count++; return e;
}
/** What the cards left in a hand are worth to the winner. */
export const points = h => h.reduce((a, c) => { const r = rank(c); return a + (r === EIGHT ? 50 : r > 10 ? 10 : r); }, 0);
/** The suit a player holds most of. */
export const favorite = (h, luck = Math.random) => { const n = [0, 0, 0, 0]; for (const c of h) if (rank(c) !== EIGHT) n[suit(c)] += 1 + (rank(c) > 9 ? .3 : 0); const m = Math.max(...n), b = n.map((x, i) => [x, i]).filter(x => x[0] === m); return b[luck() * b.length | 0][1]; };
/** The computer's card, or -1 to draw. */
export function choose(g, luck = Math.random) {
  const who = g.turn, h = g.hands[who], L = playable(g, who); if (!L.length) return -1; const near = g.hands[after(g)].length, many = [0, 0, 0, 0]; for (const c of h) many[suit(c)]++; let best = -1, bv = -1e9;
  for (const c of L) { const r = rank(c); let v = luck() * 3 + (r === EIGHT ? (h.length < 3 ? 6 : -22) : many[suit(c)] * 2 + Math.min(r, 10) * .35); if (r === TWO) v += near < 4 ? 16 : 4; if (r === QUEEN) v += near < 3 ? 13 : 3; if (r === ACE) v += near < 3 ? (g.n > 2 && g.hands[after(g, who, -1)].length < near ? -8 : 11) : 1; if (v > bv) { bv = v; best = c; } } return best;
}

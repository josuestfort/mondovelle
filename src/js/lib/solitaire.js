// Solitaire (Klondike): the rules. Cards are numbered as in eights.js. A place is "s" (stock), "w" (waste), "f0" to "f3" (foundations by suit) or "t0" to "t6" (columns).
import { rng, shuffle } from './rng.js';
export const rank = c => c % 13 + 1, suit = c => c / 13 | 0, red = c => suit(c) === 1 || suit(c) === 2;
export function deal(seed, draw = 1) { const d = shuffle(Array.from({ length: 52 }, (_, i) => i), rng(seed)), t = []; for (let i = 0; i < 7; i++) t.push(d.splice(0, i + 1)); return { seed, draw, t, down: [0, 1, 2, 3, 4, 5, 6], s: d, w: [], f: [0, 0, 0, 0], n: 0 }; } // s: the last one is on top; down: how many cards of a column still lie face down
export const copy = g => ({ ...g, t: g.t.map(c => [...c]), down: [...g.down], s: [...g.s], w: [...g.w], f: [...g.f] });
export const won = g => g.f.every(n => n === 13), ready = g => !g.s.length && !g.w.length && g.down.every(n => !n);
/** Turns the next one or three cards; an empty stock is filled again from the waste. */
export function turn(g) { if (!g.s.length) { if (!g.w.length) return false; g.s = g.w.reverse(); g.w = []; } else for (let i = 0; i < g.draw && g.s.length; i++) g.w.push(g.s.pop()); g.n++; return true; }
/** The cards that move together when this one is picked up, or null. */
export function lift(g, from, i) { if (from === 'w') return g.w.length ? [g.w[g.w.length - 1]] : null; if (from[0] === 'f') { const s = +from[1]; return g.f[s] ? [s * 13 + g.f[s] - 1] : null; } const k = +from[1], c = g.t[k]; return i >= g.down[k] && i < c.length ? c.slice(i) : null; }
export function fits(g, cards, to) { const c = cards[0]; if (to[0] === 'f') return cards.length === 1 && suit(c) === +to[1] && g.f[suit(c)] === rank(c) - 1; if (to[0] !== 't') return false; const t = g.t[+to[1]]; if (!t.length) return rank(c) === 13; const u = t[t.length - 1]; return red(u) !== red(c) && rank(u) === rank(c) + 1; }
/** Moves the card at place i of "from", with everything on it. True if a hidden card was turned over by it. */
export function move(g, from, i, to) {
  const cards = lift(g, from, i); if (!cards || from === to || !fits(g, cards, to)) return null; let shown = false; if (from === 'w') g.w.pop(); else if (from[0] === 'f') g.f[+from[1]]--; else { const k = +from[1]; g.t[k].length -= cards.length; if (g.t[k].length && g.down[k] === g.t[k].length) { g.down[k]--; shown = true; } }
  if (to[0] === 'f') g.f[+to[1]]++; else g.t[+to[1]].push(...cards); g.n++; return { shown };
}
/** Where a tapped card should go: up to its foundation if it is alone, else onto a column; an empty column only if that helps. */
export function best(g, from, i) {
  const cards = lift(g, from, i); if (!cards) return null; const up = 'f' + suit(cards[0]); if (cards.length === 1 && from[0] !== 'f' && fits(g, cards, up)) return up; const L = [0, 1, 2, 3, 4, 5, 6].map(k => 't' + k).filter(to => to !== from && fits(g, cards, to)); const full = L.find(to => g.t[+to[1]].length); if (full) return full; return from[0] === 't' && !i ? null : L[0] || null;
}
/** Moves worth making, the most useful first; for the hint. */
export function useful(g) {
  const o = [], add = (v, from, i, to) => o.push({ v, from, i, to }), low = Math.min(...g.f); if (g.w.length) { const c = g.w[g.w.length - 1]; for (const to of ['f' + suit(c), ...g.t.map((_, k) => 't' + k)]) if (fits(g, [c], to)) add(to[0] === 'f' ? (rank(c) <= low + 2 ? 90 : 48) : 45, 'w', 0, to); }
  g.t.forEach((t, k) => { if (!t.length) return; const l = t.length - 1, c = t[l]; if (l >= g.down[k] && fits(g, [c], 'f' + suit(c))) add(rank(c) <= low + 2 ? 95 : g.down[k] === l && l ? 70 : 50, 't' + k, l, 'f' + suit(c)); const i = g.down[k], run = t.slice(i); for (let j = 0; j < 7; j++) if (j !== k && fits(g, run, 't' + j) && (i || g.t[j].length)) add(i ? 60 + i : 40, 't' + k, i, 't' + j); }); return o.sort((a, b) => b.v - a.v);
}
/** One card more to the foundations, when nothing is hidden any more. */
export function finish(g) { for (let k = 0; k < 7; k++) { const t = g.t[k]; if (t.length && fits(g, [t[t.length - 1]], 'f' + suit(t[t.length - 1]))) { const to = 'f' + suit(t[t.length - 1]); return { from: 't' + k, i: t.length - 1, to }; } } return null; }

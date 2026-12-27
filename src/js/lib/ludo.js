// Ludo: the board and the rules. A pawn's place is a number: -1 in the yard, 0 to 50 on the track (counted from its own start), 51 to 55 in its own lane, 56 home.
export const HOME = 56, SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
/** The 52 squares of the track as [row, column] on a board of 15 by 15, clockwise, from the start square of the seat at the bottom left. */
export const TRACK = (() => { const o = [], go = (r, c, dr, dc, n) => { for (let i = 0; i < n; i++) o.push([r + dr * i, c + dc * i]); }; go(13, 6, -1, 0, 5); go(8, 5, 0, -1, 6); go(7, 0, 0, 0, 1); go(6, 0, 0, 1, 6); go(5, 6, -1, 0, 6); go(0, 7, 0, 0, 1); go(0, 8, 1, 0, 6); go(6, 9, 0, 1, 6); go(7, 14, 0, 0, 1); go(8, 14, 0, -1, 6); go(9, 8, 1, 0, 6); go(14, 7, 0, 0, 1); go(14, 6, 0, 0, 1); return o; })();
const turn = ([r, c], n) => { for (; n > 0; n--) [r, c] = [c, 14 - r]; return [r, c]; }; // a quarter turn clockwise for each seat after the first
const YARD = [[10.4, 1.4], [10.4, 3.6], [12.6, 1.4], [12.6, 3.6]];
/** Where a pawn stands, as [row, column]. Seats go clockwise from the bottom left: 0, 1, 2, 3. */
export function spot(seat, pos, k = 0) { if (pos < 0) return turn(YARD[k], seat); if (pos <= 50) return TRACK[(pos + 13 * seat) % 52]; if (pos < HOME) return turn([13 - (pos - 51), 7], seat); return turn([8.02 + (k > 1 ? .32 : 0), 7 + [-.38, .38, -.38, .38][k]], seat); }
export const cell = (seat, pos) => pos >= 0 && pos <= 50 ? (pos + 13 * seat) % 52 : -1;
/** kinds: for each of the four seats 'me', 'cpu', 'friend' or null (nobody). */
export const start = (kinds, pawns = 4) => ({ kinds, pos: kinds.map(k => k ? Array(pawns).fill(-1) : null), turn: kinds.findIndex(Boolean), six: 0, done: [], moves: 0 });
/** Two pawns of one color on a square protect each other: nobody else can land there. On a safe square everybody can stand. */
const wall = (g, seat, c) => !SAFE.has(c) && g.pos.some((p, s) => p && s !== seat && p.filter(x => cell(s, x) === c).length > 1);
export const can = (g, seat, k, die) => { const p = g.pos[seat][k]; if (p === HOME) return false; if (p < 0) return die === 6; const n = p + die; if (n > HOME) return false; const c = cell(seat, n); return c < 0 || !wall(g, seat, c); };
export const options = (g, die, seat = g.turn) => g.pos[seat].map((_, k) => k).filter(k => can(g, seat, k, die));
/** Moves a pawn. Says which places it passed, whom it sent home, and whether the player throws again. */
export function move(g, k, die) {
  const s = g.turn, p = g.pos[s], a = p[k], b = a < 0 ? 0 : a + die, way = a < 0 ? [0] : Array.from({ length: die }, (_, i) => a + i + 1); p[k] = b; g.moves++; const c = cell(s, b), hit = [];
  if (c >= 0 && !SAFE.has(c)) g.pos.forEach((q, t) => { if (q && t !== s) q.forEach((x, j) => { if (cell(t, x) === c) { hit.push([t, j, x]); q[j] = -1; } }); });
  const home = b === HOME, all = p.every(x => x === HOME); if (all && !g.done.includes(s)) g.done.push(s); return { seat: s, k, way, hit, home, all, again: !all && (die === 6 || hit.length > 0 || home) };
}
/** The next seat that still has pawns on the way. */
export function next(g) { g.six = 0; for (let i = 1; i <= 4; i++) { const s = (g.turn + i) % 4; if (g.kinds[s] && !g.done.includes(s)) { g.turn = s; return s; } } return g.turn; }
/** Plays a list of throws ("r", with the host's number of chance) and choices ("k2"), the way both pages do when two people play from different places; seat 0 of the list sits at the
 * bottom left, seat 1 at the top right. Gives back the number on the die if a choice is still open, 0 if the next throw is due, and -1 if the list breaks the rules. */
export const pips = r => r % 6 + 1, open = (g, die) => { const O = options(g, die), p = g.pos[g.turn]; return O.some(k => p[k] !== p[O[0]]); };
export function replay(g, list) {
  let n = 0; for (const { seat, text, r } of list) {
    if (seat * 2 !== g.turn || g.done.length) return -1; let k; if (n) { k = +text.slice(1); if (text[0] !== 'k' || !options(g, n).includes(k)) return -1; } else {
      if (text !== 'r') return -1; n = pips(r); if (n === 6) g.six++; if (g.six > 2) { next(g); n = 0; continue; } const O = options(g, n); if (!O.length) { if (n !== 6) next(g); n = 0; continue; } if (open(g, n)) continue; k = O[0]; }
    const e = move(g, k, n); n = 0; if (!e.again) next(g);
  } return n;
}
/** How many rival pawns could reach this place with their next throw. */
export function danger(g, seat, pos) { const c = cell(seat, pos); if (c < 0 || SAFE.has(c)) return 0; let n = 0; g.pos.forEach((q, s) => { if (q && s !== seat) for (const x of q) { if (x < 0 || x > 50) continue; const d = (c - cell(s, x) + 52) % 52; if (d > 0 && d < 7 && x + d <= 50) n++; } }); return n; }
/** The computer's choice among the pawns that can move. */
export function choose(g, die, luck = Math.random) {
  const s = g.turn, p = g.pos[s]; let best = -1, bv = -1e9; for (const k of options(g, die)) {
    const a = p[k], b = a < 0 ? 0 : a + die, c = cell(s, b); let v = luck() * 4 + b * .12; if (b === HOME) v += 46; else if (b > 50 && a <= 50) v += 26; else if (a > 50) v -= 12; if (a < 0) v += 34; if (c >= 0 && SAFE.has(c)) v += 14;
    if (c >= 0 && !SAFE.has(c)) g.pos.forEach((q, t) => { if (q && t !== s) for (const x of q) if (cell(t, x) === c) v += 42 + x * .8; }); const pair = p.some((x, j) => j !== k && x === b && c >= 0); if (pair) v += 12; else v -= danger(g, s, b) * (7 + b * .42); if (a >= 0 && a <= 50 && !p.some((x, j) => j !== k && x === a)) v += danger(g, s, a) * (6 + a * .4); if (v > bv) { bv = v; best = k; }
  } return best;
}

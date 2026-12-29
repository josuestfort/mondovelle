// Dominoes: the 28 tiles, three games, computer players, and where each tile of the line lies on the table. No page in here, so that all of it can be tested.
//   draw    who cannot play takes tiles from the stock until one fits          block   nobody takes tiles; who cannot play passes
//   fives   like draw, and whoever makes the open ends add up to a multiple of five gets those points at once
import { rng, shuffle } from './rng.js';
export const TILES = []; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) TILES.push([a, b]);
export const low = t => TILES[t][0], high = t => TILES[t][1], dots = t => TILES[t][0] + TILES[t][1], double = t => TILES[t][0] === TILES[t][1], has = (t, v) => TILES[t][0] === v || TILES[t][1] === v, title = t => double(t) ? `the double ${TILES[t][0]}` : `${TILES[t][1]} and ${TILES[t][0]}`;
export const tile = (a, b) => TILES.findIndex(t => t[0] === Math.min(a, b) && t[1] === Math.max(a, b)), sum = hand => hand.reduce((s, t) => s + dots(t), 0);
/** How many tiles everybody gets: seven, but five if three or four people draw from the stock. */
export const share = (mode, n) => mode === 'block' || n === 2 ? 7 : 5;
/** Seats 0 and 2 against seats 1 and 3. */
export const side = (g, i) => g.team ? i % 2 : i;

/**
 * A new round. first: who begins, or -1 for whoever holds the highest double (if there is none, the heaviest tile); that tile then has to be played.
 * line: the tiles from left to right, as { t, a, b, n }: a is the number that points to the left, n says when it was played. ends: the open numbers, left and right.
 */
export function deal(mode, n, { team = false, first = -1, rand = Math.random } = {}) {
  const deck = shuffle([...TILES.keys()], rand), k = share(mode, n), hands = Array.from({ length: n }, (_, i) => deck.slice(i * k, i * k + k)); let must = -1, turn = first;
  if (first < 0) { const all = hands.flatMap((h, i) => h.map(t => [t, i])).sort((x, y) => double(y[0]) - double(x[0]) || dots(y[0]) - dots(x[0]) || high(y[0]) - high(x[0])); [must, turn] = all[0]; }
  return { mode, n, team, hands, stock: deck.slice(n * k), line: [], ends: [], turn, must, passed: 0, voids: Array.from({ length: n }, () => []), over: -1, stuck: false, got: Array(n).fill(0) };
}
/** All that the hand of a player can do now: [tile, end]; end 0 is the left one, 1 the right one. */
export function moves(g, i = g.turn) {
  const hand = g.hands[i]; if (g.over >= 0 || g.stuck) return []; if (!g.line.length) return (g.must >= 0 ? hand.filter(t => t === g.must) : hand).map(t => [t, 1]);
  const out = []; for (const t of hand) for (const e of [0, 1]) if (has(t, g.ends[e])) out.push([t, e]); return out;
}
/** What the open ends are worth: a double at an end counts with both halves. */
export function count(g) { const L = g.line; if (!L.length) return 0; const l = L[0], r = L[L.length - 1]; if (L.length === 1) return dots(l.t); return (double(l.t) ? 2 : 1) * l.a + (double(r.t) ? 2 : 1) * r.b; }
const after = g => (g.turn + 1) % g.n;
/** Plays a tile at one end. Says what came of it: { t, end, five: points for a multiple of five }. */
export function play(g, t, end = 1) {
  const i = g.turn, h = g.hands[i], [x, y] = TILES[t], n = g.line.length; h.splice(h.indexOf(t), 1); g.must = -1; g.passed = 0;
  if (!n) { g.line.push({ t, a: x, b: y, n }); g.ends = [x, y]; } else if (end) { const v = g.ends[1], b = x === v ? y : x; g.line.push({ t, a: v, b, n }); g.ends[1] = b; } else { const v = g.ends[0], a = x === v ? y : x; g.line.unshift({ t, a, b: v, n }); g.ends[0] = a; }
  const e = { i, t, end, five: 0 }; if (g.mode === 'fives') { const c = count(g); if (c && c % 5 === 0) { e.five = c; g.got[i] += c; } }
  if (!h.length) g.over = i; else { g.turn = after(g); if (blocked(g)) close(g); } return e;
}
/** Nobody holds a tile that fits, and there is nothing left to draw. */
const blocked = g => (g.mode === 'block' || !g.stock.length) && g.hands.every(h => !h.some(t => has(t, g.ends[0]) || has(t, g.ends[1])));
/** A blocked round goes to whoever holds the fewest dots (to the pair with the fewest, if two play against two). If that is shared, nobody wins it. */
function close(g) { const S = new Map(); g.hands.forEach((h, i) => S.set(side(g, i), (S.get(side(g, i)) || 0) + sum(h))); const m = Math.min(...S.values()), best = [...S].filter(([, v]) => v === m).map(([k]) => k); g.stuck = true; if (best.length === 1) { const own = [...g.hands.keys()].filter(i => side(g, i) === best[0]); g.over = own.sort((a, b) => sum(g.hands[a]) - sum(g.hands[b]))[0]; } }
export const canDraw = g => g.mode !== 'block' && g.stock.length > 0;
/** Takes a tile from the stock; the turn stays. */
export function draw(g) { const i = g.turn, t = g.stock.pop(); g.hands[i].push(t); g.voids[i] = []; if (!g.stock.length && blocked(g)) close(g); return t; }
/** Has nothing that fits. The others now know which numbers are missing in this hand. */
export function pass(g) { const i = g.turn; for (const v of g.ends) if (!g.voids[i].includes(v)) g.voids[i].push(v); g.passed++; g.turn = after(g); }
/** The end of a round: who gets how many points. In a game of fives the dots are rounded to the nearest five. */
export function score(g) {
  if (g.over < 0) return { who: -1, points: 0 }; const w = side(g, g.over), rest = g.hands.reduce((s, h, i) => s + (side(g, i) === w ? 0 : sum(h)), 0); return { who: g.over, points: g.mode === 'fives' ? Math.round(rest / 5) * 5 : rest };
}

/* ---- computer players ---- */
const copy = g => ({ ...g, hands: g.hands.map(h => [...h]), stock: [...g.stock], line: g.line.map(x => x), ends: [...g.ends], voids: g.voids.map(v => [...v]), got: [...g.got] });
/** A quick look at a move: heavy tiles and doubles first, and keep numbers in the hand that fit both ends afterwards. */
function taste(g, [t, end], rand) {
  const i = g.turn, rest = g.hands[i].filter(x => x !== t), v = g.line.length ? (g.ends[end] === low(t) ? high(t) : low(t)) : -1, open = g.line.length ? [v, g.ends[1 - end]] : TILES[t]; let s = dots(t) * .9 + (double(t) ? 4 : 0) + rand() * 1.5; for (const e of open) s += rest.filter(x => has(x, e)).length * 1.7;
  if (g.line.length) for (let k = 1; k < g.n; k++) { const j = (i + k) % g.n, foe = side(g, j) !== side(g, i), miss = open.filter(e => g.voids[j].includes(e)).length; s += miss * (foe ? k === 1 ? 4 : 2 : -3); } if (g.mode === 'fives') { const h = copy(g), e = play(h, t, end); s += e.five * 1.6; } return s;
}
/** Plays a round to its end with everybody following the quick look, and says how it went for player i. */
function finish(g, i, rand) {
  const me = side(g, i), was = g.got.reduce((s, x, j) => s + (side(g, j) === me ? x : -x / (g.team ? 1 : g.n - 1)), 0); for (let k = 0; k < 160 && g.over < 0 && !g.stuck; k++) { const M = moves(g); if (!M.length) { if (canDraw(g)) draw(g); else pass(g); continue; } let best = M[0], b = -1e9; for (const m of M) { const t = m[0], s = dots(t) + (double(t) ? 3 : 0) + rand() * 7; if (s > b) { b = s; best = m; } } play(g, best[0], best[1]); }
  const r = score(g), now = g.got.reduce((s, x, j) => s + (side(g, j) === me ? x : -x / (g.team ? 1 : g.n - 1)), 0); return (r.who < 0 ? 0 : side(g, r.who) === me ? r.points + 12 : -r.points - 12) + now - was;
}
/** The tiles that player i cannot see, dealt out again at random, but nobody gets a number that they are known to miss. */
function guess(g, i, rand) {
  const h = copy(g), pool = shuffle([...g.stock, ...g.hands.flatMap((x, j) => j === i ? [] : x)], rand), order = [...g.hands.keys()].filter(j => j !== i).sort((a, b) => g.voids[b].length - g.voids[a].length);
  for (const j of order) { const want = g.hands[j].length, hand = []; for (let k = 0; k < pool.length && hand.length < want;) if (g.voids[j].some(v => has(pool[k], v))) k++; else hand.push(pool.splice(k, 1)[0]); while (hand.length < want) hand.push(pool.pop()); h.hands[j] = hand; } h.stock = pool; return h;
}
/** level 0: any tile that fits. 1: the quick look. 2: tries every move in many possible deals. Gives [tile, end], or null if nothing fits. */
export function choose(g, level = 1, { rand = Math.random, tries = 160, ms = 160 } = {}) {
  const M = moves(g); if (M.length < 2) return M[0] || null; if (!level) return M[rand() * M.length | 0]; const T = M.map(m => [taste(g, m, rand), m]).sort((a, b) => b[0] - a[0]); if (level === 1) return T[0][1];
  const i = g.turn, S = T.map(([s]) => s * .4), stop = Date.now() + ms; let k = 0; for (; k < tries && (k < 12 || Date.now() < stop); k++) { const h = guess(g, i, rand), seed = rand() * 2 ** 31 | 0; T.forEach(([, m], j) => { const x = copy(h), e = play(x, m[0], m[1]); S[j] += e.five + finish(x, i, rng(seed)); }); } return T[S.indexOf(Math.max(...S))][1];
}

/* ---- two people in two places (far.js) ---- */
/** A round from the host's number of chance: "me" is the seat of this page, which sees itself as player 0. */
export function duet(mode, seed, first, me) { const g = deal(mode, 2, { first, rand: rng(seed) }); if (me) { g.hands.reverse(); g.turn = 1 - g.turn; } return g; }
/** One step of such a round, the same on both pages: "t12.0" plays tile 12 at the left end, "d" takes a tile, "p" passes. Null if it is not allowed. */
export function step(g, text) {
  if (g.over >= 0 || g.stuck) return null; const M = moves(g); if (text === 'd') return !M.length && canDraw(g) ? { drew: draw(g) } : null; if (text === 'p') { if (M.length || canDraw(g)) return null; pass(g); return {}; }
  const [, t, e] = /^t(\d+)\.([01])$/.exec(text) || []; return t && M.some(m => m[0] === +t && m[1] === +e) ? play(g, +t, +e) : null;
}

/* ---- the line on the table ---- */
/**
 * Where the tiles of the line lie, in units of half a tile. The first tile lies in the middle. The right arm runs to the right, turns down at the edge and comes back below; the left arm is the
 * same picture turned by half a circle, so it goes to the left and then up. A double lies across if there is room for it: not in a corner, and not right above or below another double, where it would
 * seem to belong to the wrong row. A tile that lies on the table never moves again when others follow.
 * wide: units from edge to edge. Gives { at: for each tile { x, y (its middle), lie (or upright), turned (its a-side points right or down) }, next: for both ends, where the next tile would go,
 * and next[e].two for a double; box: [left, top, right, bottom] of all that }.
 */
const GAP = .05, edge = p => [p.x - (p.lie ? 1 : .5), p.y - (p.lie ? .5 : 1), p.x + (p.lie ? 1 : .5), p.y + (p.lie ? .5 : 1)];
export function layout(line, wide) {
  const at = line.map(() => null), order = [...line.keys()].sort((i, j) => line[i].n - line[j].n), root = order[0], lim = wide / 2 - 1 - GAP; if (root === undefined) { const p = { x: 0, y: 0, lie: true, turned: false }, q = { ...p, two: { ...p, lie: false } }; return { at, next: [q, q], box: edge(p) }; }
  const put = (d, p) => d > 0 ? p : { ...p, x: -p.x, y: -p.y }, dbl = double(line[root].t), arms = [-1, 1].map(d => ({ d, x: dbl ? .5 : 1, y: 0, dir: 1, corner: false, last: null })); at[root] = { x: 0, y: 0, lie: !dbl, turned: false };
  /** Where an arm goes on: [the place, what the arm looks like afterwards]. */
  const spot = (m, two) => {
    if (m.corner) { const back = -m.dir; return [{ x: m.x + back * .5, y: m.y + .5, lie: true, turned: back < 0 }, { ...m, x: m.x + back * 1.5, y: m.y + .5, dir: back, corner: false }]; } // below the tile in the corner; m.y is where that one ends
    if (two && m.x * m.dir + 1 + 2 + 2 * GAP <= lim + 1e-6) { const p = { x: m.x + m.dir * (GAP + .5), y: m.y, lie: false, turned: false }, [l, t, r, b] = edge(put(m.d, p)); if (at.every((q, i) => { if (!q || i === m.last) return true; const [L, T, R, B] = edge(q); return Math.min(r, R) - Math.max(l, L) < .05 || Math.max(t - B, T - b) > .3; })) return [p, { ...m, x: m.x + m.dir * (1 + GAP) }]; }
    if (m.x * m.dir + 2 + GAP <= lim + 1e-6) return [{ x: m.x + m.dir * (1 + GAP), y: m.y, lie: true, turned: m.dir < 0 }, { ...m, x: m.x + m.dir * (2 + GAP) }];
    const x = m.x + m.dir * (GAP + .5); return [{ x, y: m.y + .5, lie: false, turned: false }, { ...m, x, y: m.y + 1.5 + GAP, corner: true }];
  };
  for (const m of arms) m.last = root; for (const i of order.slice(1)) { const k = i > root ? 1 : 0, [p, m] = spot(arms[k], double(line[i].t)); at[i] = put(m.d, p); arms[k] = { ...m, last: i }; }
  const next = arms.map(m => ({ ...put(m.d, spot(m, false)[0]), two: put(m.d, spot(m, true)[0]) })), all = [...at, ...next, ...next.map(n => n.two)].map(edge); return { at, next, box: [0, 1, 2, 3].map(k => Math[k < 2 ? 'min' : 'max'](...all.map(e => e[k]))) };
}
/** The best number of units from edge to edge for a table of this shape, so that even the longest line stays large. */
export function units(w, h) { let best = 12, b = 0; for (let k = 10; k <= 30; k++) { const rows = Math.ceil(52 / (k - 1.5)), u = Math.min(w / k, h / (2.05 * (rows - 1) + 2)); if (u > b) { b = u; best = k; } } return best; }

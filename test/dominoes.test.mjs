// The rules of dominoes, the picture of the line, the computer players, and two pages that play one online game.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as D from '../src/js/lib/dominoes.js'; import { rng } from '../src/js/lib/rng.js';
const MODES = ['draw', 'block', 'fives'], edge = p => [p.x - (p.lie ? 1 : .5), p.y - (p.lie ? .5 : 1), p.x + (p.lie ? 1 : .5), p.y + (p.lie ? .5 : 1)], apart = (a, b) => a[2] <= b[0] + 1e-6 || b[2] <= a[0] + 1e-6 || a[3] <= b[1] + 1e-6 || b[3] <= a[1] + 1e-6;
/** The middle of one half of a tile on the table. */
const half = (p, side) => { const s = (side === 'a' ? -.5 : .5) * (p.turned ? -1 : 1); return p.lie ? [p.x + s, p.y] : [p.x, p.y + s]; };
/** Plays a round to its end with whatever comes. */
const run = (g, R, see = () => {}) => { let n = 0; while (g.over < 0 && !g.stuck) { assert.ok(++n < 300, 'a round ends'); const M = D.moves(g); if (M.length) { const m = M[R() * M.length | 0]; see(D.play(g, m[0], m[1]), m); } else if (D.canDraw(g)) D.draw(g); else D.pass(g); } return g; };

test('dominoes: 28 tiles, dealt out fairly, and the right one begins', () => {
  assert.equal(new Set(D.TILES.map(String)).size, 28); assert.equal(D.TILES.reduce((s, [a, b]) => s + a + b, 0), 168); assert.equal(D.title(D.tile(3, 3)), 'the double 3');
  for (const mode of MODES) for (const n of [2, 3, 4]) for (let i = 0; i < 60; i++) {
    const g = D.deal(mode, n, { team: n === 4 && i % 2 === 1, first: i % 3 ? i % n : -1, rand: rng(i * 17 + n) }), all = g.hands.flat(); assert.equal(new Set([...all, ...g.stock]).size, 28); assert.ok(g.hands.every(h => h.length === g.hands[0].length));
    if (g.must >= 0) { const two = all.filter(D.double), heavy = (a, b) => D.dots(b) - D.dots(a) || D.high(b) - D.high(a); assert.equal(g.must, (two.length ? two : all).sort(heavy)[0]); assert.ok(g.hands[g.turn].includes(g.must)); assert.deepEqual(D.moves(g).map(m => m[0]), [g.must]); } else assert.equal(g.turn, i % n);
  }
});

test('dominoes: whole rounds. Numbers match, no tile is lost, and the points are right', () => {
  let stuck = 0, shared = 0, five = 0; for (const mode of MODES) for (const n of [2, 3, 4]) for (let i = 0; i < 250; i++) {
    const R = rng(i * 31 + n), g = D.deal(mode, n, { team: n === 4 && i % 2 === 1, first: i % 3 ? i % n : -1, rand: R }); run(g, R, e => {
      const L = g.line; L.forEach((x, k) => { assert.deepEqual([Math.min(x.a, x.b), Math.max(x.a, x.b)], D.TILES[x.t]); if (k) assert.equal(L[k - 1].b, x.a); }); assert.deepEqual(g.ends, [L[0].a, L.at(-1).b]); assert.equal(new Set([...g.hands.flat(), ...g.stock, ...L.map(x => x.t)]).size, 28);
      if (e.five) { five++; assert.equal(e.five, D.count(g)); assert.equal(e.five % 5, 0); } else assert.ok(mode !== 'fives' || D.count(g) % 5 || !D.count(g));
    });
    const r = D.score(g); assert.ok(r.points >= 0 && (mode !== 'fives' || r.points % 5 === 0)); if (!g.stuck) { assert.equal(g.hands[g.over].length, 0); continue; } stuck++; if (g.over < 0) shared++; else if (!g.team) assert.equal(D.sum(g.hands[g.over]), Math.min(...g.hands.map(D.sum)));
    assert.ok(g.hands.flat().every(t => !D.has(t, g.ends[0]) && !D.has(t, g.ends[1]))); assert.ok(mode === 'block' || !g.stock.length, 'nobody passes while there are tiles to take');
  }
  assert.ok(stuck > 100 && shared > 0 && five > 200, 'the test has seen all of it');
});

test('dominoes: the line on the table. Nothing overlaps, nothing moves, and only neighbors seem to touch', () => {
  for (const mode of MODES) for (const n of [2, 3, 4]) for (let i = 0; i < 90; i++) {
    const R = rng(i * 53 + n), g = D.deal(mode, n, { rand: R }), wide = [10, 12, 14, 17, 22][i % 5]; let before = new Map(); run(g, R, () => {
      const L = g.line, P = D.layout(L, wide), box = P.at.map(edge), next = P.next.flatMap(q => [q, q.two]).map(edge); box.forEach((b, k) => { assert.ok(b[0] >= -wide / 2 - 1e-6 && b[2] <= wide / 2 + 1e-6, 'on the table'); for (let j = 0; j < k; j++) assert.ok(apart(b, box[j]), 'one tile on top of another'); for (const z of next) assert.ok(apart(b, z), 'the place for the next tile is free'); });
      for (const [t, p] of before) assert.deepEqual(P.at[L.findIndex(x => x.t === t)], p, 'a tile that lies stays where it is'); before = new Map(L.map((x, k) => [x.t, P.at[k]]));
      const H = L.map((x, k) => [['a', x.a], ['b', x.b]].map(([s, v]) => [...half(P.at[k], s), v])), near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); H.forEach((h, k) => { for (let j = 0; j < k; j++) for (const p of h) for (const q of H[j]) if (near(p, q) < 1.4) assert.ok(k - j === 1 && p[2] === q[2], 'two tiles seem to belong together'); });
      for (let k = 1; k < L.length; k++) { const all = i => [...H[i], [P.at[i].x, P.at[i].y]], A = D.double(L[k - 1].t) ? all(k - 1) : [H[k - 1][1]], B = D.double(L[k].t) ? all(k) : [H[k][0]], d = Math.min(...A.flatMap(p => B.map(q => near(p, q)))); assert.ok(d > .99 && d < 1.06, `neighbors lie side by side ${d}`); }
    });
  }
});

test('dominoes: the computer plays by the rules, and each level is stronger than the one before', () => {
  const match = (A, B, mode, rounds) => { const p = [0, 0]; for (let i = 0; i < rounds; i++) { const g = D.deal(mode, 2, { first: i % 2, rand: rng(i * 7 + 1) }), lv = i & 2 ? [B, A] : [A, B]; while (g.over < 0 && !g.stuck) { const m = D.choose(g, lv[g.turn], { tries: 30, ms: 60 }); if (m) { assert.ok(D.moves(g).some(x => x[0] === m[0] && x[1] === m[1])); D.play(g, m[0], m[1]); } else if (D.canDraw(g)) D.draw(g); else D.pass(g); } const r = D.score(g); [0, 1].forEach(k => { const who = lv[k] === A ? 0 : 1; p[who] += g.got[k] + (r.who === k ? r.points : 0); }); } return p; };
  for (const mode of MODES) { const [m, e] = match(1, 0, mode, 400); assert.ok(m > e, `medium beats easy in ${mode}: ${m} to ${e}`); } const [s, m] = match(2, 1, 'fives', 160); assert.ok(s > m, `strong beats medium: ${s} to ${m}`);
});

test('dominoes online: both pages always show the same table, and nothing against the rules gets through', () => {
  for (let i = 0; i < 400; i++) {
    const mode = MODES[i % 3], R = rng(i), first = i % 4 ? i % 2 : -1, a = D.duet(mode, i * 991 + 7, first, 0), b = D.duet(mode, i * 991 + 7, first, 1);
    while (a.over < 0 && !a.stuck) {
      const M = D.moves(a), t = M.length ? (m => `t${m[0]}.${m[1]}`)(M[R() * M.length | 0]) : D.canDraw(a) ? 'd' : 'p'; assert.match(t, /^[a-z][a-z0-9.]{0,60}$/, 'the web host takes it');
      for (const bad of ['x', '', 't99.0', 't1', M.length ? 'd' : 't0.1', M.length || D.canDraw(a) ? 'p' : 'd']) assert.equal(D.step(structuredClone(a), bad), null, bad);
      assert.ok(D.step(a, t) && D.step(b, t)); assert.deepEqual([a.hands[0], a.hands[1], a.stock, a.line, a.turn, a.got], [b.hands[1], b.hands[0], b.stock, b.line, 1 - b.turn, [b.got[1], b.got[0]]]);
    }
    assert.equal(a.stuck, b.stuck); assert.equal(a.over, b.over < 0 ? -1 : 1 - b.over);
  }
});

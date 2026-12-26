// Mahjong solitaire: the boards, the tiles, and a way to lay them so that every board can be cleared.
import { rng, shuffle } from './rng.js';
// a digit says how many tiles lie on top of each other in that place
const PLAN = {
  cushion: ['Cushion', '112211 122221 123321 123321 123321 122221 112211'], window: ['Window', '222222 201102 212212 323323 212212 201102 222222'], tree: ['Tree', '002200 013310 123321 234432 123321 122221 112211'],
  tower: ['Tower', null], butterfly: ['Butterfly', '23100132 34300343 34311343 13322331 12233221 12222221 23211232 23211232 12111121'], castle: ['Castle', '42222224 20000002 20344302 20444402 20444402 20444402 20344302 20000002 42222224'],
  diamond: ['Diamond', '00022000 00233200 02344320 23444432 24444442 23444432 02344320 00233200 00022000'], stairs: ['Stairs', '01122334 01122334 01122334 43322110 43322110 43322110 01122334 01122334 01122334'], cross: ['Cross', '00344300 00344300 01344310 22233222 22333322 22233222 01344310 00344300 00344300']
};
const rect = (z, x, y, w, h) => Array.from({ length: w * h }, (_, i) => [x + 2 * (i % w), y + 2 * (i / w | 0), z]);
/** Every board as a list of places [x, y, z]; x and y count in half tiles. */
export const BOARDS = Object.fromEntries(Object.entries(PLAN).map(([id, [name, rows]]) => { const at = rows ? rows.split(' ').flatMap((r, y) => [...r].flatMap((n, x) => Array.from({ length: +n }, (_, z) => [2 * x, 2 * y, z]))) : [...rect(0, 0, 0, 8, 9), ...rect(1, 2, 1, 6, 8), ...rect(2, 4, 4, 4, 5), ...rect(3, 6, 7, 2, 2)]; return [id, { id, name, at, w: 2 + Math.max(...at.map(a => a[0])), h: 2 + Math.max(...at.map(a => a[1])), z: 1 + Math.max(...at.map(a => a[2])) }]; }));
export const SHORT = ['cushion', 'window', 'tree'], LONG = ['tower', 'butterfly', 'castle', 'diamond', 'stairs', 'cross'];
/** Tile faces: 0-8 circles, 9-17 bamboo, 18-26 characters, 27-30 winds, 31-33 dragons, 34-37 flowers, 38-41 seasons. Any flower goes with any flower, any season with any season. */
export const same = (a, b) => a === b || (a > 33 && b > 33 && (a < 38) === (b < 38));
const N = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
export const title = f => f < 9 ? `${N[f]} circle${f ? 's' : ''}` : f < 18 ? `${N[f - 9]} bamboo` : f < 27 ? `Character ${N[f - 18].toLowerCase()}` : f < 31 ? ['East', 'South', 'West', 'North'][f - 27] + ' wind' : f < 34 ? ['Red', 'Green', 'White'][f - 31] + ' dragon' : f < 38 ? 'Flower, ' + ['plum', 'orchid', 'chrysanthemum', 'bamboo'][f - 34] : 'Season, ' + ['spring', 'summer', 'fall', 'winter'][f - 38];
const pairs = (n, rand) => { const all = []; for (let f = 0; f < 34; f++) all.push([f, f], [f, f]); const a = shuffle([34, 35, 36, 37], rand), b = shuffle([38, 39, 40, 41], rand); all.push([a[0], a[1]], [a[2], a[3]], [b[0], b[1]], [b[2], b[3]]); return shuffle(all, rand).slice(0, n); };
/** Which neighbors hold a tile down (above), or shut it in (left, right). */
const links = at => at.map(([x, y, z], i) => { const o = { up: [], l: [], r: [] }; at.forEach(([a, b, c], j) => { if (i === j || Math.abs(b - y) > 1) return; if (c === z + 1 && Math.abs(a - x) < 2) o.up.push(j); if (c === z && a === x - 2) o.l.push(j); if (c === z && a === x + 2) o.r.push(j); }); return o; });
export const isFree = (g, i) => g.f[i] >= 0 && !g.net[i].up.some(j => g.f[j] >= 0) && (!g.net[i].l.some(j => g.f[j] >= 0) || !g.net[i].r.some(j => g.f[j] >= 0));
/** Gives the places in "left" their faces by clearing them two by two, backward. That order is then one way to win. */
function fill(net, n, left, faces, rand) {
  for (let go = 0; go < 400; go++) {
    const on = new Uint8Array(n); for (const i of left) on[i] = 1; const f = {}, order = []; const free = i => on[i] && !net[i].up.some(j => on[j]) && (!net[i].l.some(j => on[j]) || !net[i].r.some(j => on[j])); let k = 0;
    for (; k < faces.length; k++) { const L = left.filter(free); if (L.length < 2) break; const a = L[rand() * L.length | 0]; let b; do b = L[rand() * L.length | 0]; while (b === a); f[a] = faces[k][0]; f[b] = faces[k][1]; on[a] = on[b] = 0; order.push([a, b]); } if (k === faces.length) return { f, order };
  } return null;
}
export function lay(id, seed) { const b = BOARDS[id], rand = rng(seed), net = links(b.at), all = b.at.map((_, i) => i), r = fill(net, all.length, all, pairs(all.length / 2, rand), rand), g = { id, seed, net, f: new Int8Array(all.length).fill(-1), way: r.order }; for (const i in r.f) g.f[i] = r.f[i]; return g; }
export const pairsNow = g => { const L = []; for (let i = 0; i < g.f.length; i++) if (isFree(g, i)) L.push(i); const o = []; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) if (same(g.f[L[a]], g.f[L[b]])) o.push([L[a], L[b]]); return o; };
export const count = g => g.f.reduce((a, f) => a + (f >= 0 ? 1 : 0), 0);
/** Lays the tiles that are left anew, again so that they can be cleared. False if their places make that impossible (two last tiles on top of each other). */
export function mix(g, rand = Math.random) {
  const left = [], use = []; g.f.forEach((f, i) => { if (f >= 0) { left.push(i); use.push(f); } }); const p = [], key = f => f > 37 ? 99 : f > 33 ? 98 : f, by = {}; for (const f of shuffle(use, rand)) (by[key(f)] ||= []).push(f); for (const l of Object.values(by)) while (l.length > 1) p.push([l.pop(), l.pop()]); const r = fill(g.net, g.f.length, left, shuffle(p, rand), rand); if (!r) return false; for (const i in r.f) g.f[i] = r.f[i]; g.way = r.order; return true;
}

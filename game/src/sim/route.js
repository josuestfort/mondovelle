// The road from the start to the finish, the land around it, and what lies on it. Forward is -z, right is +x, up is +y. Metres.
import { clamp, mix, smooth, rng, noise, hash } from './math.js';

/** The land beside the road. grade: how fast it climbs. wall: from the edge of the road to the barrier, left and right. hill: height of the land by distance, left and right. surf: 0 smooth asphalt, 1 old asphalt, 2 paving, 3 bridge. */
export const KIND = {
  beach: { grade: .001, wall: [4.5, 7], fence: ['hedge', 'posts'], hill: [d => d * .10 + smooth(40, 260, d) * 46, d => -smooth(8, 46, d) * 9 - smooth(60, 200, d) * 12], rough: [5, 1.2], surf: 0 },
  riviera: { grade: .003, wall: [2.6, 2.6], fence: ['wall', 'balus'], hill: [d => d * .10 + smooth(40, 300, d) * 70, d => -smooth(10, 60, d) * 11], rough: [2.4, 1], surf: 0 },
  causeway: { grade: 0, wall: [2.2, 2.2], fence: ['steel', 'steel'], hill: [d => -smooth(4, 22, d) * 9 + smooth(190, 480, d) * 70, d => -smooth(4, 22, d) * 10 - smooth(60, 200, d) * 8], rough: [1, 1], surf: 3 },
  vines: { grade: .008, wall: [4, 4], fence: ['posts', 'posts'], hill: [d => d * .015 + smooth(110, 420, d) * 90, d => d * .01 + smooth(140, 460, d) * 70], rough: [2.2, 2.2], surf: 0 },
  river: { grade: 0, wall: [1.8, 1.8], fence: ['bridge', 'bridge'], hill: [d => -smooth(4, 16, d) * 9 + smooth(130, 420, d) * 90, d => -smooth(4, 16, d) * 9 + smooth(150, 460, d) * 80], rough: [.6, .6], surf: 3 },
  town: { grade: .006, wall: [2.4, 2.4], fence: ['wall', 'wall'], hill: [d => d * .02 + smooth(90, 380, d) * 90, d => d * .02 + smooth(110, 420, d) * 80], rough: [1.2, 1.2], surf: 2 },
  grove: { grade: .016, wall: [4, 4], fence: ['stone', 'hedge'], hill: [d => d * .07 + smooth(80, 360, d) * 80, d => d * .02 + smooth(110, 400, d) * 70], rough: [3, 2.6], surf: 0 },
  forest: { grade: .036, wall: [3.6, 3.6], fence: ['stone', 'steel'], hill: [d => d * .32 + smooth(60, 300, d) * 90, d => -d * .20 - smooth(20, 160, d) * 30], rough: [6, 6], surf: 1 },
  cliff: { grade: .062, wall: [2.2, 2.6], fence: ['rock', 'steel'], hill: [d => smooth(3, 26, d) * 24 + d * .62, d => -smooth(4, 40, d) * 36 - d * .45], rough: [9, 7], surf: 0 },
  ridge: { grade: .02, wall: [3.4, 3.4], fence: ['stone', 'steel'], hill: [d => -smooth(8, 60, d) * 18 - d * .32, d => -smooth(8, 60, d) * 24 - d * .38], rough: [5, 5], surf: 1 },
  summit: { grade: .006, wall: [4, 4], fence: ['stone', 'steel'], hill: [d => d * .16 + smooth(50, 240, d) * 60, d => -smooth(24, 120, d) * 46], rough: [2.4, 2.4], surf: 0 }
};
export const STAGES = [
  { id: 'coast', name: 'Coast Road', about: 'Fast bends beside the sea, in the morning sun', seed: 412, length: 5000, width: 6.6, base: 5, twist: .56, tight: 120, parts: [['beach', .22], ['riviera', .20], ['causeway', .14], ['beach', .16], ['riviera', .28]] },
  { id: 'valley', name: 'River Valley', about: 'Vineyards, a long bridge and the narrow streets of an old town', seed: 73, length: 5200, width: 6.3, base: 16, twist: .76, tight: 92, parts: [['vines', .20], ['river', .07], ['grove', .18], ['town', .16], ['vines', .15], ['grove', .10], ['town', .14]] },
  { id: 'pass', name: 'Cloud Pass', about: 'Hairpins and cliffs, up to where the clouds lie below you', seed: 2027, length: 5200, width: 6.0, base: 70, twist: 1, tight: 60, parts: [['grove', .10], ['forest', .22], ['cliff', .26], ['ridge', .12], ['cliff', .16], ['summit', .14]] }
];
/** The road of the day: the same for everybody, another one tomorrow. */
export function daily(iso) {
  const R = rng(hash('daily ' + iso)), mood = R.pick(['coast', 'valley', 'pass']), base = STAGES.find(s => s.id === mood), mid = { coast: ['beach', 'riviera', 'causeway', 'grove', 'vines'], valley: ['vines', 'grove', 'town', 'river', 'forest'], pass: ['forest', 'cliff', 'ridge', 'grove', 'cliff'] }[mood];
  const parts = []; let last = ''; for (let i = 0; i < 6; i++) { let k; do k = R.pick(mid); while (k === last); last = k; parts.push([k, k === 'river' ? .07 : R.range(.12, .22)]); } parts.push([{ coast: 'riviera', valley: 'town', pass: 'summit' }[mood], .16]);
  const sum = parts.reduce((a, p) => a + p[1], 0); return { ...base, id: 'daily', mood, day: iso, name: 'Road of the day', about: 'The same new road for everyone, only today', seed: hash('road ' + iso), length: 4700 + Math.round(R() * 5) * 100, twist: R.range(.6, .95), tight: R.range(66, 110), parts: parts.map(([k, w]) => [k, w / sum]) };
}

const DS = 2, TAIL = 160; // metres between two points of the road; points behind the finish line
export function buildRoute(stage) {
  const R = rng(stage.seed), N = noise(stage.seed + 5), n = Math.round(stage.length / DS) + 1 + TAIL, L = (n - 1 - TAIL) * DS, finish = L / DS, mood = stage.mood || stage.id;
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), H = new Float32Array(n), K = new Float32Array(n), B = new Float32Array(n), W = new Float32Array(n), WL = new Float32Array(n), WR = new Float32Array(n), S = new Uint8Array(n), part = new Uint8Array(n);
  const parts = []; { let a = 0; for (const [kind, w] of stage.parts) { const len = Math.round(w * L / DS); parts.push({ kind, a, b: a + len, K: KIND[kind] }); a += len; } parts[parts.length - 1].b = n; }
  for (let i = 0; i < n; i++) part[i] = parts.findIndex(p => i < p.b);
  const kindAt = i => parts[part[clamp(Math.round(i), 0, n - 1)]].kind;

  // bends: the road swings to and fro, but always moves on, so it never crosses itself
  const plan = new Float32Array(n), MAX = 1.04; { let h = 0, s = 0, side = R.sign(); const lay = (len, k) => { for (let i = Math.round(s / DS), e = Math.round((s + len) / DS); i < e && i < n; i++) plan[i] = k; s += len; };
    lay(200, 0); while (s < L - 260) { const kind = kindAt(s / DS), calm = /riviera|town|causeway|river/.test(kind) ? .62 : 1, sharp = kind === 'cliff' ? 1.2 : 1; let to = side * R.range(.3, 1) * MAX * Math.min(1, stage.twist * calm * sharp); if (Math.abs(to - h) < .22) to = -to; const turn = to - h, rad = stage.tight * R.range(.85, 2.1) / (calm * sharp); lay(Math.abs(turn) * rad, Math.sign(turn) / rad); h = to; side = -Math.sign(h || 1) * (R() < .82 ? 1 : -1); lay(R() < .34 ? R.range(150, 260) : R.range(24, 90), 0); }
    if (Math.abs(h) > .05) { const rad = stage.tight * 1.8; lay(Math.abs(h) * rad, -Math.sign(h) / rad); } }
  const blur = (a, w) => { const o = new Float32Array(a.length); let sum = 0; for (let i = -w; i <= w; i++) sum += a[clamp(i, 0, a.length - 1)]; for (let i = 0; i < a.length; i++) { o[i] = sum / (2 * w + 1); sum += a[clamp(i + w + 1, 0, a.length - 1)] - a[clamp(i - w, 0, a.length - 1)]; } return o; };
  K.set(blur(blur(plan, 8), 6)); for (let i = 1; i < n; i++) { H[i] = H[i - 1] + (K[i - 1] + K[i]) / 2 * DS; const h = (H[i] + H[i - 1]) / 2; X[i] = X[i - 1] + Math.sin(h) * DS; Z[i] = Z[i - 1] - Math.cos(h) * DS; }

  // up and down: each kind of land climbs in its own way, and crests make the cars fly
  const grade = blur(blur(Float32Array.from({ length: n }, (_, i) => parts[part[i]].K.grade), 22), 22), roll = blur(Float32Array.from({ length: n }, (_, i) => /vines|grove|forest|ridge/.test(kindAt(i)) ? 1 : /cliff|beach/.test(kindAt(i)) ? .6 : .15), 24); { let y = stage.base; const p = R() * 9; for (let i = 0; i < n; i++) { y += grade[i] * DS; Y[i] = y + roll[i] * (1.9 * Math.sin(i * DS / 92 + p) + .8 * Math.sin(i * DS / 47 + p * 2.3)); } }
  const jumps = []; for (let i = 130, last = -400; i < finish - 90; i++) { if (i - last < 330 || /riviera|town|summit|river|causeway/.test(kindAt(i))) continue; let calm = true; for (let j = i - 24; j < i + 46; j++) if (Math.abs(K[j]) > .0042) { calm = false; break; } if (!calm || R() < .1) continue; last = i; jumps.push(i); const a = R.range(.95, 1.3); for (let j = -15; j <= 10; j++) { const t = j < 0 ? (j + 15) / 15 : 1 - j / 10; Y[i + j] += a * (j < 0 ? t * t * (3 - 2 * t) * .35 + t * .65 : t * t * (3 - 2 * t)); } }
  for (let i = 0; i < n; i++) { const k = parts[part[i]].K; B[i] = clamp(K[i] * 9, -.12, .12); W[i] = stage.width * (/river|causeway/.test(kindAt(i)) ? .94 : 1); WL[i] = k.wall[0]; WR[i] = k.wall[1]; S[i] = k.surf; }
  { const w = blur(W, 8), l = blur(WL, 7), r = blur(WR, 7), b = blur(B, 6); W.set(w); B.set(b); for (let i = 0; i < n; i++) { WL[i] = W[i] + l[i]; WR[i] = W[i] + r[i]; } }

  // the line a good driver takes: outside, inside, outside
  const line = new Float32Array(n); { const a = blur(blur(K, 10), 10), b = blur(blur(K, 26), 26); for (let i = 0; i < n; i++) line[i] = clamp((a[i] * 1.7 - b[i] * .9) * 420, -1, 1) * (W[i] - 2.1); line.set(blur(blur(line, 9), 7)); }

  // finding the place on the road for a point on the map
  const uMax = -Z[n - 1], uStep = 4, uIdx = new Uint16Array(Math.ceil((uMax + 900) / uStep)); { let i = 0; for (let q = 0; q < uIdx.length; q++) { while (i < n - 1 && -Z[i] < q * uStep) i++; uIdx[q] = i; } }
  const at = { i: 0, lat: 0, h: 0, y: 0, nx: 0, ny: 1, nz: 0, surf: 0, on: true };
  /** Fills in: the place along the road (i, in steps of two metres), how far to the right of its middle (lat), and its direction (h). */
  function locate(x, z, i, o = at) {
    if (i === undefined || i < 0) i = uIdx[clamp(Math.floor(-z / uStep), 0, uIdx.length - 1)];
    let j = 0, t = 0; for (let k = 0; k < 6; k++) { j = clamp(Math.floor(i), 0, n - 2); const h = H[j]; t = ((x - X[j]) * Math.sin(h) - (z - Z[j]) * Math.cos(h)) / DS; if (t >= 0 && t < 1) break; i = clamp(j + clamp(t, -40, 40), 0, n - 1.001); if (i === 0 || i >= n - 1.01) { j = clamp(Math.floor(i), 0, n - 2); t = clamp(i - j, 0, 1); break; } }
    t = clamp(t, 0, 1); const h = H[j] + (H[j + 1] - H[j]) * t; o.i = j + t; o.h = h; o.lat = (x - mix(X[j], X[j + 1], t)) * Math.cos(h) + (z - mix(Z[j], Z[j + 1], t)) * Math.sin(h); return o;
  }
  const get = (a, i) => { const j = clamp(Math.floor(i), 0, n - 2), t = clamp(i - j, 0, 1); return a[j] + (a[j + 1] - a[j]) * t; };
  /** The point on the road at step i, lat metres to the right. */
  const spot = (i, lat = 0, up = 0, o = {}) => { const h = get(H, i); o.x = get(X, i) + Math.cos(h) * lat; o.z = get(Z, i) + Math.sin(h) * lat; o.y = get(Y, i) - lat * get(B, i) + up; o.h = h; return o; };

  // the land: rises and falls beside a calm middle line that follows the road
  const uN = Math.ceil((uMax + 1700) / 10), cx = new Float32Array(uN), cy = new Float32Array(uN), ci = new Float32Array(uN); for (let q = 0; q < uN; q++) { const u = q * 10 - 600, i = clamp(uIdx[clamp(Math.floor(u / uStep), 0, uIdx.length - 1)], 0, n - 1); cx[q] = X[i]; cy[q] = Y[i]; ci[q] = u < 0 ? 0 : i; } cx.set(blur(blur(cx, 5), 5)); cy.set(blur(blur(cy, 5), 4));
  const weights = parts.map(p => blur(blur(Float32Array.from({ length: Math.ceil(n / 8) }, (_, i) => i * 8 >= p.a && i * 8 < p.b ? 1 : 0), 5), 4));
  const tmp = { i: 0, lat: 0, h: 0 }, sample = (a, q) => { const j = clamp(Math.floor(q), 0, a.length - 2), t = clamp(q - j, 0, 1); return a[j] + (a[j + 1] - a[j]) * t; };
  /** Height of the open land, without the road. */
  function wild(x, z) {
    const q = (-z + 600) / 10, d = x - sample(cx, q), i = clamp(sample(ci, q), 0, n - 1), side = d < 0 ? 0 : 1, a = Math.abs(d); let h = 0, r = 0;
    for (let k = 0; k < parts.length; k++) { const w = sample(weights[k], i / 8); if (w > .001) { h += w * parts[k].K.hill[side](a); r += w * parts[k].K.rough[side]; } }
    return sample(cy, q) + h + N.fbm(x * .011, z * .011, 4) * r * (.25 + smooth(10, 90, a) * 1.6 + a * .008) + N(x * .06, z * .06) * .35 * smooth(8, 26, a);
  }
  /** Height of the ground beside and under the road. */
  function land(x, z, i) {
    locate(x, z, i, tmp); const j = tmp.i, lat = tmp.lat, edge = lat < 0 ? get(WL, j) : get(WR, j), w = get(W, j), e = Math.abs(lat) - w - .6, road = get(Y, j) - clamp(lat, -edge, edge) * get(B, j) * smooth(edge + 14, edge, Math.abs(lat)); if (e <= 0) return road;
    const reach = 10 + Math.min(22, Math.abs(e) * .25) + edge * .5, t = smooth(edge - w + .6, edge - w + reach, e); return t <= 0 ? road - .04 * Math.min(1, e) : mix(road, wild(x, z), t);
  }
  const bump = (x, z, a) => a ? N(x * .42, z * .42) * a : 0, BUMP = [0, .014, .007, 0];
  /** The ground under a wheel: height, slope, and what it is made of. */
  function ground(x, z, i, o = at) {
    locate(x, z, i, o); const j = Math.floor(o.i), lat = o.lat, a = Math.abs(lat), w = get(W, o.i); o.on = a < w + .35; o.surf = o.on ? S[j] : 4;
    if (a < w + 1.2) { const sl = (Y[Math.min(j + 1, n - 1)] - Y[j]) / DS, b = get(B, o.i), sh = Math.sin(o.h), ch = Math.cos(o.h); o.y = get(Y, o.i) - lat * b + bump(x, z, BUMP[S[j]]) - (o.on ? 0 : .04 * (a - w - .35)); const gx = sl * sh - b * ch, gz = -sl * ch - b * sh, l = 1 / Math.sqrt(1 + gx * gx + gz * gz); o.nx = -gx * l; o.ny = l; o.nz = -gz * l; return o; }
    const e = .4, y = land(x, z, o.i), yx = land(x + e, z, o.i), yz = land(x, z + e, o.i), gx = (yx - y) / e, gz = (yz - y) / e, l = 1 / Math.sqrt(1 + gx * gx + gz * gz); o.y = y + bump(x, z, .035); o.nx = -gx * l; o.ny = l; o.nz = -gz * l; return o;
  }

  // glass marbles fill the boost; the rest is there to be knocked over
  const marbles = [], props = [];
  for (let i = 110; i < finish - 60;) { const lane = R.range(-.66, .66) * W[i], many = 5, gap = 5; if (R() < .8) { const sway = R.range(-1, 1) * 2.6; for (let k = 0; k < many; k++) { const j = i + k * gap, lat = clamp(lane + Math.sin(k / 4 * Math.PI) * sway, -W[j] + 1.2, W[j] - 1.2); marbles.push({ i: j, lat, ...spot(j, lat, .8) }); } i += many * gap; } i += Math.round(R.range(40, 96)); }
  for (const j of jumps) for (let k = 0; k < 4; k++) { const q = j + 3 + k * 4; marbles.push({ i: q, lat: 0, ...spot(q, 0, 2.3 - k * .3) }); }
  for (let i = 150; i < finish - 80;) { const c = Math.floor(i), k = kindAt(i), side = R.sign(), edge = side < 0 ? WL[c] : WR[c], what = R(), type = R.pick({ riviera: ['cone', 'crate'], town: ['crate', 'barrel', 'cone'], summit: ['cone', 'tyre'], beach: ['cone', 'ball', 'barrel'], causeway: ['cone'], river: ['cone'], vines: ['barrel', 'bale'], grove: ['bale', 'crate'], forest: ['barrel', 'cone'], cliff: ['cone', 'tyre'], ridge: ['tyre', 'barrel'] }[k]), many = type === 'cone' ? 5 : type === 'bale' ? 2 : type === 'ball' ? 3 : what < .5 ? 3 : 6, lat = side * R.range(W[c] * .8, edge - .9);
    for (let q = 0; q < many; q++) { const row = many === 6 ? (q < 3 ? q : q < 5 ? q - 2.5 : q - 4) : q % 3, lvl = many === 6 ? (q < 3 ? 0 : q < 5 ? 1 : 2) : 0, j = type === 'cone' ? i + q * 4 : i + (type === 'ball' ? R.range(-1, 1) : 0), l = type === 'cone' ? side * (W[c] - .5) : clamp(lat + (row - 1) * (type === 'bale' ? 1.5 : .86), -WL[c] + .7, WR[c] - .7), s = spot(j, l); props.push({ type, i: j, lat: l, x: s.x, z: s.z, y: s.y, lvl, turn: s.h + (type === 'cone' ? 0 : R.range(-.12, .12)) }); }
    i += Math.round(R.range(50, 130)); }
  return { stage, mood, n, L, DS, X, Y, Z, H, K, B, W, WL, WR, S, line, parts, part, weights, kindAt, get, spot, locate, ground, land, wild, marbles, props, jumps, finish, seed: stage.seed };
}

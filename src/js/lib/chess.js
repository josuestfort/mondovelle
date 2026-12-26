// Chess: the complete rules and a computer player. No page in here, so the same file runs in the page, in a worker and in the tests.
// Squares are numbered 0x88: the row from the top (rank 8) times 16, plus the file. A piece is 1 to 6 (pawn, knight, bishop, rook, queen, king), plus 8 for black.
const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, LET = '.pnbrqk';
const STEP = { [N]: [-33, -31, -18, -14, 14, 18, 31, 33], [B]: [-17, -15, 15, 17], [R]: [-16, -1, 1, 16], [Q]: [-17, -16, -15, -1, 1, 15, 16, 17], [K]: [-17, -16, -15, -1, 1, 15, 16, 17] };
const RIGHTS = new Uint8Array(128).fill(15); RIGHTS[0x70] = 13; RIGHTS[0x77] = 14; RIGHTS[0x74] = 12; RIGHTS[0x00] = 7; RIGHTS[0x07] = 11; RIGHTS[0x04] = 3; // bits: 1 white short, 2 white long, 4 black short, 8 black long
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const name = s => 'abcdefgh'[s & 7] + (8 - (s >> 4)), square = n => (8 - n[1]) * 16 + 'abcdefgh'.indexOf(n[0]);
// a move in one number: from, to, what was taken, what a pawn becomes, and a kind (1 double step, 2 en passant, 3 castling)
export const from = m => m & 127, to = m => m >> 7 & 127, taken = m => m >> 14 & 15, becomes = m => m >> 18 & 7, kind = m => m >> 21 & 3;

/* what a piece is worth on each square, for the middle of the game and for the end; worked out from the center, the rank and the king's shelter */
const MID = [0, 88, 325, 338, 495, 985, 0], END = [0, 112, 300, 318, 530, 960, 0], WEIGHT = [0, 0, 1, 1, 2, 4, 0], VAL = [0, 100, 320, 330, 500, 950, 20000];
const mg = [], eg = []; for (let p = 0; p < 16; p++) { mg.push(new Int16Array(128)); eg.push(new Int16Array(128)); }
for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
  const up = 7 - r, cf = 3.5 - Math.abs(f - 3.5), cr = 3.5 - Math.abs(r - 3.5), c = cf + cr, edge = Math.min(cf, cr), s = r * 16 + f, side = Math.abs(f - 3.5) > 2;
  const m = [0, up === 1 ? (f === 3 || f === 4 ? -14 : side ? 6 : 2) : [0, 0, 2, 8, 20, 34, 52, 0][up] + (cf >= 2 ? [0, 0, 6, 20, 16, 12, 8, 0][up] : 0) + (cf === 3 && up === 3 ? 10 : 0), -48 + c * 10 + (edge < 1 ? -14 : 0) + (up === 5 ? 8 : 0), -20 + c * 5 + (f === r || f === 7 - r ? 7 : 0) + (up === 0 ? -8 : 0), (up === 6 ? 24 : 0) + (up === 0 && cf >= 2 ? 7 : 0) - (side && up ? 6 : 0), -14 + c * 3 - (up > 3 ? 6 : 0), up > 1 ? -46 - up * 6 : up === 1 ? (side ? -8 : -30) : (f === 6 || f === 2 || f === 1 ? 28 : f === 7 || f === 0 ? 14 : f === 4 ? 0 : -14)];
  const e = [0, [0, 4, 6, 14, 30, 62, 108, 0][up], -44 + c * 10, -14 + c * 4, up === 6 ? 12 : 4, -22 + c * 7, -52 + c * 15];
  for (let p = 1; p < 7; p++) { mg[p][s] = MID[p] + m[p]; eg[p][s] = END[p] + e[p]; const t = (7 - r) * 16 + f; mg[p | 8][t] = -mg[p][s]; eg[p | 8][t] = -eg[p][s]; }
}
/* random numbers that name a position, in two halves */
let seed = 20261226; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return t ^ t >>> 14; };
const Z1 = Array.from({ length: 16 }, () => Int32Array.from({ length: 128 }, rnd)), Z2 = Array.from({ length: 16 }, () => Int32Array.from({ length: 128 }, rnd)), ZC = Int32Array.from({ length: 16 }, rnd), ZE = Int32Array.from({ length: 128 }, rnd), ZS = rnd();

export class Chess {
  constructor(fen = START) { this.load(fen); }
  load(fen) {
    const [b, s, c, e, h, n] = fen.split(' '); this.b = new Uint8Array(128); this.kings = [0, 0]; this.mg = this.eg = this.ph = this.k1 = this.k2 = 0; this.past = [];
    b.split('/').forEach((row, r) => { let f = 0; for (const x of row) if (x > '0' && x < '9') f += +x; else this.put(r * 16 + f++, LET.indexOf(x.toLowerCase()) | (x === x.toLowerCase() ? 8 : 0)); });
    this.side = s === 'b' ? 8 : 0; this.castle = [...'KQkq'].reduce((a, x, i) => a | (c.includes(x) ? 1 << i : 0), 0); this.ep = !e || e === '-' ? 0x7f : square(e); this.half = +h || 0; this.full = +n || 1; if (this.side) this.k1 ^= ZS; return this;
  }
  fen() { let o = ''; for (let r = 0; r < 8; r++) { let n = 0; for (let f = 0; f < 8; f++) { const p = this.b[r * 16 + f]; if (!p) n++; else { o += (n || '') + (p & 8 ? LET[p & 7] : LET[p].toUpperCase()); n = 0; } } o += (n || '') + (r < 7 ? '/' : ''); } return `${o} ${this.side ? 'b' : 'w'} ${[...'KQkq'].filter((x, i) => this.castle >> i & 1).join('') || '-'} ${this.ep === 0x7f ? '-' : name(this.ep)} ${this.half} ${this.full}`; }
  put(s, p) { this.b[s] = p; this.mg += mg[p][s]; this.eg += eg[p][s]; this.ph += WEIGHT[p & 7]; this.k1 ^= Z1[p][s]; this.k2 ^= Z2[p][s]; if ((p & 7) === K) this.kings[p >> 3] = s; }
  lift(s) { const p = this.b[s]; this.b[s] = 0; this.mg -= mg[p][s]; this.eg -= eg[p][s]; this.ph -= WEIGHT[p & 7]; this.k1 ^= Z1[p][s]; this.k2 ^= Z2[p][s]; return p; }
  /** Is this square attacked by that side (0 white, 8 black)? */
  hit(s, by) {
    const b = this.b, d = by ? -16 : 16; let t = s + d - 1; if (!(t & 0x88) && b[t] === (P | by)) return true; t = s + d + 1; if (!(t & 0x88) && b[t] === (P | by)) return true;
    for (const x of STEP[N]) if (!((t = s + x) & 0x88) && b[t] === (N | by)) return true; for (const x of STEP[K]) if (!((t = s + x) & 0x88) && b[t] === (K | by)) return true;
    for (const x of STEP[B]) { t = s + x; while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === (B | by) || p === (Q | by)) return true; break; } t += x; } }
    for (const x of STEP[R]) { t = s + x; while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === (R | by) || p === (Q | by)) return true; break; } t += x; } } return false;
  }
  check(side = this.side) { return this.hit(this.kings[side >> 3], side ^ 8); }
  /** All moves by the way the pieces go; some may still leave the king in check. */
  raw(only = false) {
    const b = this.b, me = this.side, out = [], add = (f, t, k = 0, pro = 0, c = b[t]) => { out.push(f | t << 7 | c << 14 | pro << 18 | k << 21); };
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p || (p & 8) !== me) continue; const k = p & 7;
      if (k === P) {
        const d = me ? 16 : -16, last = me ? 7 : 0, go = (t, kd = 0, c = b[t]) => { if (t >> 4 === last) for (const x of [Q, N, R, B]) add(s, t, 0, x); else add(s, t, kd, 0, c); }; let t = s + d;
        if (!b[t] && (!only || t >> 4 === last)) { go(t); if (!only && s >> 4 === (me ? 1 : 6) && !b[t + d]) add(s, t + d, 1); }
        for (const x of [d - 1, d + 1]) if (!((t = s + x) & 0x88)) { if (b[t] ? (b[t] & 8) !== me : false) go(t); else if (t === this.ep) add(s, t, 2, 0, P | me ^ 8); } continue;
      }
      const slide = k === B || k === R || k === Q; for (const x of STEP[k]) { let t = s + x; while (!(t & 0x88)) { const c = b[t]; if (c) { if ((c & 8) !== me) add(s, t); break; } if (!only) add(s, t); if (!slide) break; t += x; } }
      if (k === K && !only) { const h = me ? 0 : 0x70, c = me ? this.castle >> 2 : this.castle, o = me ^ 8; if (s === h + 4 && c & 3 && !this.hit(s, o)) { if (c & 1 && !b[h + 5] && !b[h + 6] && !this.hit(h + 5, o)) add(s, h + 6, 3); if (c & 2 && !b[h + 3] && !b[h + 2] && !b[h + 1] && !this.hit(h + 3, o)) add(s, h + 2, 3); } }
    } return out;
  }
  /** Plays a move. Gives false, with the board as before, if it leaves the own king in check. */
  make(m) {
    const f = m & 127, t = m >> 7 & 127, c = m >> 14 & 15, pro = m >> 18 & 7, k = m >> 21 & 3, me = this.side; this.past.push(m, this.castle, this.ep, this.half, this.k1, this.k2);
    if (c) this.lift(k === 2 ? t + (me ? -16 : 16) : t); const p = this.lift(f); this.put(t, pro ? pro | me : p); if (k === 3) { const h = f & 0x70; t & 4 ? this.put(h + 5, this.lift(h + 7)) : this.put(h + 3, this.lift(h)); }
    this.k1 ^= ZC[this.castle]; this.castle &= RIGHTS[f] & RIGHTS[t]; this.k1 ^= ZC[this.castle] ^ ZS; if (this.ep !== 0x7f) this.k1 ^= ZE[this.ep]; this.ep = 0x7f;
    if (k === 1) { const e = f + t >> 1, foe = P | me ^ 8; if ((!(t + 1 & 0x88) && this.b[t + 1] === foe) || (!(t - 1 & 0x88) && this.b[t - 1] === foe)) { this.ep = e; this.k1 ^= ZE[e]; } }
    this.half = c || (p & 7) === P ? 0 : this.half + 1; if (me) this.full++; this.side ^= 8; if (this.hit(this.kings[me >> 3], this.side)) { this.undo(); return false; } return true;
  }
  undo() {
    const o = this.past; if (!o.length) return 0; const k2 = o.pop(), k1 = o.pop(), half = o.pop(), ep = o.pop(), castle = o.pop(), m = o.pop(), f = m & 127, t = m >> 7 & 127, c = m >> 14 & 15, k = m >> 21 & 3; this.side ^= 8; const me = this.side; if (me) this.full--;
    if (k === 3) { const h = f & 0x70; t & 4 ? this.put(h + 7, this.lift(h + 5)) : this.put(h, this.lift(h + 3)); } const p = this.lift(t); this.put(f, m >> 18 & 7 ? P | me : p); if (c) this.put(k === 2 ? t + (me ? -16 : 16) : t, c); this.half = half; this.ep = ep; this.castle = castle; this.k1 = k1; this.k2 = k2; return m;
  }
  moves() { return this.raw().filter(m => { if (!this.make(m)) return false; this.undo(); return true; }); }
  /** How often this very position has been on the board. */
  times() { let n = 1; const o = this.past; for (let i = o.length - 12, h = this.half; i >= 0 && h > 1; i -= 12, h -= 2) if (o[i + 4] === this.k1 && o[i + 5] === this.k2) n++; return n; }
  /** Too little left on the board for anybody to win. */
  bare() { const x = []; for (let s = 0; s < 120; s++) if (!(s & 0x88) && this.b[s] && (this.b[s] & 7) !== K) x.push([this.b[s] & 7, (s >> 4) + s & 1]); return !x.length || (x.length === 1 && (x[0][0] === N || x[0][0] === B)) || (x.every(y => y[0] === B) && x.every(y => y[1] === x[0][1])); }
  /** Why the game is over, or an empty text. */
  over() { if (!this.moves().length) return this.check() ? 'mate' : 'stalemate'; return this.bare() ? 'bare' : this.half >= 100 ? 'fifty' : this.times() >= 3 ? 'three' : ''; }
  /** The move as people write it down: Nf3, exd5, O-O, e8=Q#. */
  san(m) {
    const f = m & 127, t = m >> 7 & 127, p = this.b[f] & 7, x = m >> 14 & 15; let s;
    if ((m >> 21 & 3) === 3) s = t & 4 ? 'O-O' : 'O-O-O'; else if (p === P) s = (x ? name(f)[0] + 'x' : '') + name(t) + (m >> 18 & 7 ? '=' + LET[m >> 18 & 7].toUpperCase() : '');
    else { const o = this.moves().filter(y => (y >> 7 & 127) === t && (y & 127) !== f && (this.b[y & 127] & 7) === p); s = LET[p].toUpperCase() + (!o.length ? '' : o.every(y => (y & 7) !== (f & 7)) ? name(f)[0] : o.every(y => (y >> 4 & 7) !== f >> 4) ? name(f)[1] : name(f)) + (x ? 'x' : '') + name(t); }
    this.make(m); if (this.check()) s += this.moves().length ? '+' : '#'; this.undo(); return s;
  }
}
export function perft(g, d) { let n = 0; for (const m of g.raw()) if (g.make(m)) { n += d > 1 ? perft(g, d - 1) : 1; g.undo(); } return n; }

/* ---- the computer player ---- */
const files = [new Uint8Array(10), new Uint8Array(10)], front = [new Int8Array(10), new Int8Array(10)];
function worth(g) { // for the side to move, in hundredths of a pawn
  const b = g.b; let m = g.mg, e = g.eg, wb = 0, bb = 0; files[0].fill(0); files[1].fill(0); front[0].fill(9); front[1].fill(-1); const list = [];
  for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p) continue; const k = p & 7; if (k === P) { const c = p >> 3, f = (s & 7) + 1, r = s >> 4; files[c][f]++; if (c) { if (r > front[1][f]) front[1][f] = r; } else if (r < front[0][f]) front[0][f] = r; list.push(s); } else if (k === B) p & 8 ? bb++ : wb++; else if (k === R || k === N) list.push(s); }
  if (wb > 1) { m += 26; e += 42; } if (bb > 1) { m -= 26; e -= 42; }
  for (const s of list) {
    const p = b[s], c = p >> 3, k = p & 7, f = (s & 7) + 1, r = s >> 4, z = c ? -1 : 1;
    if (k === P) {
      if (files[c][f] > 1) { m -= 7 * z; e -= 12 * z; } if (!files[c][f - 1] && !files[c][f + 1]) { m -= 11 * z; e -= 13 * z; }
      let free = true; for (let x = f - 1; x <= f + 1 && free; x++) if (x > 0 && x < 9) { if (c) { for (let y = r + 1; y < 7; y++) if (b[y * 16 + x - 1] === P) { free = false; break; } } else for (let y = r - 1; y > 0; y--) if (b[y * 16 + x - 1] === (P | 8)) { free = false; break; } }
      if (free) { const up = c ? r : 7 - r; m += z * [0, 2, 4, 10, 22, 44, 78, 0][up]; e += z * [0, 8, 14, 28, 52, 92, 150, 0][up]; }
    } else if (k === R) { if (!files[c][f]) { const o = !files[c ^ 1][f]; m += z * (o ? 24 : 12); e += z * 8; } } else { const d = c ? 16 : -16; if ((!(s - d - 1 & 0x88) && b[s - d - 1] === (P | c * 8)) || (!(s - d + 1 & 0x88) && b[s - d + 1] === (P | c * 8))) m += z * 9; }
  }
  for (let c = 0; c < 2; c++) { const s = g.kings[c], z = c ? -1 : 1, f = (s & 7) + 1; let cover = 0; for (let x = f - 1; x <= f + 1; x++) if (x > 0 && x < 9) { if (!files[c][x]) cover -= 17; else { const d = Math.abs(front[c][x] - (s >> 4)); if (d > 2) cover -= 7; } if (!files[c ^ 1][x]) cover -= 9; } m += z * cover; }
  const ph = Math.min(24, g.ph), v = (m * ph + e * (24 - ph)) / 24 | 0; return (g.side ? -v : v) + 10;
}
const SIZE = 1 << 18, MASK = SIZE - 1, tk = new Int32Array(SIZE), tm = new Int32Array(SIZE), ts = new Int16Array(SIZE), td = new Uint8Array(SIZE); // positions seen before: name, best move, value, depth and kind of value
const hist = new Int32Array(16 * 128), killer = new Int32Array(256); let nodes = 0, stop = 0, late = false; const clock = () => (globalThis.performance || Date).now(), WIN = 30000;
const rank = (g, L, first, ply) => { const v = L.map(m => m === first ? 1e9 : (m >> 14 & 15) ? 1e6 + VAL[m >> 14 & 7] * 16 - VAL[g.b[m & 127] & 7] / 8 : (m >> 18 & 7) === Q ? 9e5 : m === killer[ply * 2] ? 8e5 : m === killer[ply * 2 + 1] ? 7e5 : hist[g.b[m & 127] * 128 + (m >> 7 & 127)]); return i => { let k = i; for (let j = i + 1; j < L.length; j++) if (v[j] > v[k]) k = j; if (k !== i) { [L[i], L[k]] = [L[k], L[i]]; [v[i], v[k]] = [v[k], v[i]]; } return L[i]; }; };
function quiet(g, a, b, ply) { // only captures, until the dust has settled
  if ((++nodes & 1023) === 0 && clock() > stop) late = true; if (late) return 0; const chk = ply < 90 && g.check(); let best = chk ? -WIN + ply : worth(g); if (!chk) { if (best >= b) return best; if (best > a) a = best; }
  const L = g.raw(!chk), next = rank(g, L, 0, 127); const low = best; for (let i = 0; i < L.length; i++) { const m = next(i); if (!chk && low + VAL[m >> 14 & 7] + ((m >> 18 & 7) ? 800 : 0) + 180 < a) continue; if (!g.make(m)) continue; const v = -quiet(g, -b, -a, ply + 1); g.undo(); if (late) return 0; if (v > best) { best = v; if (v > a) { a = v; if (v >= b) break; } } } return best;
}
function search(g, d, a, b, ply, nul) {
  if (ply && (g.half >= 100 || g.times() > 1 || (g.ph < 3 && g.bare()))) return 0; const chk = g.check(); if (chk) d++; if (d <= 0 || ply > 60) return quiet(g, a, b, ply); if ((++nodes & 1023) === 0 && clock() > stop) late = true; if (late) return 0;
  const at = g.k1 & MASK, pv = b - a > 1; let first = 0; if (tk[at] === g.k2) { first = tm[at]; const v0 = ts[at], v = v0 > WIN - 200 ? v0 - ply : v0 < 200 - WIN ? v0 + ply : v0, k = td[at] & 3; if (ply && !pv && td[at] >> 2 >= d && (k === 0 || (k === 1 ? v >= b : v <= a))) return v; }
  if (nul && !chk && !pv && d > 2 && g.ph > 2 && worth(g) >= b) { const e = g.ep; g.past.push(0, g.castle, e, g.half, g.k1, g.k2); g.side ^= 8; g.k1 ^= ZS; if (e !== 0x7f) g.k1 ^= ZE[e]; g.ep = 0x7f; const h = g.half; g.half = 0; const v = -search(g, d - 3 - (d > 6 ? 1 : 0), -b, 1 - b, ply + 1, false); const o = g.past; g.k2 = o.pop(); g.k1 = o.pop(); g.half = o.pop(); g.ep = o.pop(); o.pop(); o.pop(); g.side ^= 8; g.half = h; if (late) return 0; if (v >= b) return v > WIN - 200 ? b : v; }
  const L = g.raw(), next = rank(g, L, first, ply), a0 = a; let best = -WIN, bm = 0, n = 0;
  for (let i = 0; i < L.length; i++) {
    const m = next(i), calm = !(m >> 14 & 15) && !(m >> 18 & 7), pc = g.b[m & 127]; if (!g.make(m)) continue; n++; let v;
    if (n === 1) v = -search(g, d - 1, -b, -a, ply + 1, true); else { const less = d > 2 && n > 3 && calm && !chk ? 1 + (n > 10 ? 1 : 0) + (d > 6 && n > 18 ? 1 : 0) : 0; v = -search(g, d - 1 - less, -a - 1, -a, ply + 1, true); if (v > a && less) v = -search(g, d - 1, -a - 1, -a, ply + 1, true); if (v > a && v < b) v = -search(g, d - 1, -b, -a, ply + 1, true); }
    g.undo(); if (late) return 0; if (v > best) { best = v; bm = m; if (v > a) { a = v; if (v >= b) { if (calm) { if (killer[ply * 2] !== m) { killer[ply * 2 + 1] = killer[ply * 2]; killer[ply * 2] = m; } const h = pc * 128 + (m >> 7 & 127); hist[h] += d * d; if (hist[h] > 6e5) for (let j = 0; j < hist.length; j++) hist[j] >>= 1; } break; } } }
  }
  if (!n) return chk ? -WIN + ply : 0; tk[at] = g.k2; tm[at] = bm; ts[at] = best > WIN - 200 ? best + ply : best < 200 - WIN ? best - ply : best; td[at] = Math.min(63, d) << 2 | (best >= b ? 1 : best > a0 ? 0 : 2); return best;
}
/** How each level plays: how many moves it looks ahead, how long it may think, how much its judgment wobbles, and how often it overlooks something. */
export const LEVELS = [{ d: 1, ms: 200, off: 130, miss: .3 }, { d: 2, ms: 300, off: 70, miss: .1 }, { d: 3, ms: 500, off: 28, miss: 0 }, { d: 6, ms: 700, off: 6, miss: 0 }, { d: 40, ms: 1500, off: 0, miss: 0 }];
/** The computer's move for this position, or 0. */
export function think(g, level = 2, { ms, luck = Math.random } = {}) {
  const lv = LEVELS[level], open = g.full < 5 && !ms; let L = g.moves(); if (!L.length) return 0; if (L.length === 1) return L[0]; stop = clock() + (ms || lv.ms); late = false; nodes = 0; hist.fill(0); killer.fill(0);
  if (lv.off > 20) { // weaker levels weigh every move, with an unsteady hand
    if (luck() < lv.miss) { const safe = L.filter(m => { g.make(m); const bad = g.hit(to(m), g.side) && !g.hit(to(m), g.side ^ 8); g.undo(); return !bad; }); if (safe.length) return safe[luck() * safe.length | 0]; }
    let best = 0, bv = -1e9; for (const m of L) { g.make(m); const o = g.over(), v = (o ? o === 'mate' ? 1e6 : 0 : -search(g, lv.d - 1, -WIN, WIN, 1, true)) + (luck() - .5) * 2 * lv.off; g.undo(); if (late) break; if (v > bv) { bv = v; best = m; } } return best || L[0];
  }
  let best = L[0], val = 0; for (let d = 1; d <= lv.d || ms; d++) { if (d > 40) break; let a = -WIN, bm = 0; const order = [best, ...L.filter(m => m !== best)]; const got = []; for (const m of order) { g.make(m); let v = bm ? -search(g, d - 1, -a - 1, -a, 1, true) : -search(g, d - 1, -WIN, WIN, 1, true); if (bm && v > a && !late) v = -search(g, d - 1, -WIN, -a, 1, true); if (g.times() > 2) v = 0; g.undo(); if (late) break; got.push([m, v]); if (!bm || v > a) { a = v; bm = m; } } if (late) { if (got.length > 1 && bm) best = bm; break; } best = bm; val = a; L = order; if (Math.abs(a) > WIN - 200) break; if (clock() > stop - (ms || lv.ms) * .45) break; }
  if (open && Math.abs(val) < 120 && luck() < .6) { // a little variety at the start: another move that is about as good
    stop = clock() + 500; late = false; const try_ = m => { g.make(m); const v = -search(g, 3, -WIN, WIN, 1, true); g.undo(); return late ? -1e9 : v; }, top = try_(best), near = L.filter(m => m !== best).map(m => [m, try_(m)]).filter(x => x[1] > top - 14 && x[1] > -60).sort((x, y) => y[1] - x[1]).slice(0, 3); if (near.length) return near[luck() * near.length | 0][0];
  }
  return best;
}
export const info = () => nodes;

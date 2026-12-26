// Checkers on 64 squares: the rules and a computer player, without any page. Two sets of rules: "us" (American checkers: men take forward only, kings
// go one step) and "fly" (as in Brazil, Russia, France and much of the Caribbean: men also take backward, kings fly, and you must take as many as you can).
// The 32 dark squares are numbered from the top, row by row. 1 is a man, 2 a king; red is positive and moves up, white is negative and moves down.
export const row = s => s >> 2, col = s => (s & 3) * 2 + (s >> 2 & 1 ? 0 : 1), at = (r, c) => r < 0 || c < 0 || r > 7 || c > 7 || !(r + c & 1) ? -1 : r * 4 + (c >> 1);
const DIR = [[-1, -1], [-1, 1], [1, -1], [1, 1]], RAY = Array.from({ length: 32 }, (_, s) => DIR.map(([y, x]) => { const o = []; for (let r = row(s) + y, c = col(s) + x, n; (n = at(r, c)) >= 0; r += y, c += x) o.push(n); return o; }));
let seed = 64; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return t ^ t >>> 14; };
const Z = Array.from({ length: 5 }, () => Array.from({ length: 32 }, () => [rnd(), rnd()])), ZS = [rnd(), rnd()];

export class Checkers {
  /** Red moves first. */
  constructor(rules = 'us', o = null) { this.fly = rules === 'fly'; this.rules = rules; this.b = o ? Int8Array.from(o.b) : Int8Array.from({ length: 32 }, (_, i) => i < 12 ? -1 : i > 19 ? 1 : 0); this.side = o ? o.side : 1; this.calm = 0; this.past = []; this.k = [0, 0]; for (let s = 0; s < 32; s++) if (this.b[s]) this.x(s, this.b[s]); if (this.side < 0) { this.k[0] ^= ZS[0]; this.k[1] ^= ZS[1]; } }
  x(s, p) { const z = Z[p + 2][s]; this.k[0] ^= z[0]; this.k[1] ^= z[1]; }
  /** Every legal move as { p: the squares the piece touches, t: the squares it clears }. Taking is compulsory. */
  moves() {
    const b = this.b, me = this.side, takes = []; let most = 0;
    for (let s = 0; s < 32; s++) if (b[s] * me > 0) { const p = b[s]; b[s] = 0; this.jump(s, p, [s], [], takes); b[s] = p; }
    if (takes.length) { if (!this.fly) return takes; for (const m of takes) if (m.t.length > most) most = m.t.length; return takes.filter(m => m.t.length === most); }
    const out = []; for (let s = 0; s < 32; s++) { const p = b[s] * me; if (p <= 0) continue; for (let d = 0; d < 4; d++) { if (p === 1 && (d < 2) !== me > 0) continue; for (const n of RAY[s][d]) { if (b[n]) break; out.push({ p: [s, n], t: [] }); if (p === 1 || !this.fly) break; } } } return out;
  }
  jump(s, p, path, t, out) {
    const b = this.b, me = this.side, king = p === 2 || p === -2; let on = false;
    for (let d = 0; d < 4; d++) {
      if (!king && !this.fly && (d < 2) !== me > 0) continue; const ray = RAY[s][d]; let i = 0; if (king && this.fly) while (i < ray.length && !b[ray[i]]) i++;
      const v = ray[i], n = ray[i + 1]; if (n === undefined || b[v] * me >= 0 || b[n] || t.includes(v)) continue; on = true;
      const top = !king && !this.fly && row(n) === (me > 0 ? 0 : 7); if (top) { out.push({ p: [...path, n], t: [...t, v] }); continue; } // American rules: a man that reaches the last row is crowned and stops
      if (king && this.fly) for (let j = i + 1; j < ray.length && !b[ray[j]]; j++) this.jump(ray[j], p, [...path, ray[j]], [...t, v], out); else this.jump(n, p, [...path, n], [...t, v], out);
    }
    if (!on && t.length) out.push({ p: path, t });
  }
  play(m) {
    const b = this.b, f = m.p[0], n = m.p[m.p.length - 1], p = b[f]; this.past.push({ m, p, t: m.t.map(s => b[s]), calm: this.calm, k: [this.k[0], this.k[1]] }); this.x(f, p); b[f] = 0; for (const s of m.t) { this.x(s, b[s]); b[s] = 0; }
    const q = (p === 1 && row(n) === 0) || (p === -1 && row(n) === 7) ? p * 2 : p; b[n] = q; this.x(n, q); this.calm = m.t.length || p === 1 || p === -1 ? 0 : this.calm + 1; this.side = -this.side; this.k[0] ^= ZS[0]; this.k[1] ^= ZS[1]; return q !== p;
  }
  undo() { const o = this.past.pop(); if (!o) return null; const { m, p } = o; this.b[m.p[m.p.length - 1]] = 0; this.b[m.p[0]] = p; m.t.forEach((s, i) => { this.b[s] = o.t[i]; }); this.calm = o.calm; this.k = o.k; this.side = -this.side; return m; }
  times() { let n = 1; for (let i = this.past.length - 2, c = this.calm; i >= 0 && c > 1; i -= 2, c -= 2) if (this.past[i].k[0] === this.k[0] && this.past[i].k[1] === this.k[1]) n++; return n; }
  /** 'none': the side to move has no move and loses; 'three' or 'calm': a draw. */
  over() { return !this.moves().length ? 'none' : this.times() >= 3 ? 'three' : this.calm >= (this.fly ? 50 : 80) ? 'calm' : ''; }
  count(c) { let n = 0; for (const p of this.b) if (p * c > 0) n++; return n; }
}
export function perft(g, d) { const L = g.moves(); if (d < 2) return L.length; let n = 0; for (const m of L) { g.play(m); n += perft(g, d - 1); g.undo(); } return n; }

/* ---- the computer player ---- */
const WIN = 20000, seen = new Map(); let nodes = 0, stop = 0, late = false; const clock = () => (globalThis.performance || Date).now();
function worth(g) {
  const b = g.b, KG = g.fly ? 290 : 148; let v = 0, r = 0, w = 0, rk = 0, wk = 0;
  for (let s = 0; s < 32; s++) { const p = b[s]; if (!p) continue; const y = s >> 2, c = col(s), mid = c > 1 && c < 6 ? 1 : 0; if (p === 1) { r++; v += 100 + (7 - y) * 3 + mid * 3 + (y === 7 && (c === 2 || c === 6 || c === 0) ? 7 : 0); } else if (p === -1) { w++; v -= 100 + y * 3 + mid * 3 + (y === 0 && (c === 1 || c === 5 || c === 7) ? 7 : 0); } else if (p === 2) { r++; rk++; v += KG + mid * 5 + (y > 1 && y < 6 ? 5 : 0); } else { w++; wk++; v -= KG + mid * 5 + (y > 1 && y < 6 ? 5 : 0); } }
  const n = r + w; if (r !== w && n < 14) v += (r - w) * Math.round(36 / Math.min(r, w || 1)); // whoever is ahead should trade
  if (rk + wk && r !== w) { const up = r > w ? 1 : -1; let d = 0; for (let s = 0; s < 32; s++) if (b[s] === 2 * up) for (let t = 0; t < 32; t++) if (b[t] * up < 0) d += Math.max(Math.abs(row(s) - row(t)), Math.abs(col(s) - col(t))); v -= up * d; } // and go after what is left
  return g.side * v;
}
function search(g, d, a, b, ply) {
  if ((++nodes & 511) === 0 && clock() > stop) late = true; if (late) return 0; if (ply && (g.calm >= 80 || g.times() > 1)) return 0; const L = g.moves(); if (!L.length) return ply - WIN; const hot = L[0].t.length > 0; if (d <= 0 && !hot) return worth(g); if (ply > 60) return worth(g); if (L.length === 1) d++;
  const key = g.k[0] * 4194304 + (g.k[1] >>> 10), h = seen.get(key), a0 = a; if (h && h.d >= d && h.y === (g.k[1] & 1023)) { const v = h.v > WIN - 200 ? h.v - ply : h.v < 200 - WIN ? h.v + ply : h.v; if (h.f === 0 || (h.f === 1 ? v >= b : v <= a)) return v; } const first = h ? L.findIndex(m => m.p[0] === h.a && m.p[m.p.length - 1] === h.b) : -1; if (first > 0) [L[0], L[first]] = [L[first], L[0]];
  let best = -WIN, bm = L[0]; for (const m of L) { g.play(m); const v = -search(g, d - 1, -b, -a, ply + 1); g.undo(); if (late) return 0; if (v > best) { best = v; bm = m; if (v > a) { a = v; if (v >= b) break; } } }
  if (seen.size > 3e5) seen.clear(); seen.set(key, { d, v: best > WIN - 200 ? best + ply : best < 200 - WIN ? best - ply : best, f: best >= b ? 1 : best > a0 ? 0 : 2, a: bm.p[0], b: bm.p[bm.p.length - 1], y: g.k[1] & 1023 }); return best;
}
export const LEVELS = [{ d: 1, ms: 200, off: 60, miss: .3 }, { d: 3, ms: 300, off: 26, miss: .06 }, { d: 5, ms: 500, off: 9, miss: 0 }, { d: 9, ms: 700, off: 3, miss: 0 }, { d: 40, ms: 1300, off: 0, miss: 0 }];
/** The computer's move, or null. */
export function think(g, level = 2, { ms, luck = Math.random } = {}) {
  const L = g.moves(), lv = LEVELS[level]; if (L.length < 2) return L[0] || null; if (luck() < lv.miss && !ms) return L[luck() * L.length | 0]; stop = clock() + (ms || lv.ms); late = false; nodes = 0; seen.clear(); let vals = L.map(m => [m, 0]);
  for (let d = Math.min(2, lv.d); d <= lv.d || ms; d++) { if (d > 40) break; const now = []; let top = -WIN * 2; for (const [m] of vals) { g.play(m); const v = -search(g, d - 1, -WIN * 2, -(top - 2 * lv.off - 1), 1); g.undo(); if (late) break; now.push([m, v]); if (v > top) top = v; } if (late) { if (now.length > 1) { now.sort((x, y) => y[1] - x[1]); vals = [...now, ...vals.filter(x => !now.some(y => y[0] === x[0])).map(x => [x[0], -WIN * 2])]; } break; } vals = now.sort((x, y) => y[1] - x[1]); if (Math.abs(top) > WIN - 200 || clock() > stop - (ms || lv.ms) * .5) break; }
  const off = ms ? 0 : g.past.length < 6 ? Math.max(5, lv.off) : lv.off; let best = null, bv = -1e9; for (const [m, v] of vals) { const x = v + (luck() * 2 - 1) * off; if (x > bv && v > -WIN * 2) { bv = x; best = m; } } return best || vals[0][0];
}
export const info = () => nodes;

// Small numbers and noise. No 3D library here: the race runs without a picture too, which is how it is tested.
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Random numbers that come out the same for the same seed. */
export function rng(seed) { let a = seed >>> 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.range = (lo, hi) => lo + (hi - lo) * f(); f.pick = l => l[Math.floor(f() * l.length)]; f.sign = () => f() < .5 ? -1 : 1; return f; }
export const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
/** Smooth hills: gradient noise between about -1 and 1. */
export function noise(seed) {
  const R = rng(seed), P = new Uint8Array(512), G = new Float32Array(512); const p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255]; for (let i = 0; i < 256; i++) { const a = R() * TAU; G[i * 2] = Math.cos(a); G[i * 2 + 1] = Math.sin(a); }
  const g = (ix, iy, x, y) => { const h = P[P[ix & 255] + (iy & 255)] * 2; return G[h] * x + G[h + 1] * y; };
  const n = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10); return 1.5 * mix(mix(g(ix, iy, fx, fy), g(ix + 1, iy, fx - 1, fy), u), mix(g(ix, iy + 1, fx, fy - 1), g(ix + 1, iy + 1, fx - 1, fy - 1), u), v); };
  n.fbm = (x, y, o = 4) => { let s = 0, a = .55; for (let i = 0; i < o; i++) { s += a * n(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return s; };
  return n;
}

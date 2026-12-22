// Sudoku generator with a uniqueness check. Grids are 81-character strings, 0 for empty.
const PEERS = Array.from({ length: 81 }, (_, i) => { const r = i / 9 | 0, c = i % 9, b = (r / 3 | 0) * 3 + (c / 3 | 0), s = new Set(); for (let j = 0; j < 81; j++) { const R = j / 9 | 0, C = j % 9; if (j !== i && (R === r || C === c || (R / 3 | 0) * 3 + (C / 3 | 0) === b)) s.add(j); } return [...s]; });
export const peers = i => PEERS[i];
function solve(g, limit, r) { // counts solutions up to limit; fills g with the last one when limit is 1
  let best = -1, bm = 0, bn = 10;
  for (let i = 0; i < 81; i++) if (!g[i]) { let m = 0; for (const p of PEERS[i]) if (g[p]) m |= 1 << g[p]; let n = 0; for (let v = 1; v < 10; v++) if (!(m >> v & 1)) n++; if (n < bn) { bn = n; best = i; bm = m; if (n < 2) break; } }
  if (best < 0) return 1; if (!bn) return 0; let vs = []; for (let v = 1; v < 10; v++) if (!(bm >> v & 1)) vs.push(v); if (r) vs = vs.map(v => [r(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  let k = 0; for (const v of vs) { g[best] = v; k += solve(g, limit - k, r); if (k >= limit) { if (limit > 1 || !r) g[best] = 0; return k; } g[best] = 0; } return k;
}
export const LEVELS = { easy: 42, medium: 34, hard: 28 };
export function make(level, r = Math.random) {
  const full = Array(81).fill(0); solve(full, 1, r); const g = [...full], cells = [...Array(81).keys()].map(i => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); let left = 81;
  for (const i of cells) { if (left <= LEVELS[level]) break; const j = 80 - i, a = g[i], b = g[j]; if (!a) continue; g[i] = 0; g[j] = 0; if (solve([...g], 2) > 1) { g[i] = a; g[j] = b; } else left -= i === j ? 1 : 2; }
  return { q: g.join(''), a: full.join('') };
}
export const daily = r => ({ easy: make('easy', r), medium: make('medium', r), hard: make('hard', r) });
export const count = q => solve([...q].map(Number), 2);

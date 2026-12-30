// Daily puzzles, made from the day's own headlines and history. Seeded by date, saved once per day.
import { daily as sudokuDaily } from '../src/js/lib/sudoku.js';
export function rng(seed) { let h = 1779033703 ^ seed.length; for (const c of seed) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; let t = h += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const GRIM = /\b(kill|dead|die[sd]?\b|death|dying|murder|execut|hang(ed|s)\b|rape|sexual|abus|assault|attack|bomb|shoot|shot\b|gun|war\b|wars\b|warfare|massacre|genocide|terror|suicid|cancer|tumou?r|disease|hostage|kidnap|torture|crash|victim|injur|wound|slaver|nazi|suprem|explosi|assassin|slain|famine|earthquake|tsunami|funeral|goodbye|racis|lgbt|abortion|gaza|israel|palestin)/i;
const STOP = new Set('about after again against among being could every first from have into just know like make many more most much need over says than that their them then there these they this those through under until what when where which while will with would your years year today people still because before between during other some such only even back down here were been does near must using'.split(' '));

export function gap(stories, r) {
  const pool = stories.filter(s => !GRIM.test(s.title) && s.title.length < 105 && !/^(watch|listen)|\(/i.test(s.title)), out = [], used = new Set(), bag = [];
  const good = w => /^[a-z]{5,11}$/.test(w) && !STOP.has(w);
  for (const s of pool) for (const w of s.title.split(/[\s,:;–—()‘’“”"?!.]+/)) if (good(w)) bag.push(w);
  for (const s of shuffle(pool, r)) {
    if (out.length === 5) break; if (!s.own && out.filter(o => o.src === s.srcName).length > 1) continue; // no more than two from one other publisher
    const ws = s.title.split(/[\s,:;–—()‘’“”"?!.]+/).filter((w, i) => i > 0 && good(w) && !used.has(w)); if (!ws.length) continue;
    const a = ws.sort((x, y) => y.length - x.length)[Math.floor(r() * Math.min(2, ws.length))], end = w => w.slice(-2), pl = a.at(-1) === 's';
    const alike = shuffle([...new Set(bag)].filter(w => w !== a && !s.title.includes(w) && w.slice(0, 4) !== a.slice(0, 4)), r).sort((x, y) => ((y.at(-1) === 's') === pl) - ((x.at(-1) === 's') === pl) || (end(y) === end(a)) - (end(x) === end(a)) || Math.abs(x.length - a.length) - Math.abs(y.length - a.length)).slice(0, 3);
    if (alike.length < 3) continue; used.add(a); out.push({ title: s.title, a, options: shuffle([a, ...alike], r), src: s.srcName, path: s.path });
  }
  return out;
}
export function order(events, r) {
  const pool = events.filter(e => !GRIM.test(e.text) && e.text.length <= 190 && !new RegExp('\\b' + e.y + '\\b').test(e.text)), pick = [];
  for (const e of shuffle(pool, r).sort((a, b) => b.main - a.main)) { if (pick.every(p => Math.abs(p.y - e.y) >= 9)) pick.push({ y: e.y, text: e.text }); if (pick.length === 5) break; }
  return pick.length >= 4 ? shuffle(pick, r) : [];
}
export function hunt(stories, r, n = 11, want = 8) {
  const D = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]], g = Array.from({ length: n }, () => Array(n).fill('')), words = [];
  const cand = []; for (const s of shuffle(stories.filter(s => !GRIM.test(s.title)), r)) { const w = s.title.replace(/[’']s\b/g, '').split(/[^A-Za-z]+/).filter(w => w.length > 4 && w.length < 10 && !STOP.has(w.toLowerCase())).sort((a, b) => b.length - a.length)[0]; if (w && !cand.some(c => c.w === w.toUpperCase())) cand.push({ w: w.toUpperCase(), title: s.title, path: s.path, src: s.srcName }); }
  for (const c of cand) {
    if (words.length === want) break; let best;
    for (let i = 0; i < 160; i++) { const [dy, dx] = D[Math.floor(r() * (i < 100 ? 4 : 8))], y = Math.floor(r() * n), x = Math.floor(r() * n), L = c.w.length - 1, Y = y + dy * L, X = x + dx * L; if (Y < 0 || X < 0 || Y >= n || X >= n) continue; let cross = 0, ok = true; for (let k = 0; k <= L; k++) { const q = g[y + dy * k][x + dx * k]; if (q && q !== c.w[k]) { ok = false; break; } if (q) cross++; } if (ok && cross < L && (!best || cross > best.cross)) best = { y, x, dy, dx, cross }; }
    if (!best) continue; for (let k = 0; k < c.w.length; k++) g[best.y + best.dy * k][best.x + best.dx * k] = c.w[k];
    words.push({ ...c, at: [best.y, best.x, best.y + best.dy * (c.w.length - 1), best.x + best.dx * (c.w.length - 1)] });
  }
  const BAD = /SHIT|FUCK|CUNT|NAZI|RAPE|SLUT|PORN|DICK|COCK|TITS|FAG|SEX/, F = 'EEEEAAAIIOOOTTNNRRSSLLDDUUCMPHGBFYWKV'; let rows;
  for (let t = 0; t < 30; t++) { rows = g.map(row => row.map(c => c || F[Math.floor(r() * F.length)]).join('')); const lines = [...rows, ...Array.from({ length: n }, (_, i) => rows.map(x => x[i]).join(''))]; for (let d = -n; d < n; d++) { lines.push(rows.map((x, i) => x[i + d] || ' ').join(''), rows.map((x, i) => x[n - 1 - i + d] || ' ').join('')); } if (!lines.some(l => BAD.test(l) || BAD.test([...l].reverse().join('')))) break; }
  return { n, rows, words };
}
export function makeDaily(date, stories, events) { const r = k => rng(date + k); return { date, gap: gap(stories, r('gap')), order: order(events, r('order')), hunt: hunt(stories, r('hunt')), sudoku: sudokuDaily(r('sudoku')) }; }

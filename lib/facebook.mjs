// The page on Facebook: which pieces of ours are new there, with what words, and at what time. Buffer publishes them (content/FACEBOOK.md).
import fs from 'node:fs'; import path from 'node:path'; import * as A from '../src/js/lib/almanac.js'; import { when } from './own.mjs'; import { front } from './markdown.mjs'; import { hashtags } from './haiti.mjs';
/** start: older pieces never go there. old: hours after which a piece is no news any more. ready: minutes that a piece has to be online, so that Facebook finds its picture.
    open, close, late: the hours of the day for posts; the runs before five leave the evening free for the post about Haiti. gap: minutes between our posts, at least and at most.
    near: minutes to anything else on the page. waiting: posts that Buffer keeps for a free account. */
export const RULES = { start: '2026-12-29 00:00', old: 36, ready: 10, open: 7.5, close: 20, late: 21.5, gap: [60, 110], near: 45, waiting: 10 };
const MIN = 6e4, clock = (ms, tz) => A.partsIn(ms, tz), iso = (ms, tz) => { const o = A.zoneOffset(ms, tz), two = n => String(n).padStart(2, '0'); return new Date(ms + o * MIN).toISOString().slice(0, 19) + (o < 0 ? '-' : '+') + two(Math.floor(Math.abs(o) / 60)) + ':' + two(Math.abs(o) % 60); };
/** What Buffer's list of posts says: the addresses of our pieces in it, when something was or will be on the page, and what Facebook refused (twice is enough, then the piece is not tried again). */
export function posted(answer) {
  const out = { seen: new Set(), busy: [], waiting: 0, count: 0, failed: [] }, tries = {}, walk = x => { if (Array.isArray(x)) return x.forEach(walk); if (!x || typeof x !== 'object') return; const t = Date.parse(x.sentAt || x.dueAt || ''); if (typeof x.status === 'string') { const ours = [...new Set([...JSON.stringify(x).matchAll(/https?:\/\/[^\s"\\]+?(\/(?:articles|explainers)\/[a-z0-9-]+\/)/g)].map(m => m[1]))]; out.count++;
    if (x.status === 'error') for (const p of ours) { tries[p] = (tries[p] || 0) + 1; if (tries[p] > 1) out.seen.add(p); out.failed.push({ path: p, t, why: (typeof x.error === 'string' ? x.error : x.error?.message || JSON.stringify(x.error || '')).slice(0, 200) }); }
    else { ours.forEach(p => out.seen.add(p)); if (t) out.busy.push(t); if (x.status === 'scheduled') out.waiting++; } } Object.values(x).forEach(walk); };
  walk(typeof answer === 'string' ? JSON.parse(answer) : answer); return out;
}
/** Breaking news first, then Haiti, then what was written as an article, then the news of the day. */
const rank = p => p.breaking ? 0 : p.topic === 'haiti' ? 1 : !p.auto ? 2 : 3;
export function fresh(pieces, seen, now, tz, R = RULES) { const start = when(R.start, tz); return pieces.filter(p => p.t >= start && now - p.t >= R.ready * MIN && now - p.t < R.old * 36e5 && !seen.has(p.path) && p.text).sort((a, b) => rank(a) - rank(b) || b.t - a.t); }
/** The explainers, which stand in a folder of their own. */
export const explained = (root, tz) => { const d = path.join(root, 'content/explainers'); return fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.md')).map(f => { const k = front(fs.readFileSync(path.join(d, f), 'utf8')).meta; return { path: `/explainers/${f.slice(0, -3)}/`, title: k.title || '', text: k.desc || '', t: when(k.date, tz), tags: hashtags(k.hashtags) }; }) : []; };
/** Two to four hashtags stand with every new piece. A piece without them gets its subject. */
const SUBJECT = { world: 'WorldNews', politics: 'Politics', business: 'Business', science: 'Science', environment: 'Environment', health: 'Health', culture: 'Culture' };
export const marks = p => (p.tags?.length ? p.tags : [p.topic === 'haiti' && 'Haiti', p.label || SUBJECT[p.section] || 'Explained'].filter(Boolean)).map(x => '#' + x).join(' ');
/** The words are those that Josué has approved with the piece, its description, and the hashtags that he asked for on December 29, 2026. Title and picture come from the page itself. */
export const words = (p, site) => `${p.text}\n\n${site}${p.path}\n\n${marks(p)}`;
export function plan(pieces, { busy = [], waiting = 0, now, tz, site }, R = RULES) {
  const day = (ms, late) => { const p = clock(ms, tz), at = h => A.wallToUtc(p.y, p.m, p.d, Math.floor(h), Math.round(h % 1 * 60), tz); return [at(R.open), at(late ? R.late : R.close)]; }, noon = p => A.wallToUtc(p.y, p.m, p.d, 12, 0, tz);
  const list = pieces.slice(0, Math.max(0, R.waiting - waiting)), out = [], taken = [...busy], five = clock(now, tz).h >= 17; let [open, close] = day(now, five), t = Math.max(now + 6 * MIN, open);
  const next = () => { [open, close] = day(noon(clock(open, tz)) + 864e5, false); t = open; }; if (t > close) next();
  let gap = Math.min(R.gap[1], Math.max(R.gap[0], Math.floor((close - t) / MIN / Math.max(1, list.length))));
  for (const p of list) {
    if (p.breaking) { const at = now + 6 * MIN; out.push({ piece: p, at }); taken.push(at); t = Math.max(t, at + R.near * MIN); continue; }
    for (let i = 0; i < 200; i++) { const b = taken.find(b => Math.abs(b - t) < R.near * MIN); if (b !== undefined) { t = b + R.near * MIN; continue; } if (t > close) { next(); gap = R.gap[1]; continue; } break; }
    out.push({ piece: p, at: t }); taken.push(t); t += gap * MIN;
  }
  return out.map(({ piece, at }) => ({ title: piece.title, text: words(piece, site), url: site + piece.path, dueAt: iso(Math.floor(at / MIN) * MIN, tz) }));
}

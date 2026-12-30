// The page on Facebook: which pieces of ours are new there, with what photo and words, and at what time. Buffer publishes them (content/FACEBOOK.md).
import * as A from '../src/js/lib/almanac.js'; import { when } from './own.mjs'; import { hashtags } from './haiti.mjs'; import { md } from './markdown.mjs'; import { plain } from './parse.mjs';
/** start: older pieces never go there. old: hours after which a piece is no news any more. ready: minutes that a piece has to be online.
    open, close, late: the hours of the day for posts; the runs before five leave the evening free for the post about Haiti. gap: minutes between our posts, at least and at most.
    What has to wait for the next day goes out early and close together, so that the twelve pieces of that day and the post about Haiti also find a place (Josué asked for more on December 30, 2026).
    near: minutes to anything else on the page. waiting: posts that Buffer keeps for a free account. */
export const RULES = { start: '2026-12-29 00:00', old: 36, ready: 10, open: 7.5, close: 20, late: 21.5, gap: [60, 110], near: 45, waiting: 10 };
const MIN = 6e4, clock = (ms, tz) => A.partsIn(ms, tz), iso = (ms, tz) => { const o = A.zoneOffset(ms, tz), two = n => String(n).padStart(2, '0'); return new Date(ms + o * MIN).toISOString().slice(0, 19) + (o < 0 ? '-' : '+') + two(Math.floor(Math.abs(o) / 60)) + ':' + two(Math.abs(o) % 60); };

/** How much of a piece stands in its post, in characters. least: after the first section a post goes on only if it is still shorter than this. most: where it ends at the latest. flash: the same for breaking news. */
export const PART = { least: 600, most: 1500, flash: 2600 };
/** "Add more text in the post to help people understand more" (Josué, December 30, 2026): the opening of the piece and its first section, in whole paragraphs and in the very words that he has approved.
    Breaking news is short and stands there completely, with what nobody knows yet. A heading comes only with the text below it, and nothing ends with a colon that leads nowhere. */
export function opening(html, whole = false, R = PART) {
  const out = []; let n = 0, head = '', parts = 0;
  for (const [, tag, x] of String(html || '').matchAll(/<(h[23]|p|ul|ol|blockquote|table)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    if (tag === 'table') break; const t = /^[uo]l$/.test(tag) ? [...x.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m, i) => `${tag === 'ol' ? `${i + 1}.` : '•'} ${plain(m[1])}`).join('\n') : plain(x); if (!t) continue;
    if (tag[0] === 'h') { if (!whole && parts++ && n >= R.least) break; head = t; continue; }
    const add = (head ? head + '\n' : '') + t; if (n && n + add.length > (whole ? R.flash : R.most)) break; out.push(add); n += add.length + 2; head = '';
  }
  while (out.length && /:$/.test(out.at(-1))) out.pop(); return out.join('\n\n');
}

/** What the tool has to know about our pieces of the last days. The build writes it into its report, one line for each piece, and anyone may read the report on GitHub. */
export const shelf = S => [...S.ed.own, ...(S.explainers || [])].map(s => {
  const p = s.photo?.pic, t = s.own ? s.t : when(s.date, S.cfg.timezone); // an explainer has a day but no hour
  return { path: s.path, title: s.title, text: s.text || s.desc || '', more: opening(s.html || md(s.body || ''), !!s.breaking), t, tags: s.tags || hashtags(s.hashtags), ...Object.fromEntries(['breaking', 'topic', 'label', 'section', 'auto', 'lang'].filter(k => s[k]).map(k => [k, s[k]])), ...(p?.share ? { photo: { url: S.abs('/' + p.share.f), say: p.alt || '', by: p.by || '', lic: p.lic || '' } } : {}) };
}).filter(s => S.ed.now - s.t < 48 * 36e5).sort((a, b) => b.t - a.t);
export const read = report => { const l = report.match(/^PIECES[^\n]*\n([\s\S]*?)\n?END OF PIECES/m); if (!l) throw new Error('the report of the site does not list our pieces'); return l[1].split('\n').filter(Boolean).map(x => JSON.parse(x)); };

/** What Buffer's list says about the posts on the page: their words, whether they hold a link to somewhere outside Facebook, when they were or will be there, and what Facebook refused. */
const LINK = /https?:\/\/(?!([a-z0-9-]+\.)*(facebook|fb|instagram|threads|whatsapp|wa)\.)/i;
export function posted(answer) {
  const out = [], walk = x => { if (Array.isArray(x)) return x.forEach(walk); if (!x || typeof x !== 'object') return; if (typeof x.status === 'string' && ('text' in x || 'dueAt' in x)) { const text = String(x.text || ''); out.push({ text, status: x.status, t: Date.parse(x.sentAt || x.dueAt || '') || 0, link: LINK.test(text), why: x.status !== 'error' ? '' : (typeof x.error === 'string' ? x.error : x.error?.message || JSON.stringify(x.error || '')).slice(0, 200) }); return; } Object.values(x).forEach(walk); };
  walk(typeof answer === 'string' ? JSON.parse(answer) : answer); return out;
}
/** Is the piece on the page, or waiting for it? What Facebook has refused twice is not tried again. */
const there = (p, posts) => { const l = posts.filter(x => x.text.includes(p.path) || x.text.includes(p.title) || (p.text.length > 40 && x.text.includes(p.text))); return l.some(x => x.status !== 'error') || l.length > 1; };
/** Breaking news first, then Haiti, then what was written as an article, then the news of the day. A piece that "facebook.first" in site.config.json names by its address goes before all others. */
const rank = p => p.breaking ? 0 : p.topic === 'haiti' ? 1 : !p.auto ? 2 : 3;
const due = (pieces, posts, now, tz, R) => { const start = when(R.start, tz); return pieces.filter(p => p.t >= start && now - p.t >= R.ready * MIN && now - p.t < R.old * 36e5 && p.text && !there(p, posts)); };
/** "Always post news with a related photo that pokes people curiosity" (Josué, December 30, 2026). So news without a photo stays off the page until it has one. Explainers have no section and no photo; they show the card of their link. */
const lacks = p => !p.photo && !!p.section;
export const bare = (pieces, posts, now, tz, R = RULES) => due(pieces, posts, now, tz, R).filter(lacks);
export function fresh(pieces, posts, now, tz, R = RULES, first = '') { return due(pieces, posts, now, tz, R).filter(p => !lacks(p)).sort((a, b) => (b.path === first) - (a.path === first) || rank(a) - rank(b) || b.t - a.t); }

/** Which posts may hold a link. Facebook gives many pages without a paid plan only eight posts with a link a month. Ours has no such limit, says Josué (December 29, 2026), so "facebook.links" in site.config.json is 0 and every post
    has its link. With an 8 there, the links go to breaking news, Haiti, articles and explainers, spread over the month, and every other post says where the link is. When the eight are used
    and none of them is waiting any more, one more post tries it: if Facebook takes it, the limit does not hold for this page. */
export function purse(posts, links, tz) {
  const month = t => { const p = clock(t, tz); return p.y * 100 + p.m; }, all = {}, sent = {}, wait = {}, no = {}, add = (o, t) => { const m = month(t); o[m] = (o[m] || 0) + 1; };
  for (const x of posts) if (x.link && x.t) { if (x.status === 'error') add(no, x.t); else { add(all, x.t); add(x.status === 'sent' ? sent : wait, x.t); } }
  const free = !links || Object.values(sent).some(n => n > links);
  return { free, may(p, t) { const m = month(t), n = all[m] || 0, d = clock(t, tz), days = new Date(Date.UTC(d.y, d.m, 0)).getUTCDate(), r = rank(p); const yes = free || (n < links ? r === 0 || (r < 3 && n < Math.ceil(links * d.d / days)) : n === links && !wait[m] && !no[m]); if (yes) { add(all, t); add(wait, t); } return yes; } };
}
/** Two to four hashtags stand with every new piece. A piece without them gets its subject. */
const SUBJECT = { world: 'WorldNews', politics: 'Politics', business: 'Business', science: 'Science', environment: 'Environment', health: 'Health', culture: 'Culture' };
export const marks = p => (p.tags?.length ? p.tags : [p.topic === 'haiti' && 'Haiti', p.label || SUBJECT[p.section] || 'Explained'].filter(Boolean)).map(x => '#' + x).join(' ');
/** The words: title, description and the first part of the text as Josué has approved them, what the photo shows and who took it, the hashtags, and the link to the full story at the end. */
const SAY = { en: ['Photo:', 'Full story:', 'Full story on Mondovelle. The link is at the top of our page.'], fr: ['Photo :', 'Article complet :', 'Article complet sur Mondovelle. Le lien se trouve en haut de notre page.'] };
const credit = q => [q.say.replace(/\.$/, ''), [q.by, /^public domain/i.test(q.lic) ? 'public domain' : q.lic].filter(Boolean).join(', ')].filter(Boolean).join('. ');
/** An article without a description shows the start of its first paragraph in its place; the post then has that paragraph already. */
const twice = p => !!p.more?.startsWith(p.text.replace(/\s*…$/, ''));
export const words = (p, link) => { const [photo, full, top] = SAY[/^fr/.test(p.lang || '') ? 'fr' : 'en']; return [p.title, !twice(p) && p.text, p.more, p.photo && `${photo} ${credit(p.photo)}`, marks(p), link ? `${full} ${link}` : top].filter(Boolean).join('\n\n'); };

export function plan(pieces, { posts = [], now, tz, site, links = 0 }, R = RULES) {
  const day = (ms, late) => { const p = clock(ms, tz), at = h => A.wallToUtc(p.y, p.m, p.d, Math.floor(h), Math.round(h % 1 * 60), tz); return [at(R.open), at(late ? R.late : R.close)]; }, noon = p => A.wallToUtc(p.y, p.m, p.d, 12, 0, tz);
  const list = pieces.slice(0, Math.max(0, R.waiting - posts.filter(x => x.status === 'scheduled').length)), out = [], taken = posts.filter(x => x.t && x.status !== 'error').map(x => x.t), five = clock(now, tz).h >= 17; let [open, close] = day(now, five), t = Math.max(now + 6 * MIN, open);
  const next = () => { [open, close] = day(noon(clock(open, tz)) + 864e5, false); t = open; }; if (t > close) next();
  let gap = Math.min(R.gap[1], Math.max(R.gap[0], Math.floor((close - t) / MIN / Math.max(1, list.length))));
  for (const p of list) {
    if (p.breaking) { const at = now + 6 * MIN; out.push({ p, at }); taken.push(at); t = Math.max(t, at + R.near * MIN); continue; }
    for (let i = 0; i < 200; i++) { const b = taken.find(b => Math.abs(b - t) < R.near * MIN); if (b !== undefined) { t = b + R.near * MIN; continue; } if (t > close) { next(); gap = R.gap[0]; continue; } break; }
    out.push({ p, at: t }); taken.push(t); t += gap * MIN;
  }
  const money = purse(posts, links, tz); return out.sort((a, b) => a.at - b.at).map(({ p, at }) => { const link = money.may(p, at) ? site + p.path : ''; return { title: p.title, dueAt: iso(Math.floor(at / MIN) * MIN, tz), text: words(p, link), ...(p.photo ? { photo: p.photo.url, alt: p.photo.say } : link ? { card: link } : {}) }; });
}

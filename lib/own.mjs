// Your own articles, from content/articles, with your photo, a place at the top, and your name when the line "author" gives it; the posts about Haiti,
// from content/haiti; and the news of the day, from content/news. Josué approves every text of these two desks.
import fs from 'node:fs'; import path from 'node:path'; import { front, md } from './markdown.mjs'; import { words } from './clean.mjs'; import { plain, trim } from './parse.mjs'; import * as H from './haiti.mjs'; import { library } from './photos.mjs'; import * as A from '../src/js/lib/almanac.js';
const yes = v => /^(yes|true|1|oui|wi)$/i.test(v || ''), slug = t => t.normalize('NFKD').replace(/[\u0300-\u036f’']/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90).replace(/-$/, '');
/** "2026-12-22 15:30" or "2026-12-22 3:30 pm", read on the publisher's own clock. */
export function when(text, tz) {
  const m = String(text || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2}):(\d{2})\s*(am|pm)?)?/i); if (!m) return NaN;
  let h = m[4] === undefined ? 8 : +m[4]; if (/pm/i.test(m[6] || '') && h < 12) h += 12; if (/am/i.test(m[6] || '') && h === 12) h = 0;
  const t = Date.UTC(+m[1], m[2] - 1, +m[3], h, +(m[5] || 0)); return t - A.zoneOffset(t, tz) * 6e4;
}
/** One article. A missing or odd setting gets a sensible value, so that a slip never stops the site. */
export function article(file, raw, { cfg, now, sections, hash, first = {}, desk = '', pictures = [] }) {
  const { meta, body: b0 } = front(raw), k = Object.fromEntries(Object.entries(meta).map(([n, v]) => [n.toLowerCase(), v.replace(/^(["'])(.*)\1$/, '$2').trim()])); let body = b0.trim(); const head = body.match(/^# (.+)\n*/); if (head) body = body.slice(head[0].length);
  const auto = !!desk; if (/^none$/i.test(k.photo || '')) k.photo = ''; if (desk === 'haiti') { const p = pictures.find(p => p.id === k.photo); k.photo = p?.file || ''; k.caption = p?.say || ''; k.topic = 'haiti'; } if (H.LABELS[k.label]) k.section ||= H.LABELS[k.label];
  const title = (k.title || head?.[1] || '').replace(/'/g, '’'), name = slug(k.address || file.replace(/\.(md|markdown|txt)$/i, '')) || slug(title), id = 'o' + hash('own:' + name); if (!title || !body) return { file, why: 'it has no title or no text' };
  /** A picture and what stands beside it: "What it shows | Who took it". */
  const shot = (name, say, credit = '') => { const [caption, by] = String(say || '').split('|').map(x => x.trim()); return { name, caption, credit: credit || by || '' }; }, inside = [];
  const at = when(k.date, cfg.timezone), t = at || first[id] || now, html = md(body, {}, (say, name) => `<!--pic ${inside.push(shot(name, say)) - 1}-->`), text = trim(k.desc || plain(html.match(/<p>[\s\S]*?<\/p>/)?.[0] || ''), 300), upd = when(k.updated, cfg.timezone);
  if (yes(k.draft)) return { file, why: 'it is marked as a draft' }; if (t > now + 6e4) return { file, why: `it is dated ${k.date}, which is still to come`, soon: [k.photo, ...inside.map(p => p.name)].filter(Boolean) };
  return { id, own: true, auto, desk, breaking: H.isBreaking(k), topic: /^haiti$/i.test(k.topic || '') ? 'haiti' : '', label: H.LABELS[k.label] ? k.label : '', tags: H.hashtags(k.hashtags), undated: !at, slug: name, path: `/articles/${name}/`, html, words: words(html), show: 'full', full: true, lic: '', licUrl: '', home: cfg.domain, publisher: cfg.name, srcName: cfg.name, src: 'own', title, link: cfg.domain.replace(/\/$/, '') + `/articles/${name}/`, t: Math.min(t, now), upd: upd > t ? Math.min(upd, now) : 0, text, by: k.author || '', section: sections[(k.section || '').toLowerCase()] ? k.section.toLowerCase() : 'world', lang: /^[a-z]{2}(-[A-Z]{2})?$/.test(k.lang || '') ? k.lang : '', photo: k.photo ? shot(k.photo, k.caption, k.credit) : null, inside, w: desk === 'haiti' ? 1.6 : desk ? 2.2 : 3 };
}
export function own({ root, cfg, now, sections, hash, log = console.log }) {
  const dir = path.join(root, 'content/articles'), list = [...(fs.existsSync(dir) ? fs.readdirSync(dir).sort().filter(f => /\.(md|markdown|txt)$/i.test(f) && !/^(readme|_)/i.test(f)).map(f => ['content/articles/' + f, '']) : []), ...Object.keys(H.DESKS).flatMap(d => H.files(root, d).map(f => [f, d]))], pictures = H.pictures(root), lib = H.files(root, 'news').length ? library(root) : []; if (!list.length) return Object.assign([], { soon: [] }); const memo = path.join(root, 'data/articles.json'), out = [], soon = [], names = new Set();
  let first = {}; try { first = JSON.parse(fs.readFileSync(memo, 'utf8')); } catch { /* none yet */ } const before = JSON.stringify(first);
  for (const [at, desk] of list) {
    const f = path.basename(at); let a; try { const raw = fs.readFileSync(path.join(root, at), 'utf8'), bad = desk ? H.check(raw, { photos: desk === 'haiti' ? pictures : lib, again: true, must: true, desk }) : []; a = bad.length ? { why: bad.join('; ') } : article(f, raw, { cfg, now, sections, hash, first, desk, pictures }); } catch (e) { a = { why: e.message }; }
    if (!a.why && names.has(a.slug)) a = { why: 'another article has the same address' }; if (a.why) { log(`  · articles       ${f} is not shown: ${a.why}`); soon.push(...a.soon || []); continue; } names.add(a.slug); out.push(a); if (a.undated) first[a.id] = a.t;
  }
  if (JSON.stringify(first) !== before) fs.writeFileSync(memo, JSON.stringify(first, null, 1) + '\n'); // an article without a date keeps the time when it first appeared
  const n = out.filter(a => a.desk === 'haiti').length, m = out.filter(a => a.desk === 'news').length; if (out.length) log(`  ✓ articles       ${out.length - n - m} of your own${n ? `, ${n} posts about Haiti` : ''}${m ? `, ${m} pieces of news` : ''}`); return Object.assign(out.sort((a, b) => b.t - a.t), { soon });
}

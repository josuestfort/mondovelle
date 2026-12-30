// Gathers the sources, keeps what is fresh, ranks it and returns one edition.
import fs from 'node:fs'; import path from 'node:path'; import * as P from './parse.mjs'; import { makeDaily, order, rng, GRIM } from './puzzles.mjs'; import { clean, opening, pageText, tidy, words } from './clean.mjs'; import { own } from './own.mjs'; import * as A from '../src/js/lib/almanac.js';
export const SECTIONS = { world: 'World', politics: 'Politics', business: 'Business', science: 'Science', environment: 'Environment', health: 'Health', culture: 'Culture' };
const CATS = [[/armed|conflict/i, 'world', 'Conflict'], [/international/i, 'world', 'Diplomacy'], [/disaster|accident/i, 'world', 'Disasters'], [/politic|election/i, 'politics', 'Politics'], [/law|crime/i, 'politics', 'Law'], [/business|econom/i, 'business', 'Business'], [/science|tech/i, 'science', 'Science'], [/health|environment/i, 'environment', 'Environment'], [/art|culture/i, 'culture', 'Culture'], [/sport/i, 'culture', 'Sport']];
const WIKI = 'https://en.wikipedia.org/w/api.php?format=json&formatversion=2&';
export const hash = s => { let h = 5381; for (const c of s) h = Math.imul(h, 33) ^ c.charCodeAt(0); return (h >>> 0).toString(36); };
export const slugify = (t, n = 64) => { const s = t.normalize('NFKD').replace(/[\u0300-\u036f’']/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); return s.length <= n ? s : s.slice(0, n).replace(/-[^-]*$/, ''); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function gather({ root, cfg, feeds, now, offline, get, log = console.log }) {
  const ua = `${cfg.name}/1.0 (+${cfg.domain}/sources/)`, dir = path.join(root, 'data/cache'); fs.mkdirSync(dir, { recursive: true });
  const status = [];
  const net = get || (async url => { let e; for (let i = 0; i < 3; i++) { try { const r = await fetch(url, { headers: { 'user-agent': ua, accept: '*/*' }, signal: AbortSignal.timeout(25e3) }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.text(); } catch (x) { e = x; await sleep(1500 * (i + 1)); } } throw e; });
  // a source that fails keeps its last good copy, so one outage never empties the page
  const src = async (id, url, read) => { const file = path.join(dir, id + '.json'); if (!offline) try { const v = read(await net(url)); if (!v || (Array.isArray(v) && !v.length && id !== 'quakes')) throw new Error('empty'); if (!get) fs.writeFileSync(file, JSON.stringify(v)); status.push([id, 'ok', Array.isArray(v) ? v.length : 1]); return v; } catch (e) { status.push([id, 'failed: ' + e.message, 0]); } return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null; };
  const wikitext = t => JSON.parse(t).parse?.wikitext ?? '', today = A.partsIn(now, cfg.timezone), T = A.ymd(today.y, today.m, today.d);
  const pages = [0, 1, 2].slice(0, feeds.wikipedia.days).map(i => A.un(A.addDays(A.ymd(...Object.values(A.un(now)).slice(0, 3)), -i)));
  const [raw, days, day, top, quakes, rates, gourde] = await Promise.all([
    Promise.all(feeds.sources.map(async s => ({ s, items: await src(s.id, s.url, t => (s.type === 'wp' ? P.wp : P.rss)(t).map(i => ({ ...i, ...body(s, i) }))) }))),
    Promise.all(pages.map(async (p, i) => ({ date: A.ymd(p.y, p.m, p.d), ev: await src('events-' + i, `${WIKI}action=parse&prop=wikitext&page=Portal:Current_events/${p.y}_${A.MONTHS[p.m - 1]}_${p.d}`, t => ({ date: A.ymd(p.y, p.m, p.d), list: P.wikiEvents(wikitext(t)) })) }))),
    src('day', `${WIKI}action=parse&prop=wikitext&redirects=1&page=Wikipedia:Selected_anniversaries/${A.MONTHS[today.m - 1]}_${today.d}`, t => ({ d: T, list: P.wikiDay(wikitext(t)) })),
    src('top', `${WIKI}action=query&list=mostviewed&pvimlimit=60`, t => JSON.parse(t).query.mostviewed),
    src('quakes', `https://earthquake.usgs.gov/fdsnws/event/1/query?format=text&minmagnitude=4.5&orderby=time&starttime=${new Date(now - 864e5).toISOString().slice(0, 19)}`, P.quakes),
    src('rates', 'https://api.frankfurter.dev/v1/latest?base=USD', JSON.parse),
    src('gourde', `https://api.frankfurter.dev/v2/rates?base=USD&quotes=HTG&from=${new Date(now - 40 * 864e5).toISOString().slice(0, 10)}`, t => JSON.parse(t).filter(x => x.quote === 'HTG' && x.rate > 0).map(x => [x.date, x.rate])) // the European Central Bank does not cover the gourde
  ]);
  // sources whose feed holds only a headline: read the page itself, once per story
  const arc = path.join(root, 'data/archive.json'), old = !get && fs.existsSync(arc) ? JSON.parse(fs.readFileSync(arc, 'utf8')) : [], known = new Map(old.map(s => [s.link, s]));
  for (const { s, items } of raw) if (s.readPage) for (const i of (items || []).slice(0, 4)) if (!i.html) { i.html = known.get(i.link)?.html || ''; if (!i.html && !offline && !get) try { i.html = tidy(clean(pageText(await net(i.link)), i.link), { title: i.title }); } catch { /* the link still works */ } }
  for (const [id, st, n] of status) log(`  ${st === 'ok' ? '✓' : '✗'} ${id.padEnd(14)} ${st === 'ok' ? n + ' items' : st}`);
  return build({ root, cfg, feeds, now, raw, days, day, top, quakes, rates: rates?.rates && gourde?.length ? { ...rates, rates: { ...rates.rates, HTG: gourde.at(-1)[1] } } : rates, gourde, T, old, arc: offline || get ? null : arc, sample: !!get, log, failed: status.filter(s => s[1] !== 'ok').map(s => s[0]) });
}

/** What each publisher's terms let this site show: the whole article, or its opening and a link. An article that the publisher itself had to license gets the opening. */
const body = (s, i) => {
  let h = clean(i.html, i.link); if (s.endMark) h = h.replace(new RegExp(`<p>\\s*[-–—]?${s.endMark.replace(/\W/g, '')}[-–—]?\\s*</p>[\\s\\S]*$`, 'i'), ''); h = tidy(h, { title: i.title, captions: !!s.captions });
  const part = s.show !== 'full' || /all rights reserved|content[- ](?:sharing|partnership)|partnership agreement/i.test(i.html); return { html: part ? opening(h, s.paragraphs || 3) : h, part };
};
/** Not for this site: another language, a notice to reporters, an appeal for money, or a page with next to no text. */
const unfit = (s, src) => !P.english(`${s.title}. ${s.text}. ${String(s.html || '').slice(0, 900)}`) || (src?.skip && new RegExp(src.skip, 'i').test(s.title)) || (src?.skipText && new RegExp(src.skipText, 'i').test(P.plain(s.html))) || (s.show === 'full' && !!s.html && s.words < 40);
const key = t => new Set(t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(w => w.length > 3));
const alike = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.max(3, Math.min(a.size, b.size)); };
/** From the date in "others" (site.config.json) on, your own work fills the site. "max" says how many stories of other publishers may stay beside it, and "events": false leaves out the summaries of the day's events by Wikipedia. */
export const fewer = (cfg, T) => !!cfg.others?.from && T >= Date.parse(cfg.others.from);
function yours({ cfg, now, lead, ranked, mine, digest, today }) {
  const max = cfg.others.max ?? 10, asked = new Set([...(today?.gap || []), ...(today?.hunt?.words || [])].map(x => x.path)), theirs = [lead, ...ranked].filter(s => s && !s.own), src = {}, sec = {}, keep = [];
  const add = s => { src[s.srcName] = (src[s.srcName] || 0) + 1; sec[s.section] = (sec[s.section] || 0) + 1; keep.push(s); };
  for (const s of theirs) if (asked.has(s.path)) add(s); // today's puzzles lead to these
  for (const s of theirs) if (keep.length < max && !keep.includes(s) && !GRIM.test(s.title) && (sec[s.section] || 0) < 2 && (src[s.srcName] || 0) < 4) add(s);
  // in the big cover: your newest article for three days, then the newest post with a picture
  const own = [...mine].sort((a, b) => b.t - a.t), first = own.find(s => !s.auto && now - s.t < 72 * 36e5) || own.find(s => s.photo?.name && !GRIM.test(s.title)) || own[0] || keep[0];
  return { lead: first, ranked: [...own, ...keep].filter(s => s !== first), stories: [...own, ...keep], ...(cfg.others.events === false ? { briefs: [], digest: [] } : { briefs: digest, digest }) };
}
function build({ root, cfg, feeds, now, raw, days, day, top, quakes, rates, gourde, T, failed, old = [], arc, sample, log = console.log }) {
  let stories = [];
  for (const { s, items } of raw) for (const i of items || []) {
    const t = Date.parse(i.date), age = (now - t) / 864e5;
    if (!i.title || i.title.length < 12 || !/^https?:\/\//.test(i.link) || /__trashed|\?p=\d+$/.test(i.link) || !(age > -.1 && age < (s.maxAgeDays || feeds.maxAgeDays))) continue;
    const text = P.trim(i.text), dup = text.replace(/\W/g, '').toLowerCase().startsWith(i.title.replace(/\W/g, '').toLowerCase().slice(0, 60));
    const lic = s.licence ? s : feeds.sources.find(x => x.name === s.name && x.licence) || s, first = P.trim((i.html || '').match(/<p>[\s\S]*?<\/p>/)?.[0] || '');
    stories.push({ id: hash(i.link), html: i.html || '', words: words(i.html || ''), show: i.part ? 'extract' : s.show || 'extract', full: s.show === 'full' && !i.part && words(i.html || '') > 60, lic: lic.licence, licUrl: lic.licenceUrl || '', home: s.home, publisher: s.name, title: i.title.replace(/\s+/g, ' ').replace(/'/g, '’').replace(/ - /g, ' – '), link: i.link, t: Math.min(t, now), text: dup ? (first.length > 40 ? first : '') : text, by: i.by, src: s.id, srcName: s.short || s.name, section: s.section, w: s.weight || 1 });
  }
  // stories that have dropped out of their feed stay readable for a few weeks, so shared links keep working
  const live = new Set(stories.map(s => s.link)); for (const s of old) if (!s.own && !live.has(s.link) && now - s.t < (feeds.archiveDays || 21) * 864e5) stories.push({ ...s, late: true });
  stories = stories.filter(s => !unfit(s, feeds.sources.find(x => x.id === s.src)));
  for (const s of stories) { s.slug = `${slugify(s.title)}-${s.id}`; s.path = `/story/${s.slug}/`; }
  const mine = own({ root, cfg, now, sections: SECTIONS, hash, log }); let autos = 0; stories.push(...mine.filter(s => now - s.t < feeds.maxAgeDays * 864e5 && (s.desk !== 'haiti' || autos++ < 18))); // the newest posts about Haiti also stand in their sections
  const seen = []; stories = stories.sort((a, b) => !!b.own - !!a.own || b.t - a.t).filter(s => { const k = key(s.title); if (seen.some(o => o.link === s.link || alike(o.k, k) > .8)) return false; seen.push({ link: s.link, k }); return true; });
  if (arc) fs.writeFileSync(arc, JSON.stringify(stories));
  for (const s of stories) s.score = s.w * (s.late ? .9 : 1) * Math.pow(.5, (now - s.t) / 864e5 / .9) * (s.text ? 1 : .7) * (/^(watch|listen)\b|commentary\)|^\d+ (notable|must)/i.test(s.title) ? .55 : 1);
  // front page order: best first, but no source or section twice in a row and none crowding the rest
  let ranked = []; const left = [...stories], n = {}, m = {}, from = s => s.desk === 'news' ? '' : s.srcName; // the pieces of our news desk do not push each other down
  while (left.length) { let b = 0, bs = -1; left.forEach((s, i) => { const v = s.score / (1 + .55 * (from(s) && n[from(s)] || 0)) / (1 + .4 * (m[s.section] || 0)) * (ranked.at(-1)?.section === s.section ? .6 : 1); if (v > bs) { bs = v; b = i; } }); const s = left.splice(b, 1)[0]; n[from(s)] = (n[from(s)] || 0) + 1; m[s.section] = (m[s.section] || 0) + 1; ranked.push(s); }
  // the poster headline is never set over a story about harm
  const li = ranked.findIndex(s => s.desk !== 'haiti' && s.title.length >= 34 && s.title.length <= 92 && s.text && !GRIM.test(s.title + ' ' + s.text) && !/^(watch|listen|how|why)\b|commentary|\?$/i.test(s.title)); let lead = ranked.splice(Math.max(0, li), 1)[0];
  let briefs = [], digest = [];
  for (const { ev } of days) for (const e of ev?.list || []) { const c = CATS.find(c => c[0].test(e.cat)) || [0, 'world', e.cat || 'World']; if (e.text.length < 25) continue; briefs.push({ id: hash(e.text), day: ev.date, section: c[1], label: c[2], topic: e.topic.replace(/ \((?:\d{4}|19|20)[^)]*\)$/, ''), page: e.page, text: e.text.replace(/'/g, '’'), refs: e.refs.slice(0, 3), links: e.links || [] }); }
  for (const b of briefs) { b.slug = `${slugify(b.text, 54)}-${b.id}`; b.path = `/event/${b.slug}/`; }
  const want = ['Politics', 'Diplomacy', 'Business', 'Science', 'Conflict', 'Disasters', 'Environment', 'Law', 'Sport', 'Culture'];
  const pool = briefs.map(b => ({ b, v: (T - b.day) / 864e5 * 2 - b.refs.length * .6 + want.indexOf(b.label) * .12 })).sort((a, b) => a.v - b.v);
  for (const { b } of pool) if (digest.length < 6 && !digest.some(d => d.label === b.label) && b.text.length < 420) digest.push(b);
  digest.sort((a, b) => want.indexOf(a.label) - want.indexOf(b.label));
  const looked = (top || []).filter(p => p.ns === 0 && p.title !== 'Main Page' && !/^\.?x{2,}|xxx|porn|sex|nude|^deaths in|^list of|^\W/i.test(p.title) && !GRIM.test(p.title)).slice(0, 10).map(p => ({ title: p.title, n: p.count }));
  const u = A.un(T), iso = `${u.y}-${String(u.m).padStart(2, '0')}-${String(u.d).padStart(2, '0')}`, events = day?.d === T ? day.list : [];
  const pf = path.join(root, 'data/puzzles', iso + '.json'), few = fewer(cfg, T); let puzzles;
  // a start for the news desk: what happened, with the reports behind it, and what other newsrooms lead with
  const leads = [...briefs.map(b => `${SECTIONS[b.section]} | ${b.text.slice(0, 210)} | ${b.refs.map(r => r.url).join(' ')}`), ...Object.keys(SECTIONS).flatMap(k => ranked.filter(s => !s.own && s.section === k).slice(0, 7).map(s => `${SECTIONS[k]} | ${s.title} | ${s.srcName}: ${s.link}`))];
  if (few) ({ lead, ranked, stories, briefs, digest } = yours({ cfg, now, lead, ranked, mine, digest, today: fs.existsSync(pf) ? JSON.parse(fs.readFileSync(pf, 'utf8')) : null }));
  if (fs.existsSync(pf)) { puzzles = JSON.parse(fs.readFileSync(pf)); if (!puzzles.order.length && events.length) { puzzles.order = order(events, rng(iso + 'order')); if (!sample) fs.writeFileSync(pf, JSON.stringify(puzzles)); } } else { puzzles = makeDaily(iso, stories.filter(s => now - s.t < 7 * 864e5), events); if (puzzles.gap.length >= 4 && !sample) { fs.mkdirSync(path.dirname(pf), { recursive: true }); fs.writeFileSync(pf, JSON.stringify(puzzles)); for (const f of fs.readdirSync(path.dirname(pf)).sort().slice(0, -8)) fs.unlinkSync(path.join(path.dirname(pf), f)); } }
  return { now, T, iso, few, leads, lead, ranked, stories, own: mine, briefs, digest, looked, events, quakes: (quakes || []).filter(q => now - q.t < 26 * 36e5), rates, gourde, puzzles, failed };
}

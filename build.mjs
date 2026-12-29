#!/usr/bin/env node
// Mondovelle builder. node build.mjs [--offline] [--preview] [--fixtures] [--out dir] [--dates file]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { gather } from './lib/edition.mjs'; import { photos } from './lib/photos.mjs'; import { background } from './lib/background.mjs'; import { site, esc, adsId } from './lib/html.mjs'; import { front as fm, md } from './lib/markdown.mjs';
import { dates } from './lib/dates.mjs'; import * as F from './lib/pages/front.mjs'; import * as X from './lib/pages/explainers.mjs'; import * as St from './lib/pages/story.mjs'; import * as T from './lib/pages/tools.mjs'; import * as G from './lib/pages/games-pages.mjs'; import * as Pl from './lib/pages/plain.mjs'; import { haiti, news } from './lib/pages/haiti.mjs'; import { weather } from './lib/weather.mjs'; import { walk, version, stamp } from './lib/version.mjs'; import { told } from './lib/told.mjs'; import { shelf } from './lib/facebook.mjs';
const root = path.dirname(fileURLToPath(import.meta.url)), arg = n => process.argv.includes('--' + n), val = n => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : null; };
const preview = arg('preview'), fixtures = arg('fixtures'), offline = arg('offline') || fixtures, dist = path.resolve(root, val('out') || (preview ? 'preview' : 'dist')), read = f => fs.readFileSync(path.join(root, f), 'utf8'), sleep = ms => new Promise(r => setTimeout(r, ms));
const cfg = JSON.parse(read('site.config.json')), feeds = JSON.parse(read('feeds.json'));
if (process.env.SITE_DOMAIN) cfg.domain = process.env.SITE_DOMAIN; if (process.env.SITE_BASE) cfg.basePath = process.env.SITE_BASE;
const now = val('now') ? Date.parse(val('now')) : Date.now(); let get;
if (fixtures) { const map = JSON.parse(read('test/fixtures/map.json')); get = async u => { const h = map.find(m => u.includes(m[0])); if (!h) throw new Error('no fixture'); return read('test/fixtures/' + h[1]); }; }
console.log(`Building ${cfg.name}${preview ? ' preview' : ''}`);
const ed = await gather({ root, cfg, feeds, now, offline: arg('offline'), get });
if (!ed.lead) { console.error('No stories from any source and nothing in data/cache. Nothing published.'); process.exit(1); }
if (ed.few && cfg.others.description) cfg.description = cfg.others.description;
// Wikipedia and Wikimedia Commons ask for a named program that waits between requests
const ua = { 'user-agent': `${cfg.name}/2.0 (+${cfg.domain}/sources/)` }, ask = async (u, how) => { for (let i = 0; ; i++) { const r = await fetch(u, { headers: ua, signal: AbortSignal.timeout(30e3) }); if (r.ok) return how(r); if (i > 1 || ![429, 500, 502, 503].includes(r.status)) throw new Error('HTTP ' + r.status); await sleep(Math.min(60, +r.headers.get('retry-after') || 8 * (i + 1)) * 1000); } };
const net = u => ask(u, r => r.text()), bin = async u => { try { return await ask(u, async r => Buffer.from(await r.arrayBuffer())); } catch { return null; } };
await background({ root, ed, net, offline }); await photos({ root, ed, net, bin, offline }); ed.weather = await weather({ root, now, ask, offline, get });
if (fixtures && preview) { const miss = (await import('./test/fixtures/preview.mjs')).default(ed); if (miss.length) console.log(`! no preview text for: ${miss.join(' | ')}`); }

fs.rmSync(dist, { recursive: true, force: true });
const out = (f, data) => { const p = path.join(dist, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); };
const copy = (from, to) => { if (fs.existsSync(path.join(root, from))) for (const e of fs.readdirSync(path.join(root, from), { withFileTypes: true })) e.isDirectory() ? copy(`${from}/${e.name}`, `${to}/${e.name}`) : (fs.mkdirSync(path.join(dist, to), { recursive: true }), fs.copyFileSync(path.join(root, from, e.name), path.join(dist, to, e.name))); };
// two people in two places, and the bell: only once deploy/play.php and deploy/push.php are on the web host, so that nobody finds a button without anything behind it. The builder looks, and remembers
const hosted = async (at, memo, say) => { const seen = path.join(root, 'data/cache', memo); if (preview || !at) return false; if (fixtures) return !arg('alone'); if (fs.existsSync(seen)) return true; if (offline) return false; for (let i = 0; i < 2; i++) try { const r = await fetch(cfg.domain + at, { headers: ua, signal: AbortSignal.timeout(12e3) }), j = r.ok ? await r.json() : {}; if (j.on === true) { fs.mkdirSync(path.dirname(seen), { recursive: true }); fs.writeFileSync(seen, new Date(now).toISOString()); console.log(say); return true; } if (j.why) console.log(`! ${at} is on the web host but cannot work there: ${j.why}`); } catch { /* not yet */ } return false; };
cfg.play = !cfg.onlineRules?.off && await hosted(cfg.online, 'online.txt', 'Online games are open: the web host has deploy/play.php.');
cfg.bell = !cfg.pushRules?.off && await hosted(cfg.push, 'push.txt', 'The bell is there: the web host has deploy/push.php.');
cfg._feeds = feeds; const S = site({ cfg, ed, preview, out }), css = read('src/css/site.css') + read('src/css/app.css'), play = read('src/css/play.css'), js = walk(path.join(root, 'src/js')).map(f => [f, read('src/js/' + f)]); S.q = preview ? '' : '?v=' + version([css, play, ...js.flat()]);
// your note for the day: content/note.md, shown only on its own date and the day after
if (fs.existsSync(path.join(root, 'content/note.md'))) { const n = fm(read('content/note.md')); if (n.body.trim() && n.meta.date && Math.abs(Date.parse(n.meta.date) - ed.T) < 2 * 864e5) { S.note = { html: md(n.body) }; const i = n.meta.link ? ed.ranked.findIndex(s => s.link === n.meta.link || n.meta.link.replace(/\/+$/, '').endsWith('-' + s.id)) : -1; if (i >= 0) { const l = ed.ranked.splice(i, 1, ed.lead)[0]; ed.lead = l; S.picked = true; } } }

if (ed.few) S.picked = true; // your own work is in its place already (see "others" in site.config.json)
// of the posts about Haiti, the newest one stands beside the big cover; the others have a row of their own
if (!ed.few) { const autos = ed.ranked.filter(s => s.desk === 'haiti').sort((a, b) => b.t - a.t); ed.ranked = ed.ranked.filter(s => s.desk !== 'haiti'); if (autos[0] && ed.now - autos[0].t < 24 * 36e5) ed.ranked.unshift(autos[0]); }
// your newest article is the big cover for three days
if (!S.picked) { const mine = s => s.own && !s.auto && ed.now - s.t < 72 * 36e5, i = mine(ed.lead) ? -1 : ed.ranked.findIndex(mine); if (i >= 0) { const [s] = ed.ranked.splice(i, 1); ed.ranked.splice(ed.ranked[0]?.desk === 'haiti' ? 1 : 0, 0, ed.lead); ed.lead = s; } S.picked = mine(ed.lead); }
// an article that you want at the top on certain days ("top" in site.config.json)
for (const p of cfg.top || []) { const s = ed.iso >= p.from && ed.iso <= p.to && ed.own.find(s => s.path === p.path); if (!s) continue; if (s !== ed.lead) { ed.ranked = ed.ranked.filter(x => x !== s); ed.ranked.splice(ed.ranked[0]?.desk === 'haiti' ? 1 : 0, 0, ed.lead); ed.lead = s; } S.picked = true; }
// breaking news comes before everything else for some hours
if (S.hot.length) { const all = [ed.lead, ...ed.ranked].filter(s => !S.hot.includes(s)); [ed.lead, ...ed.ranked] = [...S.hot, ...all]; S.picked = true; }
X.load(S, root); St.takes(S, root); F.front(S); F.sections(S); St.pages(S); St.mine(S); haiti(S); news(S); X.pages(S); T.pages(S); G.pages(S); Pl.pages(S); St.credits(S);
const fresh = [...ed.own, ...(S.explainers || [])].sort((a, b) => b.t - a.t);

out('assets/site.css', css); out('assets/play.css', play); for (const [f, t] of js) out('js/' + f, stamp(t, S.q));
copy('src/fonts', 'assets'); copy('src/3d', 'assets/3d'); copy('src/gt', 'assets/gt'); copy('src/play', 'assets/play'); copy('src/img/static', 'assets');
for (const p of S.used.values()) for (const f of [...Object.values(p.v), p.share?.f].filter(Boolean)) { const from = path.join(root, p.dir === 'data' || f === p.share?.f ? 'data' : 'src', f), to = path.join(dist, f); if (!fs.existsSync(from)) { console.log('! missing photo ' + f); continue; } fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); }
if (preview) out('data/pages.json', '[\n' + S.bundle.map(p => JSON.stringify(p)).join(',\n') + '\n]');
out('assets/world.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 440"><path d="${read('src/img/world.txt')}"/></svg>`);
out('data/ask.json', JSON.stringify({ rates: ed.rates, pages: S.pages.filter(p => !p.noindex && !p.front).map(p => [p.title.split(' | ')[0], p.path, ...(p.also ? [p.also] : [])]), stories: [...ed.stories.map(s => [s.title, s.path, s.srcName]), ...ed.briefs.map(b => [b.text.length > 110 ? b.text.slice(0, 110).replace(/\s+\S*$/, '…') : b.text, b.path, b.label])] }));
out('data/ids.json', JSON.stringify([...new Set([...ed.stories, ...ed.own, ...ed.briefs, ...(S.explainers || [])].map(s => s.id).filter(Boolean))])); // what deploy/views.php may count
if (!preview && cfg.comments) { const r = cfg.commentRules || {}; out('data/talk.json', JSON.stringify({ '-': { free: r.approve === false, most: r.most, hide: r.hide, words: r.refuse }, ...Object.fromEntries([...ed.own, ...(S.explainers || [])].map(s => [s.id, [s.title, S.u(s.path)]])) })); } // the rules, and what readers may comment on, for deploy/talk.php
if (!preview && cfg.online) out('data/play.json', JSON.stringify(cfg.onlineRules || {})); // what deploy/play.php goes by
if (!preview && cfg.push) out('data/push.json', JSON.stringify({ site: S.abs(''), zone: cfg.timezone, ...cfg.pushRules, news: told(S) })); // what is new, for deploy/push.php
for (const [k, w] of Object.entries(ed.weather)) out(`data/weather-${k}.json`, JSON.stringify(w));
out('data/edition.json', JSON.stringify({ id: ed.now, lead: ed.lead.title }));
if (preview && fs.existsSync(path.join(root, 'test/fixtures/wx.json'))) out('data/wx.json', read('test/fixtures/wx.json'));
if (!preview) {
  const urls = S.pages.filter(p => !p.noindex), iso = t => new Date(t).toISOString().slice(0, 19) + 'Z', kept = val('dates') || (fixtures ? '' : path.join(root, 'data/cache/dates.json')); let was = {}; if (kept) try { was = JSON.parse(fs.readFileSync(kept, 'utf8')); } catch {}
  const when = dates(urls.filter(p => !p.mod), was, ed.now); if (kept) { fs.mkdirSync(path.dirname(kept), { recursive: true }); fs.writeFileSync(kept, JSON.stringify(when)); }
  out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(p => `<url><loc>${esc(S.abs(p.path))}</loc><lastmod>${iso(p.mod ?? when[p.path][1])}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  // nothing is closed here: the few files that are no pages (update.php, views.php and so on) say "noindex" themselves, and a list of closed addresses only alarms people who test the site
  out('robots.txt', `# ${cfg.name} is open to every search engine and every AI assistant.\nUser-agent: *\nAllow: /\n\nSitemap: ${S.abs('/sitemap.xml')}\n${ed.own.some(a => ed.now - a.t < 48 * 36e5) ? `Sitemap: ${S.abs('/sitemap-news.xml')}\n` : ''}`);
  { // the key that lets deploy/tell.mjs tell search engines about new pages: made once, kept with the cache, readable at the top of the site
    const at = path.join(root, 'data/cache/indexnow.txt'); let key = fs.existsSync(at) ? fs.readFileSync(at, 'utf8').trim() : ''; if (!/^[a-f0-9]{32}$/.test(key)) { key = fixtures ? '0'.repeat(32) : [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); if (!fixtures) { fs.mkdirSync(path.dirname(at), { recursive: true }); fs.writeFileSync(at, key); } } out(key + '.txt', key); }
  if (adsId(cfg)) out('ads.txt', `google.com, ${adsId(cfg)}, DIRECT, f08c47fec0942fa0\n`);
  out('manifest.webmanifest', JSON.stringify({ name: cfg.name, short_name: cfg.name, description: cfg.description, start_url: S.file(''), display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff', icons: [192, 512].map(s => ({ src: S.file(`assets/icon-${s}.png`), sizes: `${s}x${s}`, type: 'image/png', purpose: 'any' })) }));
  out('sw.js', read('src/sw.js').replace('__V__', version(['assets', 'js'].flatMap(d => walk(path.join(dist, d)).flatMap(f => [f, fs.readFileSync(path.join(dist, d, f))])))).replace('__BASE__', (cfg.basePath || '').replace(/\/$/, '')).replace('__PUSH__', cfg.push || ''));
  out('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(cfg.name)}</title><link>${esc(S.abs('/'))}</link><description>${esc(cfg.tagline)}</description><language>en</language>${fresh.slice(0, 40).map(e => `<item><title>${esc(e.title)}</title><link>${esc(S.abs(e.path))}</link><guid>${esc(S.abs(e.path))}</guid><pubDate>${new Date(e.t).toUTCString()}</pubDate><description>${esc(e.desc || e.text)}</description></item>`).join('')}</channel></rss>\n`);
  // Google News reads this one: your own articles of the last two days
  const recent = ed.own.filter(a => ed.now - a.t < 48 * 36e5); if (recent.length) out('sitemap-news.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${recent.map(a => `<url><loc>${esc(S.abs(a.path))}</loc><news:news><news:publication><news:name>${esc(cfg.name)}</news:name><news:language>${(a.lang || 'en').slice(0, 2)}</news:language></news:publication><news:publication_date>${iso(a.t)}</news:publication_date><news:title>${esc(a.title)}</news:title></news:news></url>`).join('\n')}\n</urlset>\n`);
}
if (!preview && !fixtures) console.log(`LEADS for the news desk (tools/news.mjs shows them)\n${ed.leads.join('\n')}\nEND OF LEADS\nPIECES of the last two days (tools/facebook.mjs reads them)\n${shelf(S).map(p => JSON.stringify(p)).join('\n')}\nEND OF PIECES`);
const kb = n => (n / 1024).toFixed(1) + ' KB', idx = path.join(dist, 'index.html');
console.log(`${S.pages.length} pages, front page ${kb(fs.statSync(idx).size)}, ${ed.stories.length} stories, ${ed.briefs.length} events, ${S.used.size} photos. ${path.relative(process.cwd(), dist)}/`);
if (/example\.com/.test(cfg.domain) && !preview) console.log('! Set "domain" in site.config.json. Until then every page tells search engines not to index it.');

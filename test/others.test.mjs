// From the day in "others" (site.config.json) on: your own work fills the site, and a few stories of other publishers stay.
import test, { after, before } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); let dir, site, out; const f = p => fs.readFileSync(path.join(out, p), 'utf8'), has = p => fs.existsSync(path.join(out, p));
const list = d => (has(d) ? fs.readdirSync(path.join(out, d)) : []), pages = () => fs.readdirSync(out, { recursive: true }).filter(n => n.endsWith('.html'));
const build = (others, { now = '2026-12-23T18:00:00Z', id = '' } = {}) => { const p = path.join(site, 'site.config.json'), c = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8')); fs.writeFileSync(p, JSON.stringify({ ...c, others, adsense: { ...c.adsense, publisherId: id } })); return execFileSync('node', ['build.mjs', '--fixtures', '--now', now, '--out', out], { cwd: site, env: { ...process.env, SITE_DOMAIN: 'https://www.example.org' } }).toString(); };
/** Every address on every page, in the puzzles and in the search bar leads to a page of this edition. */
const dead = () => { const bad = new Set(), ok = u => { const p = decodeURIComponent(u.split(/[?#]/)[0]); return /^\/(update|views)\.php$/.test(p) || (p.endsWith('/') ? has(p.slice(1) + 'index.html') : has(p.slice(1))); }; for (const n of pages()) for (const m of f(n).matchAll(/(?:href|src)="(\/[^"/][^"]*|\/)"|&quot;path&quot;:&quot;(\/.*?)&quot;/g)) if (!ok(m[1] || m[2])) bad.add(`${n}: ${m[1] || m[2]}`); for (const [, p] of JSON.parse(f('data/ask.json')).stories) if (!ok(p)) bad.add('search: ' + p); return [...bad]; };
before(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-')); site = path.join(dir, 'site'); out = path.join(dir, 'out'); fs.cpSync(root, site, { recursive: true, filter: f => !/[\\/](\.git|dist|preview|package|node_modules|puzzles)$|[\\/]data[\\/]photos$|articles[\\/].*\.md$|haiti[\\/]20\d\d-\d\d/.test(f) });
  const put = (n, title, date, more = '') => fs.writeFileSync(path.join(site, 'content/articles', n + '.md'), `---\ntitle: ${title}\ndesc: What it is about.\ndate: ${date}\nphoto: market\n${more}---\nThe first paragraph.\n\nThe second one.\n`);
  put('newest', 'A market opens on the quay', '2026-12-23 09:00', 'topic: Haiti\nsection: business\n'); put('second', 'Three gardens on one roof', '2026-12-21 09:00', 'section: environment\n'); put('third', 'How a bell is cast', '2026-12-20 09:00', 'section: culture\n'); put('oldest', 'What the lighthouse keeper wrote', '2026-10-02 09:00', 'section: culture\n');
}); after(() => fs.rmSync(dir, { recursive: true }));
test('until the day comes, the site stays as it is', () => {
  build({ from: '2026-12-24', max: 10, description: 'Soon.' }, { id: 'pub-1234567890123456' }); assert.ok(list('story').length > 40); assert.match(f('index.html'), /<h1>World news today<\/h1>/); assert.ok(!/From other newsrooms|Soon\./.test(f('index.html')));
  assert.ok(!f('index.html').includes('adsbygoogle.js'), 'no ads beside the news of others'); assert.match(f('index.html'), /name="google-adsense-account" content="ca-pub-1234567890123456"/);
});
test('from that day on, your own work comes first', () => {
  fs.rmSync(path.join(site, 'data/puzzles'), { recursive: true, force: true }); assert.match(build({ from: '2026-12-23', max: 10, description: 'News from Haiti, and more.' }), /4 of your own/); const front = f('index.html'), main = front.slice(front.indexOf('<main'));
  assert.equal(list('story').length, 10); assert.ok(list('event').length <= 6); assert.match(front, /<h1>News from Haiti and the world<\/h1>/); assert.match(front, /name="description" content="News from Haiti, and more\."/);
  const mid = +main.match(/data-mount="flow" data-props="\{&quot;at&quot;:(\d+)/)[1], covers = [...main.matchAll(/<article class="cv [^]*?<h2><a href="([^"]+)"/g)].map(m => m[1]); assert.equal(covers[mid], '/articles/newest/'); assert.equal(covers.filter(u => u.startsWith('/articles/')).length, 4, 'all of your own are on a cover'); assert.ok(main.indexOf('From other newsrooms') > main.indexOf('Play today'));
  assert.deepEqual(dead(), []); const shown = new Set([...main.matchAll(/href="(\/story\/[^"]+)"/g)].map(m => m[1])); assert.equal(shown.size, 10, 'each of them has its place on the front page');
  for (const n of list('story')) assert.match(f(`story/${n}/index.html`), /noindex,follow/); assert.ok(!f('sitemap.xml').includes('/story/')); assert.match(f('culture/index.html'), /How a bell is cast[^]*What the lighthouse keeper wrote/); assert.match(f('about/index.html'), /At most 10 stories at a time/); assert.ok(!/three weeks/.test(f('saved/index.html') + f('404.html')));
  assert.ok(!f('index.html').includes('google-adsense-account') && !has('ads.txt'));
});
test('the puzzles of the day keep the stories that they lead to', () => {
  // on the real site the day's puzzles are saved with the first edition of the day; here they are taken from its pages
  const was = new Set(list('story')), of = g => JSON.parse(f(`games/${g}/index.html`).match(new RegExp(`data-mount="${g}" data-props="([^"]*)"`))[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')), { n, rows, words } = of('hunt'), saved = { date: '2026-12-23', gap: of('gap').q, order: of('order').q, hunt: { n, rows, words }, sudoku: of('sudoku').grids };
  const asked = new Set([...saved.gap, ...words].map(x => x.path).filter(p => p.startsWith('/story/')).map(p => p.split('/')[2])); assert.ok(asked.size > 1); fs.mkdirSync(path.join(site, 'data/puzzles'), { recursive: true }); fs.writeFileSync(path.join(site, 'data/puzzles/2026-12-23.json'), JSON.stringify(saved));
  build({ from: '2026-12-23', max: 1 }, { now: '2026-12-24T03:00:00Z' }); assert.deepEqual(dead(), []); assert.deepEqual(list('story').sort(), [...asked].sort()); assert.ok([...asked].every(n => was.has(n)));
});
test('no stories of others at all, and the number from Google', () => {
  fs.rmSync(path.join(site, 'data/puzzles'), { recursive: true, force: true }); build({ from: '2026-12-23', max: 0 }, { id: 'ca-pub-1234567890123456' }); assert.equal(list('story').length, 0); assert.ok(!f('index.html').includes('From other newsrooms')); assert.deepEqual(dead(), []);
  assert.equal(f('ads.txt'), 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n'); for (const n of pages()) assert.ok(f(n).includes('name="google-adsense-account" content="ca-pub-1234567890123456"'), n); assert.match(f('index.html'), /adsbygoogle\.js\?client=ca-pub-1234567890123456"/);
});

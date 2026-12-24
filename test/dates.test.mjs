// The dates in sitemap.xml are true, every page has one address, and lists that only repeat another page stay out of search engines.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { gist, listed, dates } from '../lib/dates.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), T0 = Date.parse('2026-12-23T18:00:00Z');
test('what a page says: words and links, not ages, results or other tools', () => {
  const a = '<h1>Tide</h1><p>High water <time datetime="x">3 hours ago</time>, <output data-f="n">7</output> feet. <a class="z" href="/a/">More</a></p><script>var x = 1</script><svg><path/></svg><section class="wrap tools"><h2>Also useful</h2>9 days</section>';
  assert.equal(gist(a), 'Tide High water , feet. [/a/] More'); assert.equal(gist(a.replace('3 hours', '4 hours').replace('>7<', '>8<').replace('9 days', '8 days').replace('var x = 1', 'var x = 2')), gist(a)); assert.notEqual(gist(a.replace('High', 'Low')), gist(a)); assert.notEqual(gist(a.replace('/a/', '/b/')), gist(a));
  assert.equal(listed('<a href="/story/one-1/">1</a><a href="/about/">x</a><a data-read href="https://d.org/articles/two/">2</a><a href="/story/one-1/">again</a><a href="/articles/">all</a>'), '/story/one-1/ https://d.org/articles/two/');
});
test('a date moves only when the page does', () => {
  const p = [{ path: '/a/', gist: 'one' }, { path: '/b/', gist: 'two' }], d1 = dates(p, {}, 1000); assert.deepEqual([d1['/a/'][1], d1['/b/'][1]], [1000, 1000]); const d2 = dates([p[0], { path: '/b/', gist: 'new' }, { path: '/c/', gist: 'x' }], JSON.parse(JSON.stringify(d1)), 2000); assert.deepEqual(Object.entries(d2).map(([k, v]) => [k, v[1]]), [['/a/', 1000], ['/b/', 2000], ['/c/', 2000]]);
  for (const bad of [null, undefined, [], { '/a/': 'x' }, { '/a/': [d1['/a/'][0], 5000] }]) assert.equal(dates(p, bad, 2000)['/a/'][1], 2000, 'a broken note or a date still to come counts for nothing');
});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-')), build = (n, t, domain = 'https://mondovelle.com') => { execFileSync('node', ['build.mjs', '--fixtures', '--now', new Date(t).toISOString(), '--out', path.join(dir, n), '--dates', path.join(dir, 'dates.json')], { cwd: root, env: { ...process.env, SITE_DOMAIN: domain } }); return p => fs.readFileSync(path.join(dir, n, p), 'utf8'); };
const map = f => Object.fromEntries([...f('sitemap.xml').matchAll(/<loc>https:\/\/mondovelle\.com([^<]*)<\/loc><lastmod>([^<]*)<\/lastmod>/g)].map(m => [m[1], m[2]]));
const one = build('1', T0), A = map(one), B = map(build('2', T0 + 36e5)), C = map(build('3', T0 + 864e5));
test('sitemap.xml: an hour later nothing has changed, a day later only the pages of the day', () => {
  assert.ok(Object.keys(A).length > 80); assert.deepEqual(Object.keys(A).filter(p => B[p] !== A[p]), [], 'an hour later'); const day = Object.keys(A).filter(p => C[p] && C[p] !== A[p]).sort(); assert.ok(day.includes('/games/sudoku/') && day.includes('/moon/')); for (const p of day) assert.match(p, /^\/(games\/.*|moon\/|sun\/|dates\/|days-until\/|haiti\/|news\/|articles\/.*|explainers\/|world\/|politics\/|business\/|science\/|environment\/|health\/|culture\/|time\/)?$/, `${p} did not change`);
  for (const p of ['/convert/cm-to-inches/', '/days-until/christmas/', '/days-until/easter/', '/terms/', '/privacy/', '/about/', '/period/', '/loan/', '/tools/']) { assert.ok(A[p], p); assert.equal(C[p], A[p], p); }
});
test('the newest month of a list only repeats the list: closed to search engines, but its links count', () => { for (const p of ['haiti', 'news']) { assert.match(one(`${p}/2026-12/index.html`), /<meta name="robots" content="noindex,follow">/); assert.ok(A[`/${p}/`] && !A[`/${p}/2026-12/`]); assert.match(one(`${p}/index.html`), /<meta name="robots" content="index,follow/); } });
test('http:// goes on by https://, first thing on every page, only at our own address and without a loop', () => {
  const go = href => { const s = one('haiti/index.html').match(/<head>\s*<meta charset="utf-8">\s*<script>([^<]*)<\/script>/)[1], u = new URL(href); let to = null; vm.runInNewContext(s, { location: { protocol: u.protocol, hostname: u.hostname, href: u.href, replace: x => { to = x; } } }); return to; };
  assert.equal(go('http://mondovelle.com/haiti/?x=1#a'), 'https://mondovelle.com/haiti/?x=1#a'); assert.equal(go('https://mondovelle.com/haiti/'), null); assert.equal(go('http://127.0.0.1:8080/haiti/'), null);
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []); for (const f of walk(path.join(dir, '1'))) assert.equal(fs.readFileSync(f, 'utf8').split("location.protocol==='http:'").length, 2, f);
});
test('the page of all tools gets a new date with a new tool, and no page names an old number of cities', async () => {
  const D = path.join(dir, 'copy'); fs.cpSync(root, D, { recursive: true, filter: f => !/[\\/](\.git|dist|preview|package|node_modules)$/.test(f) }); const p = path.join(D, 'lib/html.mjs'), s = fs.readFileSync(p, 'utf8'), a = 'Countdown, laps and focus sessions'; assert.equal(s.split(a).length, 2); fs.writeFileSync(p, s.replace(a, 'Countdown, laps, focus sessions and an egg clock'));
  const notes = path.join(dir, 'notes.json'), run = (cwd, t) => { execFileSync('node', ['build.mjs', '--fixtures', '--now', new Date(t).toISOString(), '--out', path.join(dir, 'x'), '--dates', notes], { cwd, env: { ...process.env, SITE_DOMAIN: 'https://mondovelle.com' } }); return p => fs.readFileSync(path.join(dir, 'x', p), 'utf8'); };
  const o = map(run(root, T0)), n = map(run(D, T0 + 36e5)); assert.deepEqual(Object.keys(o).filter(p => o[p] !== n[p]), ['/tools/']);
  const { CITIES } = await import('../src/js/lib/cities.js'); for (const p of ['time', 'sun', 'tools']) for (const m of one(`${p}/index.html`).matchAll(/(over )?(\d+) cities/g)) assert.ok(m[1] ? +m[2] < CITIES.length : +m[2] === CITIES.length, `${p}: ${m[0]}`);
});
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

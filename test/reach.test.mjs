// What brings readers to the site: the page on dollars and gourdes, the share buttons, and the notice to search engines.
import test, { after, before } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { ask } from '../src/js/lib/ask.js'; import { news } from '../deploy/tell.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); let dir; const f = p => fs.readFileSync(path.join(dir, p), 'utf8');
before(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-')); execFileSync('node', ['build.mjs', '--fixtures', '--now', '2026-12-22T15:00:00Z', '--out', dir], { cwd: root }); }); after(() => fs.rmSync(dir, { recursive: true }));
test('dollars, gourdes and Haitian dollars', () => {
  const p = f('currency/usd-to-htg/index.html'); assert.match(p, /<title>US dollar to Haitian gourde today: 1 USD = 130\.92 HTG/); assert.match(p, /<td>\$100<\/td><td>13,092 HTG<\/td>/); assert.match(p, /<td>1,000 HTG<\/td><td>\$7\.64<\/td>/); assert.match(p, /500 gourdes, or about \$3\.82 today/); assert.match(p, /Le 22 décembre 2026, 1 dollar américain vaut 130,92 gourdes/); assert.match(p, /<path d="M56\.0 [\d. L]+" class="ln"/); assert.ok(!/noindex|NaN|undefined/.test(p));
  assert.equal(JSON.parse(f('data/ask.json')).rates.rates.HTG, 130.92); assert.match(f('index.html'), /130\.92 gourdes/); assert.ok(f('sitemap.xml').includes('/currency/usd-to-htg/')); assert.match(f('currency/index.html'), /href="[^"]*\/currency\/usd-to-htg\/"/);
  assert.equal(ask('100 usd to gourdes', { now: Date.parse('2026-12-22T19:00:00Z'), rates: JSON.parse(f('data/ask.json')).rates }).v.replace(/[^\d,.]/g, ''), '13,092.00');
});
test('passing a page on, and telling search engines', () => {
  for (const [p, path] of [['explainers/half-hour-time-zones/index.html', '/explainers/half-hour-time-zones/'], ['currency/usd-to-htg/index.html', '/currency/usd-to-htg/']]) { const h = f(p), url = encodeURIComponent(`https://mondovelle.com${path}`); assert.ok(h.includes(`https://www.facebook.com/sharer/sharer.php?u=${url}"`), p); assert.match(h, /href="https:\/\/wa\.me\/\?text=[^"]+utm_source%3Dwhatsapp"/); assert.ok(h.includes(`data-to="${path}"`)); }
  assert.equal(f('0'.repeat(32) + '.txt'), '0'.repeat(32)); const map = f('sitemap.xml'), d = 'https://mondovelle.com', all = news(map, {}, d), told = Object.fromEntries(all); assert.ok(all.length > 60 && all.every(([u]) => u.startsWith(d) && !u.includes('/story/')) && all.some(([u]) => u.endsWith('/explainers/half-hour-time-zones/'))); assert.deepEqual(news(map, told, d), []);
  const x = d + '/explainers/half-hour-time-zones/'; assert.deepEqual(news(map, { ...told, [d + '/moon/']: 'an earlier edition' }, d), [], 'a tool page is told once'); assert.deepEqual(news(map, { ...told, [x]: 'an earlier version' }, d).map(e => e[0]).sort(), [d + '/', x].sort(), 'a changed article is told again, with the front page');
  assert.ok(!/twice an hour|every half hour/.test(f('about/index.html') + f('index.html')));
});

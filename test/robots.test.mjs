// Search engines and AI assistants: nothing is closed to them, somebody notices when the web host turns them away, and readers can make the site a favorite on Google.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import http from 'node:http'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { check, ROBOTS } from '../deploy/robots.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
test('robots.txt closes nothing, and the files that are no pages say so themselves', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-')); try {
    execFileSync('node', ['build.mjs', '--fixtures', '--now', '2026-12-29T15:00:00Z', '--out', dir], { cwd: root }); const f = p => fs.readFileSync(path.join(dir, p), 'utf8'), txt = f('robots.txt');
    assert.ok(!/disallow/i.test(txt)); assert.match(txt, /^User-agent: \*\nAllow: \/$/m); assert.match(txt, /^Sitemap: https:\/\/mondovelle\.com\/sitemap\.xml$/m);
    for (const p of ['update', 'views', 'talk', 'play', 'push']) assert.match(fs.readFileSync(path.join(root, `deploy/${p}.php`), 'utf8'), /header\('X-Robots-Tag: noindex'\);/, p);
    assert.match(f('about/index.html'), /<th scope="row">Second address<\/th><td>mondovelle\.online\. It is ours too and leads to mondovelle\.com\.<\/td>/); assert.match(f('index.html'), /"alternateName":\["Mondovelle News","mondovelle\.com"\]/);
    // most pages are open: only the few stories of other publishers and some lists are not
    const all = fs.readdirSync(dir, { recursive: true }).map(String).filter(p => p.endsWith('.html')), shut = all.filter(p => /<meta name="robots" content="noindex/.test(f(p))); assert.ok(shut.length < all.length / 5, `${shut.length} of ${all.length}`);
    assert.ok(!f('articles/why-did-rome-fall/index.html').includes('preferences/favorites'), 'no button before Google lists the site');
  } finally { fs.rmSync(dir, { recursive: true }); }
});
test('the check: who is turned away, and what is said about it', async () => {
  let no = () => false, txt = 'User-agent: *\nAllow: /\n'; const seen = new Set(), h = http.createServer((q, a) => { const who = q.headers['user-agent']; seen.add(who); if (no(who)) { a.writeHead(403).end('Forbidden'); return; } a.writeHead(200, { 'content-type': 'text/html' }).end(q.url === '/robots.txt' ? txt : '<title>A page | Mondovelle</title>'); });
  await new Promise(r => h.listen(0, '127.0.0.1', r)); const at = `http://127.0.0.1:${h.address().port}`, go = () => check(at, ['/', '/about/'], 'Mondovelle', { wait: 0 }); try {
    let r = await go(); assert.equal(r.trouble, false); assert.match(r.say, /^Robots: all 17 can open the site: Google, Google AdSense, AdSense display bot, /); for (const ua of Object.values(ROBOTS)) assert.ok(seen.has(ua));
    no = who => /PerplexityBot|GPTBot/.test(who); r = await go(); assert.ok(r.trouble); assert.equal(r.say, 'Robots: 2 of 17 cannot open the site: OpenAI (answer 403 at /robots.txt), Perplexity (answer 403 at /robots.txt).');
    no = () => true; r = await go(); assert.ok(r.trouble); assert.match(r.say, /ordinary readers do not get \/robots\.txt either \(answer 403\)/);
    no = () => false; txt = 'User-agent: *\nDisallow: /\n'; r = await go(); assert.ok(r.trouble); assert.match(r.say, /robots\.txt closes everything/);
  } finally { h.close(); }
});
test('the button for favorites on Google, once Google lists the site, and our page on Facebook', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-')), site = path.join(dir, 'site'), out = path.join(dir, 'out'), f = p => fs.readFileSync(path.join(out, p), 'utf8'); try {
    fs.cpSync(root, site, { recursive: true, filter: f => !/[\\/](\.git|dist|preview|package|node_modules|puzzles)$|[\\/]data[\\/]photos$/.test(f) }); const at = path.join(site, 'site.config.json'); fs.writeFileSync(at, JSON.stringify({ ...JSON.parse(fs.readFileSync(at, 'utf8')), favorites: true, profiles: ['https://www.facebook.com/example'] }));
    execFileSync('node', ['build.mjs', '--fixtures', '--alone', '--now', '2026-12-29T15:00:00Z', '--out', out], { cwd: site }); const link = /<a class="gel sm fav" href="https:\/\/www\.google\.com\/preferences\/favorites\?q=mondovelle\.com" target="_blank" rel="noopener">/;
    for (const p of ['articles/why-did-rome-fall', 'explainers/half-hour-time-zones']) { assert.match(f(p + '/index.html'), link, p); assert.match(f(p + '/index.html'), /Add to favorites on Google/); } assert.match(f('articles/details-de-noel-pas-dans-la-bible/index.html'), /Ajouter aux favoris sur Google/);
    assert.ok(!f('index.html').includes('preferences/favorites')); assert.match(f('about/index.html'), /"sameAs":\["https:\/\/www\.facebook\.com\/example"\]/);
    // the site's page on Facebook: a row on the page About, and a line at the foot of every page
    assert.match(f('about/index.html'), /<th scope="row">On Facebook<\/th><td><a href="https:\/\/www\.facebook\.com\/example" target="_blank" rel="me noopener">Mondovelle<\/a><\/td>/);
    for (const p of ['index.html', 'games/chess/index.html', 'articles/why-did-rome-fall/index.html']) assert.match(f(p).split('<footer class="foot"')[1], /<a href="https:\/\/www\.facebook\.com\/example" target="_blank" rel="me noopener">Follow us on Facebook<\/a>/, p);
  } finally { fs.rmSync(dir, { recursive: true }); }
});

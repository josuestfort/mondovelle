// Tells Bing, Yandex, Naver, Seznam and Yep about pages that are new or have changed (indexnow.org).
// Google does not take part: it reads sitemap.xml by itself, once the site is confirmed in Search Console.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
/** Which addresses are worth telling: pages never told before, articles that changed, and with a new article also the two pages that list it. */
export function news(sitemap, told, domain) {
  const all = [...sitemap.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map(m => [m[1].replace(/&amp;/g, '&'), m[2]]), is = u => /^\/(articles|explainers)\/[^/]+\/$/.test(u.slice(domain.length)), out = all.filter(([u, t]) => !(u in told) || (is(u) && told[u] !== t));
  if (out.some(([u]) => is(u))) for (const p of ['/', '/haiti/', '/news/', '/articles/']) { const x = all.find(a => a[0] === domain + p); if (x && !out.includes(x)) out.push(x); }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(process.argv[1]), '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), domain = JSON.parse(read('site.config.json')).domain.replace(/\/$/, ''), memo = path.join(root, 'data/cache/told.json');
  try {
    const key = read('data/cache/indexnow.txt').trim(), told = fs.existsSync(memo) ? JSON.parse(fs.readFileSync(memo, 'utf8')) : {}, list = news(read('dist/sitemap.xml'), told, domain); if (!list.length) { console.log('Search engines: nothing new to tell.'); process.exit(0); }
    const seen = await fetch(`${domain}/${key}.txt`, { signal: AbortSignal.timeout(20e3) }).then(r => r.ok ? r.text() : '', () => ''); if (seen.trim() !== key) { console.log('Search engines: the key is not on the site yet. The next edition will try again.'); process.exit(0); }
    const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(domain).host, key, keyLocation: `${domain}/${key}.txt`, urlList: list.map(x => x[0]).slice(0, 1000) }), signal: AbortSignal.timeout(30e3) });
    if (r.status === 200 || r.status === 202) { fs.writeFileSync(memo, JSON.stringify({ ...told, ...Object.fromEntries(list) })); console.log(`Search engines: told about ${list.length} pages (${r.status}).`); } else console.log(`::warning::Search engines did not take the list (${r.status}). The next edition will try again.`);
  } catch (e) { console.log(`::warning::Search engines were not told: ${e.message}`); }
}

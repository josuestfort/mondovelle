// Once a day: can the robots of search engines and AI assistants open the site? Web hosts sometimes turn them away and tell nobody,
// and a page that a robot cannot open appears neither in search results nor in AI answers. The result stands in the report of every build.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const like = s => `Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ${s}) Chrome/145.0.0.0 Safari/537.36`, READER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36';
/** The names under which they come, as their makers publish them. */
export const ROBOTS = {
  Google: 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'Google AdSense': 'Mediapartners-Google', 'AdSense display bot': like('Google-Display-Ads-Bot'), 'Google Search Console': like('Google-InspectionTool/1.0;'), 'other Google products': like('GoogleOther'), Bing: like('bingbot/2.0; +http://www.bing.com/bingbot.htm'), DuckDuckGo: 'DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)',
  Apple: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)',
  'ChatGPT search': like('OAI-SearchBot/1.0; +https://openai.com/searchbot'), ChatGPT: like('ChatGPT-User/1.0; +https://openai.com/bot'), OpenAI: like('GPTBot/1.2; +https://openai.com/gptbot'),
  Perplexity: like('PerplexityBot/1.0; +https://perplexity.ai/perplexitybot'), 'Claude search': like('Claude-SearchBot/1.0; +Claude-SearchBot@anthropic.com'), Claude: like('ClaudeBot/1.0; +claudebot@anthropic.com'),
  'Meta AI': 'meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)', Facebook: 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', WhatsApp: 'WhatsApp/2.23.20.0'
};
const pause = ms => new Promise(r => setTimeout(r, ms));
/** An empty answer means: open. Anything else says what stands in the way. */
async function look(at, who, mark) {
  try {
    const r = await fetch(at, { headers: { 'user-agent': who, accept: 'text/html,text/plain,*/*' }, signal: AbortSignal.timeout(20e3) }), text = await r.text();
    return r.status !== 200 ? `answer ${r.status}` : /noindex/i.test(r.headers.get('x-robots-tag') || '') ? 'closed by the host' : !mark.test(text) ? 'a different page' : /robots\.txt$/.test(at) && /^\s*Disallow:\s*\/\s*$/mi.test(text) ? 'robots.txt closes everything' : '';
  } catch (e) { return e.name === 'TimeoutError' ? 'no answer' : 'no connection'; }
}
/** Opens a few pages under each name. The first visitor is an ordinary browser: if even that one gets nothing, the robots are not the matter. */
export async function check(domain, pages, name, { robots = ROBOTS, wait = 120 } = {}) {
  const mark = p => p === '/robots.txt' ? /^User-agent:/mi : new RegExp(`<title>[^<]*${name}`), all = ['/robots.txt', ...pages], out = []; for (const p of all) { const no = await look(domain + p, READER, mark(p)); if (no) return { trouble: true, say: `Robots: not checked, because ordinary readers do not get ${p} either (${no}).` }; }
  for (const [who, ua] of Object.entries(robots)) for (const p of all) { await pause(wait); const no = await look(domain + p, ua, mark(p)); if (no) { out.push(`${who} (${no} at ${p})`); break; } }
  const n = Object.keys(robots).length; return out.length ? { trouble: true, say: `Robots: ${out.length} of ${n} cannot open the site: ${out.join(', ')}.` } : { trouble: false, say: `Robots: all ${n} can open the site: ${Object.keys(robots).join(', ')}.` };
}
/** Does the web host itself send the old address with http to https? The line in the pages does it only in browsers; a search engine may keep the http address. */
export async function plain(domain, page = '/haiti/') {
  const to = domain + page; try { const r = await fetch(to.replace(/^https:/, 'http:'), { redirect: 'manual', headers: { 'user-agent': ROBOTS.Google }, signal: AbortSignal.timeout(20e3) }), at = r.headers.get('location') || ''; return r.status === 301 && at === to ? 'http: leads to https.' : `http: does NOT lead to https (answer ${r.status}${at ? `, to ${at}` : ''}).`; } catch { return 'http: no answer.'; }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(process.argv[1]), '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), memo = path.join(root, 'data/cache/robots.json');
  try {
    const cfg = JSON.parse(read('site.config.json')), domain = cfg.domain.replace(/\/$/, ''), last = fs.existsSync(memo) ? JSON.parse(fs.readFileSync(memo, 'utf8')) : { at: 0 }, tell = (r, at) => console.log(`${r.trouble ? '::warning::' : ''}${r.say} Checked ${new Date(at).toISOString().slice(0, 16).replace('T', ' ')} UTC.`);
    console.log(await plain(domain)); const many = Object.keys(ROBOTS).length; if (last.many === many && Date.now() - last.at < (last.trouble ? 6 : 24) * 36e5) { tell(last, last.at); process.exit(0); }
    const mine = [...read('dist/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].slice(domain.length)), pages = ['/', '/about/', '/privacy/', mine.find(p => /^\/articles\/[^/]+\/$/.test(p)), mine.find(p => /^\/explainers\/[^/]+\/$/.test(p))].filter(Boolean);
    const r = { ...await check(domain, pages, cfg.name), at: Date.now(), many }; fs.mkdirSync(path.dirname(memo), { recursive: true }); fs.writeFileSync(memo, JSON.stringify(r)); tell(r, r.at);
  } catch (e) { console.log(`::warning::Robots: not checked: ${e.message}`); }
}

// A few sentences of background for each event, from the introduction of its Wikipedia article (CC BY-SA 4.0).
import fs from 'node:fs'; import path from 'node:path'; import { trim } from './parse.mjs';
/** The article an event belongs to: its running topic, else the first proper name it links to. */
export const article = b => b.topic && b.page ? b.page : [b.page, ...(b.links || [])].find(t => t && /^[\p{Lu}\d]/u.test(t)) || '';
export function intros(json, titles) {
  const q = JSON.parse(json).query || {}, to = new Map([...(q.normalized || []), ...(q.redirects || [])].map(r => [r.from, r.to])), by = new Map((q.pages || []).map(p => [p.title, p.extract || '']));
  return Object.fromEntries(titles.map(t => { let n = t; for (let i = 0; i < 4 && to.has(n); i++) n = to.get(n); const x = trim((by.get(n) || '').replace(/\s*\([^()]*(?:\([^()]*\)[^()]*)*\)/g, ''), 520); return [t, x.length > 50 && !/may refer to|refers to:/.test(x) ? x : '']; }));
}
export async function background({ root, ed, net, offline, log = console.log }) {
  const f = path.join(root, 'data/cache/background.json'), known = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}, fresh = t => known[t] && ed.now - known[t].at < 7 * 864e5;
  if (!offline && net) try {
    const ask = [...new Set(ed.briefs.map(article).filter(t => t && !fresh(t)))];
    for (let i = 0; i < ask.length; i += 20) { const part = ask.slice(i, i + 20); for (const [t, x] of Object.entries(intros(await net(`https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=extracts&exintro=1&explaintext=1&exlimit=20&titles=${encodeURIComponent(part.join('|'))}`), part))) known[t] = { at: ed.now, x }; }
    for (const t of Object.keys(known)) if (ed.now - known[t].at > 21 * 864e5) delete known[t];
    fs.writeFileSync(f, JSON.stringify(known));
  } catch (e) { log(`  ✗ background     ${e.message}`); }
  for (const b of ed.briefs) { const t = article(b), x = known[t]?.x; if (x) { b.about = x; b.aboutPage = t; } }
}

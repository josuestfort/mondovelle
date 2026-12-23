// The forecast for the cities on the Haiti page and on the World page, from MET Norway (free, CC BY 4.0, https://api.met.no).
// Each city is asked for again only when its forecast has run out, as MET Norway wishes. Without an answer the last one stays for a day and a half.
import fs from 'node:fs'; import path from 'node:path'; import { LISTS, read, keep, days } from '../src/js/lib/forecast.js';
const HOUR = 36e5;
export async function weather({ root, now, ask, offline = false, get = null, log = console.log }) {
  const file = path.join(root, 'data/cache/weather.json'), cities = [...new Map(Object.values(LISTS).flat().map(c => [c.id, c])).values()]; let old = {}, good = 0, fresh = 0, why = ''; if (!get) try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* the first time */ }
  const all = {}, todo = [...cities], one = async c => {
    const was = old[c.id], url = `https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${c.lat}&lon=${c.lon}`; if (was && now < was.until && days(was.f, c.tz, now).length > 5) { all[c.id] = was; good++; return; }
    try { if (offline && !get) throw new Error('no connection'); const r = get ? { text: await get(url), until: 0 } : await ask(url, async r => ({ text: await r.text(), until: Date.parse(r.headers.get('expires')) || 0 })), f = keep(read(JSON.parse(r.text), c.tz), was?.f); if (days(f, c.tz, now).length < 4) throw new Error('no forecast for the coming days'); all[c.id] = { at: now, until: Math.min(Math.max(r.until, now + HOUR / 2), now + 6 * HOUR), f }; good++; fresh++; }
    catch (e) { why = e.message; if (was && now - was.at < 36 * HOUR && days(was.f, c.tz, now).length > 3) { all[c.id] = was; good++; } }
  };
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) await one(todo.shift()); })); // three at a time, far below the limit
  if (!get && good) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(all)); }
  log(good ? `  ✓ weather        ${good} of ${cities.length} cities, ${fresh} new${why ? ` (${why})` : ''}` : `  ✗ weather        ${why}`);
  const out = {}; for (const [k, list] of Object.entries(LISTS)) { const have = list.filter(c => all[c.id]); if (have.length > list.length / 2 && all[list[0].id]) out[k] = { at: Math.min(...have.map(c => all[c.id].at)), cities: Object.fromEntries(have.map(c => [c.id, all[c.id].f])) }; } return out;
}

// Weather for readers. Turns a forecast of MET Norway (locationforecast 2.0) into the present hour and the coming days, and draws both.
// The build uses this file for the pages; the browser uses it for the hour, the units and the city that a reader chooses.
import * as A from './almanac.js'; import { cityById } from './cities.js';
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** The capitals of the ten departments of Haiti, and Saint-Marc. */
export const HAITI = `Port-au-Prince|18.54|-72.34
Cap-Haïtien|19.76|-72.2
Gonaïves|19.45|-72.69
Saint-Marc|19.11|-72.7
Les Cayes|18.2|-73.75
Jacmel|18.23|-72.54
Jérémie|18.65|-74.12
Port-de-Paix|19.94|-72.83
Hinche|19.15|-72.01
Fort-Liberté|19.66|-71.84
Miragoâne|18.45|-73.09`.split('\n').map(l => { const [name, lat, lon] = l.split('|'); return { name, lat: +lat, lon: +lon, cc: 'HT', tz: 'America/Port-au-Prince', id: slug(name) }; });
export const WORLD = ['new-york', 'miami', 'montreal', 'mexico-city', 'santo-domingo', 'sao-paulo', 'santiago', 'london', 'paris', 'dakar', 'lagos', 'cairo', 'johannesburg', 'dubai', 'delhi', 'beijing', 'tokyo', 'sydney'].map(cityById);
export const LISTS = { haiti: HAITI, world: WORLD };

const SAY = { clear: 'clear', fair: 'mostly clear', partly: 'partly cloudy', cloudy: 'cloudy', fog: 'fog', drizzle: 'light rain', rain: 'rain', downpour: 'heavy rain', showers: 'showers', storm: 'thunderstorms', sleet: 'sleet', flurries: 'light snow', snow: 'snow' };
/** One of the words above for each of MET Norway's symbols, such as "lightrainshowersandthunder_day". */
export const kind = code => { const c = String(code || '').replace(/_.*/, ''); return !c ? 'cloudy' : /thunder/.test(c) ? 'storm' : /sleet/.test(c) ? 'sleet' : /snow/.test(c) ? (/light/.test(c) ? 'flurries' : 'snow') : /showers/.test(c) ? 'showers' : /rain/.test(c) ? (/light/.test(c) ? 'drizzle' : /heavy/.test(c) ? 'downpour' : 'rain') : { clearsky: 'clear', fair: 'fair', partlycloudy: 'partly', fog: 'fog' }[c] || 'cloudy'; };
export const say = k => SAY[k] || SAY.cloudy;
const icon = (k, night) => ({ clear: night ? 'moon' : 'sun', fair: night ? 'moon' : 'partly', partly: night ? 'cloud' : 'partly', cloudy: 'cloud', fog: 'cloud', sleet: 'snow', flurries: 'snow', snow: 'snow' }[k] || 'rain'), one = n => Math.round(n * 10) / 10;

/** { t: first hour, m: the hour of the day from which the first day is known, h: [[°C, kind, m/s, % humidity], one for each hour], d: [[day, low °C, high °C, kind, mm of rain, m/s of wind], ...] } */
export function read(json, tz) {
  const days = new Map(), h = []; let t0 = 0, m;
  const day = t => { const p = A.partsIn(t, tz), k = A.ymd(p.y, p.m, p.d); if (!days.has(k)) days.set(k, { c: [], mm: 0, w: 0, far: 99, k: '' }); return [days.get(k), p]; };
  for (const { time, data } of json.properties.timeseries) {
    const t = Date.parse(time), i = data.instant.details, n1 = data.next_1_hours, n6 = data.next_6_hours, next = n1 || n6, [d, p] = day(t); m ??= p.h; d.c.push(i.air_temperature); d.w = Math.max(d.w, i.wind_speed || 0);
    if (next) { const [to] = day(t + (n1 ? 18e5 : 108e5)); to.mm += next.details?.precipitation_amount || 0; if (!n1 && next.details?.air_temperature_max !== undefined) to.c.push(next.details.air_temperature_max, next.details.air_temperature_min); } // a block of six hours belongs to the day of its middle
    const s = (data.next_12_hours || n6 || n1)?.summary?.symbol_code, far = Math.abs(p.h + p.min / 60 - 7); if (s && far < d.far) { d.far = far; d.k = kind(s); } // the twelve hours after seven in the morning say best what the day is like
    if (n1 && (!h.length || t === t0 + h.length * 36e5) && h.length < 60) { if (!h.length) t0 = t; h.push([one(i.air_temperature), kind(n1.summary.symbol_code), one(i.wind_speed || 0), Math.round(i.relative_humidity || 0)]); }
  }
  const d = [...days].filter(([, x], n) => x.k && (n === 0 || x.c.length > 3)).slice(0, 8).map(([k, x]) => [k, one(Math.min(...x.c)), one(Math.max(...x.c)), x.k, one(x.mm), one(x.w)]); return { t: t0, m, h, d };
}
/** A later forecast for the same day no longer knows the morning; the earlier one does. */
export const keep = (now, before) => { const old = new Map((before?.d || []).map(x => [x[0], x])), first = now.d[0], was = first && old.get(first[0]); if (was) { now.m = before.d[0][0] === first[0] ? before.m : 0; now.d[0] = [first[0], Math.min(first[1], was[1]), Math.max(first[2], was[2]), first[3], Math.max(first[4], was[4]), Math.max(first[5], was[5])]; } return now; };

/* ---- drawing ---- */
export const deg = (c, us) => `${Math.round(us ? c * 1.8 + 32 : c)}°`.replace('-0°', '0°');
export const rain = (mm, us) => mm < .5 ? 'dry' : us ? `${(mm / 25.4).toFixed(mm < 25 ? 2 : 1)} in` : `${mm < 1 ? mm.toFixed(1) : Math.round(mm)} mm`; // less than half a millimeter hardly wets the street
export const wind = (ms, us) => us ? `${Math.round(ms * 2.237)} mph` : `${Math.round(ms * 3.6)} km/h`;
const clock = (t, tz) => new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(t).replace('\u202f', ' ');
/** The present hour of a forecast, or null when the forecast does not reach it. */
export const hour = (f, now) => f.h[Math.floor((now - f.t) / 36e5)] || null;
/** Today and the days after it, on the clock of the city. */
export const days = (f, tz, now) => { const p = A.partsIn(now, tz), T = A.ymd(p.y, p.m, p.d); return f.d.filter(x => x[0] >= T).slice(0, 7); };
export function view(c, f, { us = false, now, img }) {
  const D = days(f, c.tz, now), [T, lo, hi, k, mm, w] = D[0], n = hour(f, now), q = A.un(T), s = A.sunTimes(q.y, q.m, q.d, c.lat, c.lon, c.tz), night = !s.polar && (now < s.rise || now > s.set), rest = f.m > 9 && T === f.d[0][0], kd = n ? n[1] : k, u = us ? 'F' : 'C', pic = (k, dark, px) => `<img class="i3" src="${img(icon(k, dark))}" width="${px}" height="${px}" alt="" decoding="async">`;
  const fact = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`, name = (d, i) => i ? A.WEEKDAYS[A.un(d).w].slice(0, 3) : 'Today', word = say(kd);
  return `<div class="wxn">${pic(kd, night && !!n, 132)}<div><p class="wxc">${esc(c.name)}</p><p class="wxt"><b>${n ? deg(n[0], us) : deg(hi, us)}<small>${u}</small></b><span>${word[0].toUpperCase() + word.slice(1)}</span></p></div><dl>${fact(rest ? 'Rest of today' : 'Today', `${deg(hi, us)} / ${deg(lo, us)}`)}${fact(rest ? 'Rain' : 'Rain today', rain(mm, us))}${fact('Wind', wind(n ? n[2] : w, us))}${n && n[3] ? fact('Humidity', n[3] + '%') : ''}${s.polar ? '' : fact('Daylight', `${clock(s.rise, c.tz)} to ${clock(s.set, c.tz)}`)}</dl></div><ol class="wxd" aria-label="Forecast for ${esc(c.name)}">${D.map((x, i) => `<li><b>${name(x[0], i)}</b>${pic(x[3], false, 64)}<span class="vh">${say(x[3])}, high</span><strong>${deg(x[2], us)}</strong><span class="vh">low</span><span>${deg(x[1], us)}</span><i>${rain(x[4], us)}</i></li>`).join('')}</ol>`;
}
/** One button for each city, with the temperature of this hour (or the high of the day). */
export const picks = (list, all, on, { us = false, now }) => list.map(c => { const f = all[c.id], n = f && hour(f, now), d = f && days(f, c.tz, now)[0]; return `<button type="button" data-c="${c.id}" aria-pressed="${c.id === on}">${esc(c.name)}${n || d ? `<span>${deg(n ? n[0] : d[2], us)}</span>` : ''}</button>`; }).join('');

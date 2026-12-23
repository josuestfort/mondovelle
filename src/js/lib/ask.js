// The "type anything" bar: units, currency, percentages, sums, dates, time zones, sun and moon.
import { CATS, UNIT, LOOK, PAIR, convert, fmt } from './units.js';
import * as A from './almanac.js';
import { CITIES, findCity } from './cities.js';

export const MONEY = { USD: 'US dollar', EUR: 'Euro', GBP: 'British pound', JPY: 'Japanese yen', CAD: 'Canadian dollar', AUD: 'Australian dollar', CHF: 'Swiss franc', CNY: 'Chinese yuan', INR: 'Indian rupee', MXN: 'Mexican peso', BRL: 'Brazilian real', KRW: 'South Korean won', SEK: 'Swedish krona', NOK: 'Norwegian krone', DKK: 'Danish krone', PLN: 'Polish zloty', CZK: 'Czech koruna', HUF: 'Hungarian forint', RON: 'Romanian leu', ISK: 'Icelandic krona', TRY: 'Turkish lira', ILS: 'Israeli new shekel', ZAR: 'South African rand', NZD: 'New Zealand dollar', SGD: 'Singapore dollar', HKD: 'Hong Kong dollar', IDR: 'Indonesian rupiah', MYR: 'Malaysian ringgit', PHP: 'Philippine peso', THB: 'Thai baht', HTG: 'Haitian gourde' };
const CUR = { '$': 'USD', dollar: 'USD', dollars: 'USD', 'us dollars': 'USD', 'us dollar': 'USD', '€': 'EUR', euro: 'EUR', euros: 'EUR', '£': 'GBP', pound: 'GBP', pounds: 'GBP', sterling: 'GBP', '¥': 'JPY', yen: 'JPY', 'canadian dollars': 'CAD', 'canadian dollar': 'CAD', 'australian dollars': 'AUD', francs: 'CHF', 'swiss francs': 'CHF', yuan: 'CNY', rmb: 'CNY', rupees: 'INR', rupee: 'INR', '₹': 'INR', pesos: 'MXN', 'mexican pesos': 'MXN', reais: 'BRL', real: 'BRL', won: 'KRW', '₩': 'KRW', rand: 'ZAR', lira: 'TRY', shekels: 'ILS', baht: 'THB', zloty: 'PLN', gourde: 'HTG', gourdes: 'HTG', 'haitian gourde': 'HTG', 'haitian gourdes': 'HTG', goud: 'HTG' };
const num = s => parseFloat(String(s).replace(/,/g, ''));
const N = '([\\d][\\d,]*\\.?\\d*|\\.\\d+)', money = (n, c) => { try { return n.toLocaleString('en-US', { style: 'currency', currency: c, maximumFractionDigits: ['JPY', 'KRW', 'IDR', 'HUF', 'ISK'].includes(c) ? 0 : 2 }); } catch { return fmt(n) + ' ' + c; } };
const curOf = s => { s = (s || '').trim().toLowerCase(); return CUR[s] || (MONEY[s.toUpperCase()] ? s.toUpperCase() : null); };
export const long = t => { const p = A.un(t); return `${A.WEEKDAYS[p.w]}, ${A.MONTHS[p.m - 1]} ${p.d}, ${p.y}`; };
const plural = (n, w) => `${n.toLocaleString('en-US')} ${w}${Math.abs(n) === 1 ? '' : 's'}`;
const clock = (ms, tz) => new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(ms);
const dayIn = (ms, tz) => new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long' }).format(ms);

/* ---- dates ---- */
export function readDate(s, today) {
  s = s.trim().toLowerCase().replace(/\bthe\b|\bof\b|,/g, ' ').replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/\s+/g, ' ').trim();
  const P = A.un(today);
  if (/^(today|now)$/.test(s)) return today; if (s === 'tomorrow') return A.addDays(today, 1); if (s === 'yesterday') return A.addDays(today, -1);
  for (const [id, e] of Object.entries(A.EVENTS)) for (const a of e.a) if (s === a || s.replace(/ \d{4}$/, '') === a) { const y = s.match(/ (\d{4})$/); return y ? e.f(+y[1]) : A.nextEvent(id, today); }
  let m = s.match(/^(next |this )?(sun|mon|tue|wed|thu|fri|sat)[a-z]*$/);
  if (m) { const w = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(m[2]); return A.addDays(today, A.mod(w - P.w - 1, 7) + 1); }
  const ok = (y, mo, d) => { const t = A.ymd(y, mo, d), u = A.un(t); return u.m === mo && u.d === d ? t : null; };
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return ok(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return ok(+m[3], +m[1], +m[2]);
  const mon = n => A.MONTHS.findIndex(x => n.length > 2 && x.toLowerCase().startsWith(n)) + 1;
  let d, mo, y;
  if ((m = s.match(/^(\d{1,2}) ([a-z]+)( \d{4})?$/))) [d, mo, y] = [+m[1], mon(m[2]), m[3]]; else if ((m = s.match(/^([a-z]+) (\d{1,2})( \d{4})?$/))) [d, mo, y] = [+m[2], mon(m[1]), m[3]];
  if (!mo) return null; if (y) return ok(+y, mo, d);
  const t = ok(P.y, mo, d); return t === null ? null : t >= today ? t : ok(P.y + 1, mo, d);
}
function dates(q, today) {
  let m;
  if ((m = q.match(/^(?:how many )?(days|weeks|sleeps)? ?(?:until|till|to|before) (.+)$/)) || (m = q.match(/^()(?:countdown to|when is) (.+)$/))) {
    const t = readDate(m[2], today); if (t === null) return; const n = A.daysBetween(today, t);
    if (n < 0) return; const w = Math.floor(n / 7);
    return { v: n === 0 ? 'Today' : plural(n, m[1] === 'sleeps' ? 'sleep' : 'day'), s: `${long(t)}${n > 13 ? `. That is ${plural(w, 'week')}${n % 7 ? ` and ${plural(n % 7, 'day')}` : ''}.` : ''}`, l: '/dates/' };
  }
  if ((m = q.match(/^(?:how many )?(?:days )?since (.+)$/))) { let t = readDate(m[1], today); if (t === null) return; if (t > today) t = A.addMonths(t, -12); return { v: plural(A.daysBetween(t, today), 'day'), s: `Since ${long(t)}`, l: '/dates/' }; }
  if ((m = q.match(/^(?:how many )?(?:days )?(?:between|from) (.+?) (?:and|to|until) (.+)$/))) { const a = readDate(m[1], today), b = readDate(m[2], today); if (a === null || b === null) return; return { v: plural(Math.abs(A.daysBetween(a, b)), 'day'), s: `${long(a)} to ${long(b)}`, l: '/dates/' }; }
  if ((m = q.match(/^(\d+) (day|week|month|year)s? (from|after|before|ago)(?: (.+))?$/))) {
    const base = !m[4] || /^(now|today)$/.test(m[4]) ? today : readDate(m[4], today); if (base === null) return;
    const s = /ago|before/.test(m[3]) ? -1 : 1, n = +m[1] * s, t = m[2] === 'day' ? A.addDays(base, n) : m[2] === 'week' ? A.addDays(base, n * 7) : A.addMonths(base, m[2] === 'year' ? n * 12 : n);
    return { v: long(t), s: `${plural(+m[1], m[2])} ${s < 0 ? 'before' : 'after'} ${long(base)}`, l: '/dates/' };
  }
  if ((m = q.match(/^(?:what )?(?:day|weekday)(?: of the week)? (?:is|was|will be) (.+)$/))) { const t = readDate(m[1], today); if (t !== null) return { v: A.WEEKDAYS[A.un(t).w], s: long(t), l: '/dates/' }; }
  if (/week number|what week|which week/.test(q)) return { v: `Week ${A.isoWeek(today).w}`, s: `${long(today)}, ISO week numbering`, l: '/dates/' };
  if (/day (number|of the year)/.test(q)) return { v: `Day ${A.dayOfYear(today)}`, s: long(today), l: '/dates/' };
  if (/^(today|date|today'?s date|what'?s the date|what day is it)$/.test(q)) return { v: long(today), s: `Day ${A.dayOfYear(today)} of the year, week ${A.isoWeek(today).w}`, l: '/dates/' };
}
/* ---- time zones ---- */
const ZONE = { utc: 'UTC', gmt: 'UTC', est: 'America/New_York', edt: 'America/New_York', et: 'America/New_York', cst: 'America/Chicago', ct: 'America/Chicago', mst: 'America/Denver', mt: 'America/Denver', pst: 'America/Los_Angeles', pt: 'America/Los_Angeles', bst: 'Europe/London', cet: 'Europe/Paris', ist: 'Asia/Kolkata', jst: 'Asia/Tokyo' };
const place = s => { s = s.trim().toLowerCase(); if (ZONE[s]) return { name: s.toUpperCase(), tz: ZONE[s] }; return findCity(s); };
function times(q, now, home) {
  let m;
  if ((m = q.match(/^(?:what )?(?:time|clock)(?: is it)?(?: now)? (?:in|at) (.+)$/)) || (m = q.match(/^(.+?) time(?: now)?$/))) { const c = place(m[1]); if (c) return { v: clock(now, c.tz), s: `${dayIn(now, c.tz)} in ${c.name}`, l: '/time/' }; }
  if ((m = q.match(/^(\d{1,2})(?::(\d{2}))? ?(am|pm|a\.m\.|p\.m\.)?(?: (?:in|at))? ?(.*?) (?:to|in|into) (.+)$/))) {
    const a = m[4] ? place(m[4]) : home, b = place(m[5]); if (!a || !b || (!m[2] && !m[3])) return;
    let h = +m[1]; const ap = (m[3] || '')[0]; if (h > 23 || +(m[2] || 0) > 59) return; if (ap === 'p' && h < 12) h += 12; if (ap === 'a' && h === 12) h = 0;
    const p = A.partsIn(now, a.tz), t = A.wallToUtc(p.y, p.m, p.d, h, +(m[2] || 0), a.tz), da = A.partsIn(t, a.tz).d, db = A.partsIn(t, b.tz).d;
    return { v: clock(t, b.tz), s: `in ${b.name}${da !== db ? `, ${dayIn(t, b.tz)}` : ''}, when it is ${clock(t, a.tz)} in ${a.name}`, l: '/time/' };
  }
}
/* ---- sums ---- */
export function sum(s) { // shunting-yard; returns null for anything that is not plain arithmetic
  s = s.replace(/[×x](?=\s*[\d(.])/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/(\d),(?=\d{3})/g, '$1').replace(/\*\*/g, '^');
  const T = s.match(/sqrt|\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[-+*/^()%]/gi); if (!T || T.join('') !== s.replace(/\s/g, '') || !/[-+*/^%(]|sqrt/i.test(s)) return null;
  const P = { '+': 1, '-': 1, '*': 2, '/': 2, neg: 3, '^': 4, sqrt: 5 }, out = [], op = []; let prev = null;
  const run = o => { if (o === 'neg' || o === 'sqrt') { const a = out.pop(); out.push(o === 'neg' ? -a : Math.sqrt(a)); return; } const b = out.pop(), a = out.pop(); out.push(o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : o === '/' ? a / b : a ** b); };
  for (let t of T) {
    t = t.toLowerCase();
    if (/^[\d.]/.test(t)) out.push(+t); else if (t === '%') { if (!out.length) return null; out.push(out.pop() / 100); } else if (t === '(' || t === 'sqrt') op.push(t);
    else if (t === ')') { while (op.length && op.at(-1) !== '(') run(op.pop()); if (!op.length) return null; op.pop(); if (op.at(-1) === 'sqrt') run(op.pop()); }
    else { if (t === '-' && (prev === null || /^[-+*/^(]$/.test(prev))) t = 'neg'; while (op.length && op.at(-1) !== '(' && t !== 'neg' && (P[op.at(-1)] > P[t] || (P[op.at(-1)] === P[t] && t !== '^'))) run(op.pop()); op.push(t); }
    prev = t;
  }
  while (op.length) { const o = op.pop(); if (o === '(') return null; run(o); }
  return out.length === 1 && isFinite(out[0]) ? out[0] : null;
}
/* ---- units ---- */
function quantity(s) { // "5 ft 11 in", 5'11", "2 lb 3 oz", "72f"
  s = s.replace(/(\d)\s*(?:'|′|’)\s*(\d+\.?\d*)\s*(?:"|″|”|'')?$/, '$1 ft $2 in').trim();
  const parts = [...s.matchAll(new RegExp(`(-?${N.slice(1, -1).replace('|', '|-?')})\\s*([^\\d]+?)(?=\\s*(?:and\\s*)?-?[\\d.]|$)`, 'g'))]; if (!parts.length) return null;
  let cat, base, tot = 0, len = 0;
  for (const p of parts) { const u = LOOK.get(p[2].trim().replace(/\.$/, '').replace(/ and$/, '')); if (!u || (cat && u.cat !== cat)) return null; cat = u.cat; base ||= u; tot += parts.length > 1 ? convert(num(p[1]), u.id, base.id) : num(p[1]); len += p[0].length; }
  return { x: tot, u: base, as: parts.length > 1 ? s : null };
}
const name = (x, u) => Math.abs(x) === 1 ? u.one : u.many;
function units(q) {
  const m = q.match(/^(.+)\s+(?:to|in|into|as|=)\s+(.+?)$/); let a, b;
  if (m && (b = LOOK.get(m[2].trim()))) { a = quantity(m[1]); if (!a && LOOK.get(m[1])) a = { x: 1, u: LOOK.get(m[1]) }; }
  if (m && b && a && a.u.cat !== b.cat) { const alt = [...CATS[a.u.cat].u].find(u => u.alias.includes(m[2].trim()) || u.one === m[2].trim()); b = alt || null; }
  if (!m) { a = quantity(q); b = a && UNIT[PAIR[a.u.id]]; }
  if (!a || !b || a.u.cat !== b.cat) return;
  const r = convert(a.x, a.u.id, b.id); let extra = '';
  if (b.id === 'ft' && r > 0 && r < 100) { const t = Math.round(r * 12 * 10) / 10; extra = `. That is ${Math.floor(t / 12)} ft ${fmt(t % 12, 3)} in`; }
  return { v: `${fmt(r)} ${b.sym}`, s: `${a.as || `${fmt(a.x)} ${name(a.x, a.u)}`} = ${fmt(r)} ${name(r, b)}${extra}`, l: `/convert/?c=${a.u.cat}&v=${+a.x.toPrecision(12)}&a=${a.u.id}&b=${b.id}` };
}
function cash(q, rates) {
  if (!rates) return; let m = q.match(new RegExp(`^([$€£¥₹₩])?\\s*${N}\\s*([a-z ]+?|[$€£¥₹₩])?\\s+(?:to|in|into|=)\\s+([a-z ]+|[$€£¥₹₩])$`)), a, b, x = 1;
  if (m) { a = curOf(m[1] || m[3]); b = curOf(m[4]); x = num(m[2]); } else if ((m = q.match(/^([a-z]{3}|[a-z ]+?)\s+(?:to|in|into)\s+([a-z ]+)$/))) { a = curOf(m[1]); b = curOf(m[2]); }
  else if ((m = q.match(new RegExp(`^([€£¥₹₩])\\s*${N}$`)))) { a = curOf(m[1]); b = 'USD'; x = num(m[2]); }
  const R = { USD: 1, ...rates.rates }; if (!a || !b || !R[a] || !R[b]) return;
  const r = x / R[a] * R[b]; return { v: money(r, b), s: `${money(x, a)} at the reference rate of ${long(Date.parse(rates.date)).replace(/^\w+, /, '')}: 1 ${a} = ${fmt(R[b] / R[a], 5)} ${b}`, l: `/currency/?v=${x}&a=${a}&b=${b}` };
}
function percent(q) {
  let m; const r2 = n => fmt(Math.round(n * 100) / 100, 12);
  if ((m = q.match(new RegExp(`^${N}\\s*(?:%|percent) of ${N}$`)))) return { v: fmt(num(m[1]) / 100 * num(m[2]), 10), s: `${m[1]}% of ${m[2]}`, l: '/percent/' };
  if ((m = q.match(new RegExp(`^${N}\\s*%\\s*(tip|off|vat|tax|discount)\\s*(?:on|of|from)?\\s*[$€£]?${N}$`)))) { const p = num(m[1]), x = num(m[3]), k = x * p / 100; return /off|discount/.test(m[2]) ? { v: r2(x - k), s: `${p}% off ${r2(x)} saves ${r2(k)}`, l: '/percent/' } : { v: r2(x + k), s: `${r2(x)} plus ${p}% ${m[2]} of ${r2(k)}`, l: '/percent/' }; }
  if ((m = q.match(new RegExp(`^${N}\\s*([-+])\\s*${N}\\s*%$`)))) { const x = num(m[1]), k = x * num(m[3]) / 100; return { v: fmt(m[2] === '+' ? x + k : x - k, 10), s: `${m[1]} ${m[2] === '+' ? 'plus' : 'minus'} ${m[3]}%`, l: '/percent/' }; }
  if ((m = q.match(new RegExp(`^${N} (?:is what (?:%|percent|percentage) of|as (?:a )?(?:%|percent|percentage) of) ${N}$`)))) return { v: fmt(num(m[1]) / num(m[2]) * 100, 6) + '%', s: `${m[1]} out of ${m[2]}`, l: '/percent/' };
}
function sky(q, now, home) {
  let m; const day = t => dayIn(t, home.tz) + ', ' + clock(t, home.tz);
  if ((m = q.match(/(?:next |when is (?:the )?(?:next )?)?(full|new) moon$/))) { const t = A.phasesFrom(now, 6).find(p => p.q === (m[1] === 'full' ? 2 : 0)).t; return { v: dayIn(t, home.tz), s: `Next ${m[1]} moon, ${clock(t, home.tz)} ${home.name} time, ${plural(Math.ceil((t - now) / 864e5), 'day')} from now`, l: '/moon/' }; }
  if (/^(moon|moon ?phase)( today| tonight)?$/.test(q)) { const o = A.moonAt(now); return { v: A.moonName(o.phase), s: `${Math.round(o.lit * 100)}% lit now`, l: '/moon/' }; }
  if ((m = q.match(/^(sunrise|sunset|sun)(?: time)?(?: today)?(?: (?:in|at) (.+))?$/))) { const c = m[2] ? findCity(m[2]) : home; if (!c) return; const p = A.partsIn(now, c.tz), s = A.sunTimes(p.y, p.m, p.d, c.lat, c.lon, c.tz); if (s.polar) return { v: s.polar === 'day' ? 'Sun all day' : 'No sunrise', s: `${c.name} today`, l: '/sun/' }; return { v: m[1] === 'sunset' ? clock(s.set, c.tz) : clock(s.rise, c.tz), s: `${c.name} today: sunrise ${clock(s.rise, c.tz)}, sunset ${clock(s.set, c.tz)}`, l: '/sun/' }; }
}
/** ctx: { now, home: city, rates } → { v: answer, s: working, l: page } or null */
export function ask(raw, ctx) {
  const now = ctx.now ?? Date.now(), home = ctx.home || CITIES[0], p = A.partsIn(now, home.tz), today = A.ymd(p.y, p.m, p.d);
  const q = raw.trim().toLowerCase().replace(/[?!]+$/, '').replace(/^(convert|calculate|what is|what's|whats|how much is|how many is)\s+/, '').replace(/^how (?:many|much) (.+?) (?:is|are|in) (.+)$/, (m, a, b) => LOOK.get(a) || curOf(a) ? `${b} to ${a}` : m).replace(/\s+/g, ' ').trim();
  if (!q) return null;
  for (const f of [() => percent(q), () => dates(q, today), () => times(q, now, home), () => units(q), () => cash(q, ctx.rates), () => sky(q, now, home), () => { const n = sum(q); return n === null ? null : { v: fmt(n, 12), s: raw.trim(), l: null }; }]) {
    try { const r = f(); if (r) return r; } catch { /* try the next reading */ }
  }
  return null;
}

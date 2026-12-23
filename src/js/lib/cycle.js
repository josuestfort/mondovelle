// The arithmetic of the period and ovulation calculator, and the drawing of its ring and calendar. Used by the page and by the build.
// A cycle runs from the first day of a period to the day before the next one. The next period sets the count, because the time between ovulation
// and the next period changes less than the time before it: about 14 days, and in most women between 10 and 16 (NHS).
import { addDays, daysBetween, un, ymd, MONTHS, WEEKDAYS } from './almanac.js';
export const LIMITS = { period: [1, 14], cycle: [15, 60] };
const EGG = 14, SOON = 16, LATE = 10, SPERM = 5; // days before the next period: ovulation, the earliest and the latest usual one; sperm live up to five days
/** The cycles that follow from one period. Each value is a pair, first and last possible day; the two are the same when every cycle has the same length. */
export function cycles({ last, period, min, max }, n = 1) {
  return Array.from({ length: n }, (_, k) => {
    const a = addDays(last, k * min), b = addDays(last, k * max), c = addDays(a, min), d = addDays(b, max), from = x => Math.max(a, addDays(c, -x));
    return { start: [a, b], end: [addDays(a, period - 1), addDays(b, period - 1)], next: [c, d], egg: [from(EGG), addDays(d, -EGG)], best: [from(EGG + SPERM), addDays(d, -EGG)], wide: [from(SOON + SPERM), addDays(d, -LATE)] };
  });
}
/** What a day is in these cycles: p period, m a period may come, e ovulation, b most fertile, w pregnancy also possible. A day can be two things: in short cycles the fertile days begin during the period. */
export function mark(t, list) {
  const s = new Set(), on = ([a, b]) => t >= a && t <= b;
  for (const [k, c] of list.entries()) { const sure = c.start[0] === c.start[1]; if (on([c.start[0], c.end[1]])) s.add(sure ? 'p' : 'm'); if (on(c.best)) s.add('b'); else if (on(c.wide)) s.add('w'); if (c.egg[0] === c.egg[1] && t === c.egg[0]) s.add('e'); if (k === list.length - 1 && on([c.next[0], c.next[1]])) s.add(c.next[0] === c.next[1] ? 'p' : 'm'); }
  if (s.has('b')) s.delete('w'); if (s.has('p')) s.delete('m'); return [...s];
}
export const SAY = { p: 'period', m: 'your period may come', e: 'estimated ovulation', b: 'most fertile', w: 'pregnancy also possible' };
export const say = m => m.includes('e') ? [m.includes('p') && SAY.p, 'most fertile, estimated ovulation'].filter(Boolean).join(', ') : m.length ? m.map(x => SAY[x]).join(', ') : 'pregnancy less likely, but never impossible';
/** The state of things today: which cycle it is, the day in it, and whether a period is late. */
export function status(v, today) {
  const day = daysBetween(v.last, today); if (day < 0) return { future: true };
  if (v.min === v.max) { const k = Math.floor(day / v.min); return { day: day + 1, k, in: day - k * v.min + 1, late: k ? day - v.min : 0, next: addDays(v.last, (k + 1) * v.min), due: addDays(v.last, v.min) }; }
  return { day: day + 1, k: 0, in: day + 1, late: day > v.max ? day - v.max : 0, due: addDays(v.last, v.max) };
}
/** What the numbers themselves call for. */
export function notes({ period, min, max }) {
  const L = []; if (period > 8) L.push('Bleeding for more than eight days is a reason to see a doctor or a midwife.');
  if (min < 21 || max > 38) L.push(`Cycles ${min < 21 ? 'shorter than 21' : 'longer than 38'} days are worth a talk with a doctor or a midwife. In the first years after the first period, longer cycles are common.`);
  if (max - min > 7) L.push(`Your cycles differ by up to ${max - min} days, so these days are only a rough guide.`); return L;
}
const M3 = t => MONTHS[un(t).m - 1].slice(0, 3);
export const short = t => `${M3(t)} ${un(t).d}`;
export const long = t => `${WEEKDAYS[un(t).w]}, ${MONTHS[un(t).m - 1]} ${un(t).d}`;
export const span = ([a, b]) => a === b ? short(a) : un(a).m === un(b).m && un(a).y === un(b).y ? `${short(a)} to ${un(b).d}` : `${short(a)} to ${short(b)}`;
const days = n => `${n} day${n === 1 ? '' : 's'}`;
/** The ring: one glossy bead for each day. "at" is the bead of today, "pick" the one that the reader touched. */
export function ring(v, { at = 0, pick = 0, dates = false } = {}) {
  const n = v.max, c = cycles({ ...v, last: v.last || 0 }, 1), R = 128, r = Math.min(14, Math.PI * R / n * .88), on = pick || at, t0 = v.last || 0, m = i => mark(addDays(t0, i), c).filter(x => !(x === 'p' && i >= v.min) && !(x === 'm' && i < v.min));
  const cls = i => { const k = m(i); return k.includes('p') ? 'p' : k.includes('e') ? 'e' : k.includes('b') ? 'b' : i >= v.min ? 'm' : k.includes('w') ? 'w' : 'n'; };
  const beads = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2, x = R * Math.cos(a), y = R * Math.sin(a), k = m(i); return `<g data-i="${i + 1}" class="bd ${cls(i)}${i + 1 === at ? ' at' : ''}${i + 1 === pick ? ' on' : ''}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${(r + 3.2).toFixed(1)}" class="hit"/><circle r="${r.toFixed(1)}" class="b1"/>${k.includes('p') && (k.includes('b') || k.includes('w')) ? `<circle r="${(r * .36).toFixed(1)}" class="b3"/>` : ''}<ellipse rx="${(r * .52).toFixed(1)}" ry="${(r * .3).toFixed(1)}" cy="${(-r * .46).toFixed(1)}" class="b2"/></g>`; }).join('');
  const w = on ? [`Day ${on}`, dates ? long(addDays(t0, on - 1)).split(', ')[1] : `of ${n}`, on > v.min && v.min !== v.max ? SAY.m : say(m(on - 1))] : [`${n} days`, v.min === v.max ? 'from period to period' : 'in your longest cycle', ''];
  return `<svg viewBox="-150 -150 300 300" class="cyr" role="img" aria-label="A cycle of ${n} days: bleeding on days 1 to ${v.period}, most fertile on days ${daysBetween(t0, c[0].best[0]) + 1} to ${daysBetween(t0, c[0].best[1]) + 1}">${beads}</svg><p class="cym"><b>${w[0]}</b><span>${w[1]}</span>${w[2] ? `<small>${w[2]}</small>` : ''}</p>`;
}
/** Months side by side, each day with its meaning in color, in shape and in words. */
export function months(v, from, n, today, list) {
  const p = un(from); return Array.from({ length: n }, (_, i) => {
    const y = p.y + Math.floor((p.m - 1 + i) / 12), m = (p.m - 1 + i) % 12 + 1, len = un(ymd(y, m + 1, 0)).d, w = un(ymd(y, m, 1)).w;
    return `<section class="cyo"><h3>${MONTHS[m - 1]} ${y}</h3><p class="cyw" aria-hidden="true">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<span>${x}</span>`).join('')}</p><ol class="cyd">${Array.from({ length: len }, (_, d) => { const t = ymd(y, m, d + 1), k = t < v.last ? [] : mark(t, list); return `<li class="${k.join(' ')}${t === today ? ' cyt' : ''}"${d ? '' : ` style="grid-column-start:${w + 1}"`}><span>${d + 1}</span>${k.length || t === today ? `<span class="vh">${[t === today && 'today', k.length && say(k)].filter(Boolean).join(', ')}</span>` : ''}</li>`; }).join('')}</ol></section>`;
  }).join('');
}
/** The sentence at the top of the result. */
export function headline(v, today) {
  const s = status(v, today), one = v.min === v.max; if (s.future) return ['That day is still to come.', 'Choose the first day of your last period.'];
  if (!one) { const c = cycles(v, 1)[0], a = daysBetween(today, c.next[0]), b = daysBetween(today, c.next[1]); return s.late ? [`Your period was due by ${long(s.due)}.`, `That is ${days(s.late)} ago.`] : [`Your next period is due between ${short(c.next[0])} and ${short(c.next[1])}.`, a > 0 ? `That is in ${a} to ${days(b)}.` : 'It can come any day now.']; }
  if (s.k > 1) return [`Your next period is due around ${long(s.next)}.`, `This is counted from a period that began ${days(s.day - 1)} ago. Enter your latest one for a better result.`];
  if (s.k) return s.late ? [`Your period was due around ${long(s.due)}.`, `That was ${days(s.late)} ago.`] : ['Your period is due around today.', ''];
  const n = daysBetween(today, s.next); return [`Your next period is due around ${long(s.next)}.`, n === 1 ? 'That is tomorrow.' : `That is in ${days(n)}.`];
}

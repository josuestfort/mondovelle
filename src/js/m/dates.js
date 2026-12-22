import { $, today } from '../core.js'; import * as A from '../lib/almanac.js'; import { long } from '../lib/ask.js';
const iso = t => new Date(t).toISOString().slice(0, 10), rd = v => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v); return m ? A.ymd(+m[1], +m[2], +m[3]) : null; }, s = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
export default function (box) {
  const f = n => $(`[data-f=${n}]`, box), T = today(); f('a').value ||= iso(T); f('b').value ||= iso(A.addDays(T, 100)); f('c').value ||= iso(T);
  const run = () => {
    let a = rd(f('a').value), b = rd(f('b').value); if (a !== null && b !== null) { const inc = f('inc').checked ? 1 : 0; if (a > b) [a, b] = [b, a]; const n = A.daysBetween(a, b) + inc; let k = 0, w = 0; while (A.addMonths(a, k + 1) <= b + inc * 864e5) k++; const r = A.daysBetween(A.addMonths(a, k), b) + inc; if (n < 40000) for (let i = 0; i < n; i++) { const d = A.un(A.addDays(a, i)).w; if (d && d < 6) w++; }
      f('n').textContent = s(n, 'day'); f('nx').textContent = [k >= 12 ? s(Math.floor(k / 12), 'year') : '', k % 12 ? s(k % 12, 'month') : '', r ? s(r, 'day') : ''].filter(Boolean).join(', ') + `. ${s(Math.floor(n / 7), 'week')}${n % 7 ? ` and ${s(n % 7, 'day')}` : ''}. ${s(w, 'weekday')}, Monday to Friday.`; }
    const c = rd(f('c').value), q = Math.min(1e5, Math.abs(parseInt(f('q').value, 10) || 0)) * (f('dir').value === 'sub' ? -1 : 1), u = f('u').value; if (c !== null) { const t = u === 'day' ? A.addDays(c, q) : u === 'week' ? A.addDays(c, q * 7) : A.addMonths(c, u === 'year' ? q * 12 : q); f('r').textContent = long(t); f('rx').textContent = `Day ${A.dayOfYear(t)} of ${A.un(t).y}, week ${A.isoWeek(t).w}.`; }
  };
  box.addEventListener('input', run); run();
}

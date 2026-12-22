import { $, el, home } from '../core.js'; import * as A from '../lib/almanac.js';
export default function (box) {
  const f = n => $(`[data-f=${n}]`, box), c = home(), south = c.lat < 0, now = Date.now(), p = A.partsIn(now, c.tz), m = A.moonAt(now); let y = p.y, mo = p.m;
  const svg = (ph, r) => `<svg class="moon" viewBox="${-r - 1} ${-r - 1} ${2 * r + 2} ${2 * r + 2}" aria-hidden="true"><circle r="${r}" class="md"/><path d="${A.moonPath(ph, r, south)}" class="ml"/></svg>`;
  $('path', f('big')).setAttribute('d', A.moonPath(m.phase, 100, south)); f('name').textContent = A.moonName(m.phase); f('lit').textContent = `${Math.round(m.lit * 100)}% lit`;
  const day = t => new Intl.DateTimeFormat('en-US', { timeZone: c.tz, weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(t);
  f('next').replaceChildren(...A.phasesFrom(now, 8).map(x => el('li', {}, el('b', {}, A.PHASES[x.q]), el('span', {}, day(x.t)))));
  const cal = () => { f('mon').textContent = `${A.MONTHS[mo - 1]} ${y}`; const n = new Date(Date.UTC(y, mo, 0)).getUTCDate(), w = A.un(A.ymd(y, mo, 1)).w, ps = A.phasesFrom(A.wallToUtc(y, mo, 1, 0, 0, c.tz), 6).map(x => ({ ...A.partsIn(x.t, c.tz), q: x.q })); const cells = Array.from({ length: w }, () => el('span')); for (let d = 1; d <= n; d++) { const x = ps.find(x => x.m === mo && x.d === d && x.y === y), e = el('span', { class: y === p.y && mo === p.m && d === p.d ? 'on' : '' }); e.innerHTML = svg(A.moonAt(A.wallToUtc(y, mo, d, 20, 0, c.tz)).phase, 20); e.append(String(d)); if (x) e.append(el('small', {}, ['New', '1st qtr', 'Full', 'Last qtr'][x.q])); cells.push(e); } f('cal').replaceChildren(...cells); };
  f('prev').onclick = () => { if (--mo < 1) { mo = 12; y--; } cal(); }; f('fwd').onclick = () => { if (++mo > 12) { mo = 1; y++; } cal(); }; cal();
}

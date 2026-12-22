import { $, $$, el, store, home, clock } from '../core.js'; import * as A from '../lib/almanac.js'; import { CITIES, cityById, findCity } from '../lib/cities.js';
export default function (box) {
  const f = n => $(`[data-f=${n}]`, box); let ids = store.get('clocks') || [...new Set([home().id, 'london', 'paris', 'tokyo'])].slice(0, 4), shift = null;
  f('list').replaceChildren(...CITIES.map(c => el('option', { value: c.name })));
  const step = 9e5, base = () => shift === null ? Date.now() : Math.floor(Date.now() / step) * step + shift * step;
  const draw = () => {
    const t = base(), h = cityById(ids[0]) || home(), p0 = A.partsIn(t, h.tz), day = A.wallToUtc(p0.y, p0.m, p0.d, 0, 0, h.tz), at = (t - day) / 864e5 * 100;
    f('rows').replaceChildren(...ids.map((id, i) => { const c = cityById(id), p = A.partsIn(t, c.tz), off = (A.zoneOffset(t, c.tz) - A.zoneOffset(t, h.tz)) / 60, cells = Array.from({ length: 24 }, (_, k) => { const q = A.partsIn(day + k * 36e5 + 18e5, c.tz).h; return el('i', { class: q >= 9 && q < 17 ? 'work' : q >= 7 && q < 22 ? 'up' : 'zz', title: `${q}:00 in ${c.name}` }); });
      return el('li', {}, el('div', { class: 'ck' }, el('b', {}, clock(t, c.tz)), el('span', {}, c.name, el('small', {}, `${A.WEEKDAYS[p.w].slice(0, 3)}, ${i ? off === 0 ? 'same time' : `${Math.abs(off)} h ${off > 0 ? 'ahead' : 'behind'}` : 'home row'}`)), el('button', { type: 'button', 'aria-label': `Remove ${c.name}`, onclick: () => { if (ids.length > 1) { ids.splice(i, 1); store.set('clocks', ids); draw(); } } }, 'Remove')), el('div', { class: 'strip', style: `--at:${at}%` }, ...cells)); }));
    let best = [0, 0, 0]; for (let k = 0, s = -1; k <= 96; k++) { const good = k < 96 && ids.every(id => { const q = A.partsIn(day + k * step, cityById(id).tz).h; return q >= 9 && q < 17; }); if (good && s < 0) s = k; if (!good && s >= 0) { if (k - s > best[0]) best = [k - s, s, k]; s = -1; } }
    const near = () => { let b = [-1, 0]; for (let k = 0; k < 96; k += 2) { const n = Math.min(...ids.map(id => { const q = A.partsIn(day + k * step, cityById(id).tz), x = q.h + q.min / 60; return x >= 8 && x < 21 ? 12 - Math.abs(x - 13) : -9; })); if (n > b[0]) b = [n, k]; } return b; }; const n = near();
    f('tip').textContent = ids.length < 2 ? 'Add a city to compare.' : best[0] ? `Office hours overlap from ${clock(day + best[1] * step, h.tz)} to ${clock(day + best[2] * step, h.tz)} in ${h.name}.` : n[0] > 0 ? `Office hours never overlap. The kindest time is about ${clock(day + n[1] * step, h.tz)} in ${h.name}.` : 'No hour is civil for everyone. Someone will be up late.';
    f('now').hidden = shift === null; f('when').textContent = shift === null ? 'Now' : `${clock(t, h.tz)} in ${h.name}`;
  };
  f('slide').oninput = e => { shift = +e.target.value; draw(); }; f('now').onclick = () => { shift = null; f('slide').value = 0; draw(); };
  $('form', box).onsubmit = e => { e.preventDefault(); const c = findCity(f('add').value); if (!c) { f('tip').textContent = 'That city is not in the list yet. Try the nearest large city.'; return; } if (!ids.includes(c.id)) ids.push(c.id); store.set('clocks', ids = ids.slice(0, 8)); f('add').value = ''; draw(); };
  draw(); const i = setInterval(() => shift === null && draw(), 15e3); return () => clearInterval(i);
}

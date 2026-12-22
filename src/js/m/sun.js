import { $, el, home, setHome, clock } from '../core.js'; import * as A from '../lib/almanac.js'; import { CITIES, cityById } from '../lib/cities.js'; import { daylight } from '../lib/daylight.js';
export default function (box) {
  const f = n => $(`[data-f=${n}]`, box), c0 = home(), p = A.partsIn(Date.now(), c0.tz), hm = ms => `${Math.floor(ms / 36e5)} h ${Math.round(ms % 36e5 / 6e4)} min`;
  f('city').replaceChildren(...[...CITIES].sort((a, b) => a.name.localeCompare(b.name)).map(c => el('option', { value: c.id }, `${c.name}, ${c.cc}`))); f('city').value = c0.id; f('date').value = `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  const run = () => { const c = cityById(f('city').value), m = /^(\d+)-(\d+)-(\d+)$/.exec(f('date').value); if (!m) return; const T = A.ymd(+m[1], +m[2], +m[3]), s = A.sunTimes(+m[1], +m[2], +m[3], c.lat, c.lon, c.tz), q = A.un(A.addDays(T, -1)), y = A.sunTimes(q.y, q.m, q.d, c.lat, c.lon, c.tz), dif = Math.round((s.length - y.length) / 1e3);
    f('rise').textContent = s.polar ? (s.polar === 'day' ? 'Never sets' : 'Never rises') : clock(s.rise, c.tz); f('set').textContent = s.polar ? '–' : clock(s.set, c.tz); f('noon').textContent = clock(s.noon, c.tz); f('len').textContent = hm(s.length); f('dif').textContent = dif === 0 ? 'The same as the day before.' : `${Math.floor(Math.abs(dif) / 60) ? `${Math.floor(Math.abs(dif) / 60)} min ` : ''}${Math.abs(dif) % 60} s ${dif > 0 ? 'longer' : 'shorter'} than the day before.`;
    const o = daylight(c, T); $('.lit', box).setAttribute('d', o.d); $('.td', box).setAttribute('d', `M${o.x} 0V${o.h}`); };
  f('city').onchange = () => { setHome(f('city').value); run(); }; f('date').oninput = run; run();
}

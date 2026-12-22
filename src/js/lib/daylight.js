import * as A from './almanac.js';
/** Daylight through the year for a city: the shape between sunrise and sunset, with today marked. */
export function daylight(city, T, w = 1000, h = 300) {
  const y = A.un(T).y, up = [], dn = [], Y = min => +(h - min / 1440 * h).toFixed(1);
  for (let i = 0; i <= 364; i += 4) { const t = A.addDays(A.ymd(y, 1, 1), i), p = A.un(t), s = A.sunTimes(p.y, p.m, p.d, city.lat, city.lon, city.tz), x = +(i / 364 * w).toFixed(1); if (s.polar) { up.push([x, Y(s.polar === 'day' ? 0 : 720)]); dn.push([x, Y(s.polar === 'day' ? 1440 : 720)]); continue; } const off = A.zoneOffset(s.noon, city.tz), m = v => Math.min(1440, Math.max(0, (v - t) / 6e4 + off)); up.push([x, Y(m(s.rise))]); dn.push([x, Y(m(s.set))]); }
  return { d: 'M' + up.map(p => p.join(' ')).join('L') + 'L' + dn.reverse().map(p => p.join(' ')).join('L') + 'Z', x: +((A.dayOfYear(T) - 1) / 364 * w).toFixed(1), w, h };
}

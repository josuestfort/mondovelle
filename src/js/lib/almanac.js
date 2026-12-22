// Sun, moon and calendar arithmetic. No network, no dependencies.
// Sun: NOAA solar equations. Moon phase times: Meeus, Astronomical Algorithms, ch. 49 (main terms).
const R = Math.PI / 180, DAY = 864e5;
const sin = d => Math.sin(d * R), cos = d => Math.cos(d * R);
export const mod = (a, n) => ((a % n) + n) % n;

function sunAt(ms) {
  const T = (ms / DAY + 2440587.5 - 2451545) / 36525;
  const L = 280.46646 + T * (36000.76983 + T * .0003032), M = 357.52911 + T * (35999.05029 - .0001537 * T);
  const e = .016708634 - T * (.000042037 + .0000001267 * T);
  const C = sin(M) * (1.914602 - T * (.004817 + .000014 * T)) + sin(2 * M) * (.019993 - .000101 * T) + sin(3 * M) * .000289;
  const om = 125.04 - 1934.136 * T, lam = L + C - .00569 - .00478 * sin(om);
  const eps = 23 + (26 + (21.448 - T * (46.815 + T * (.00059 - T * .001813))) / 60) / 60 + .00256 * cos(om);
  const dec = Math.asin(sin(eps) * sin(lam)), y = Math.tan(eps * R / 2) ** 2;
  const eq = 4 / R * (y * sin(2 * L) - 2 * e * sin(M) + 4 * e * y * sin(M) * cos(2 * L) - .5 * y * y * sin(4 * L) - 1.25 * e * e * sin(2 * M));
  return { dec, eq };
}

/** Sunrise, solar noon and sunset (UTC ms) for a local calendar date. polar: 'day' | 'night' when the sun does not cross. */
export function sunTimes(y, m, d, lat, lon, tz) {
  let base = Date.UTC(y, m - 1, d, 12);
  if (tz) { // keep solar noon on the asked-for local date (matters near the date line)
    const p = partsIn(base - lon * 24e4, tz), diff = Math.round((Date.UTC(p.y, p.m - 1, p.d) - Date.UTC(y, m - 1, d)) / DAY);
    base -= diff * DAY;
  }
  const solve = dir => {
    let t = base - lon * 24e4;
    for (let i = 0; i < 4; i++) {
      const s = sunAt(t), noon = base - (lon * 4 + s.eq) * 6e4;
      if (!dir) { t = noon; continue; }
      const c = (cos(90.833) - sin(lat) * Math.sin(s.dec)) / (cos(lat) * Math.cos(s.dec));
      if (c > 1) return 'night'; if (c < -1) return 'day';
      t = noon + dir * Math.acos(c) / R * 24e4;
    }
    return t;
  };
  const rise = solve(-1), noon = solve(0);
  if (typeof rise === 'string') return { polar: rise, noon, length: rise === 'day' ? 24 * 36e5 : 0 };
  const set = solve(1);
  return { rise, noon, set, length: set - rise };
}

/** Moon now: lit fraction 0..1 and phase 0..1 (0 new, .25 first quarter, .5 full, .75 last quarter). */
export function moonAt(ms) {
  const T = (ms / DAY + 2440587.5 - 2451545) / 36525;
  const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, A = 134.9633964 + 477198.8675055 * T;
  const i = 180 - D - 6.289 * sin(A) + 2.1 * sin(M) - 1.274 * sin(2 * D - A) - .658 * sin(2 * D) - .214 * sin(2 * A) - .11 * sin(D);
  const el = mod(180 - i, 360);
  return { lit: (1 + cos(i)) / 2, phase: el / 360 };
}
export function moonName(phase) {
  const e = phase * 360;
  if (e < 6 || e > 354) return 'New moon'; if (e < 84) return 'Waxing crescent'; if (e <= 96) return 'First quarter';
  if (e < 174) return 'Waxing gibbous'; if (e <= 186) return 'Full moon'; if (e < 264) return 'Waning gibbous';
  if (e <= 276) return 'Last quarter'; return 'Waning crescent';
}
export const PHASES = ['New moon', 'First quarter', 'Full moon', 'Last quarter'];
function phaseTime(k) { // k in quarters of a lunation since Jan 2000
  const T = k / 1236.85, E = 1 - .002516 * T - .0000074 * T * T, q = mod(Math.round(k * 4), 4);
  const M = 2.5534 + 29.1053567 * k - .0000014 * T * T, N = 201.5643 + 385.81693528 * k + .0107582 * T * T;
  const F = 160.7108 + 390.67050284 * k - .0016118 * T * T, O = 124.7746 - 1.56375588 * k + .0020672 * T * T;
  let c;
  if (q === 0 || q === 2) {
    const a = q ? [-.40614, .17302, .01614, .01043, .00734, -.00515, .00209] : [-.4072, .17241, .01608, .01039, .00739, -.00514, .00208];
    c = a[0] * sin(N) + a[1] * E * sin(M) + a[2] * sin(2 * N) + a[3] * sin(2 * F) + a[4] * E * sin(N - M) + a[5] * E * sin(N + M) + a[6] * E * E * sin(2 * M)
      - .00111 * sin(N - 2 * F) - .00057 * sin(N + 2 * F) + .00056 * E * sin(2 * N + M) - .00042 * sin(3 * N) + .00042 * E * sin(M + 2 * F)
      + .00038 * E * sin(M - 2 * F) - .00024 * E * sin(2 * N - M) - .00017 * sin(O);
  } else {
    c = -.62801 * sin(N) + .17172 * E * sin(M) - .01183 * E * sin(N + M) + .00862 * sin(2 * N) + .00804 * sin(2 * F) + .00454 * E * sin(N - M)
      + .00204 * E * E * sin(2 * M) - .0018 * sin(N - 2 * F) - .0007 * sin(N + 2 * F) - .0004 * sin(3 * N) - .00034 * E * sin(2 * N - M)
      + .00032 * E * sin(M + 2 * F) + .00032 * E * sin(M - 2 * F) - .00028 * E * E * sin(N + 2 * M) + .00027 * E * sin(2 * N + M) - .00017 * sin(O);
    const W = .00306 - .00038 * E * cos(M) + .00026 * cos(N);
    c += q === 1 ? W : -W;
  }
  const jde = 2451550.09766 + 29.530588861 * k + .00015437 * T * T + c;
  return (jde - 2440587.5) * DAY - 7e4; // about 70 s from dynamical to universal time
}
/** Principal phases from a moment on: [{t, q}] with q 0 new, 1 first quarter, 2 full, 3 last quarter. */
export function phasesFrom(ms, n = 8) {
  const y = 2000 + (ms - Date.UTC(2000, 0, 1)) / (365.25 * DAY), out = [];
  for (let k = Math.floor((y - 2000) * 12.3685 * 4) / 4 - .75; out.length < n; k += .25) {
    const t = phaseTime(k); if (t >= ms) out.push({ t, q: mod(Math.round(k * 4), 4) });
  }
  return out;
}
/** SVG path of the lit part of a moon of radius r centred on 0,0. south flips it. */
export function moonPath(phase, r, south = false) {
  const wax = phase < .5, right = wax !== south, rx = Math.abs(Math.cos(phase * 2 * Math.PI)) * r;
  const crescent = phase < .25 || phase > .75, f = n => +n.toFixed(2);
  return `M0 ${-r}A${r} ${r} 0 0 ${right ? 1 : 0} 0 ${r}A${f(rx)} ${r} 0 0 ${(right ? !crescent : crescent) ? 1 : 0} 0 ${-r}Z`;
}

/* ---- calendar ---- */
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const cache = {};
export function partsIn(ms, tz) { // wall-clock parts of an instant in a zone
  const f = cache[tz] ||= new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short' });
  const o = {}; for (const p of f.formatToParts(ms)) o[p.type] = p.value;
  return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, min: +o.minute, s: +o.second, w: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday) };
}
export function zoneOffset(ms, tz) { // minutes ahead of UTC
  const p = partsIn(ms, tz); return Math.round((Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(ms / 1e3) * 1e3) / 6e4);
}
export function wallToUtc(y, m, d, h, min, tz) {
  const g = Date.UTC(y, m - 1, d, h, min); let t = g - zoneOffset(g, tz) * 6e4; t = g - zoneOffset(t, tz) * 6e4; return t;
}
// plain calendar dates are UTC-midnight timestamps
export const ymd = (y, m, d) => Date.UTC(y, m - 1, d);
export const un = t => { const x = new Date(t); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), w: x.getUTCDay() }; };
export const daysBetween = (a, b) => Math.round((b - a) / DAY);
export const addDays = (t, n) => t + n * DAY;
export function addMonths(t, n) { const p = un(t), k = p.m - 1 + n, y = p.y + Math.floor(k / 12), m = mod(k, 12); return Date.UTC(y, m, Math.min(p.d, new Date(Date.UTC(y, m + 1, 0)).getUTCDate())); }
export const dayOfYear = t => daysBetween(ymd(un(t).y, 1, 1), t) + 1;
export const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export function isoWeek(t) { const w = mod(un(t).w - 1, 7), th = addDays(t, 3 - w), y = un(th).y; return { y, w: Math.floor(daysBetween(ymd(y, 1, 1), th) / 7) + 1 }; }
export function easter(y) { // Gregorian, anonymous algorithm
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114; return ymd(y, Math.floor(n / 31), n % 31 + 1);
}
export function nthWeekday(y, m, w, n) { // n 1..5, or -1 for the last
  if (n > 0) { const f = un(ymd(y, m, 1)).w; return ymd(y, m, 1 + mod(w - f, 7) + (n - 1) * 7); }
  const last = Date.UTC(y, m, 0), l = un(last).w; return addDays(last, -mod(l - w, 7));
}
export const EVENTS = {
  'christmas': { n: 'Christmas Day', f: y => ymd(y, 12, 25), a: ['christmas', 'xmas', 'christmas day'] },
  'new-year': { n: 'New Year’s Day', f: y => ymd(y, 1, 1), a: ['new year', 'new years', 'new year’s day', 'new years day', 'new year\'s day', 'new year\'s'] },
  'valentines-day': { n: 'Valentine’s Day', f: y => ymd(y, 2, 14), a: ['valentines', 'valentines day', 'valentine\'s day', 'valentine’s day'] },
  'st-patricks-day': { n: 'St Patrick’s Day', f: y => ymd(y, 3, 17), a: ['st patricks day', 'st patrick\'s day', 'saint patricks day'] },
  'easter': { n: 'Easter Sunday', f: easter, a: ['easter', 'easter sunday'] },
  'mothers-day': { n: 'Mother’s Day (US)', f: y => nthWeekday(y, 5, 0, 2), a: ['mothers day', 'mother\'s day', 'mother’s day'] },
  'memorial-day': { n: 'Memorial Day', f: y => nthWeekday(y, 5, 1, -1), a: ['memorial day'] },
  'fathers-day': { n: 'Father’s Day (US)', f: y => nthWeekday(y, 6, 0, 3), a: ['fathers day', 'father\'s day', 'father’s day'] },
  'fourth-of-july': { n: 'the Fourth of July', f: y => ymd(y, 7, 4), a: ['4th of july', 'fourth of july', 'independence day', 'july 4th'] },
  'labor-day': { n: 'Labor Day', f: y => nthWeekday(y, 9, 1, 1), a: ['labor day', 'labour day'] },
  'halloween': { n: 'Halloween', f: y => ymd(y, 10, 31), a: ['halloween'] },
  'thanksgiving': { n: 'Thanksgiving (US)', f: y => nthWeekday(y, 11, 4, 4), a: ['thanksgiving'] }
};
export function nextEvent(id, today) { const y = un(today).y, a = EVENTS[id].f(y); return a >= today ? a : EVENTS[id].f(y + 1); }

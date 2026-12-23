// The period and ovulation calculator. Everything happens here, in the browser: no date is sent anywhere, and none is kept unless the reader asks for it.
import { $, $$, store, today } from '../core.js'; import * as A from '../lib/almanac.js'; import * as C from '../lib/cycle.js';
export default function (box) {
  const f = n => $(`[data-f=${n}]`, box), START = { last: '', period: 5, cycle: 28, min: 26, max: 31, vary: false }, NUM = ['period', 'cycle', 'min', 'max'], lim = k => C.LIMITS[k === 'period' ? 'period' : 'cycle'], iso = t => new Date(t).toISOString().slice(0, 10), clean = (k, n) => Math.min(lim(k)[1], Math.max(lim(k)[0], Math.round(+n) || START[k]));
  let v = { ...START }, pick = 0; const kept = store.get('cycle'); if (kept && typeof kept === 'object') { v = { ...v, ...kept }; for (const k of NUM) v[k] = clean(k, v[k]); f('keep').checked = true; }
  const time = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m && +m[1] > 1990 ? A.ymd(+m[1], +m[2], +m[3]) : 0; };
  const plan = () => { const lo = v.vary ? Math.min(v.min, v.max) : v.cycle, hi = v.vary ? Math.max(v.min, v.max) : v.cycle; return { last: time(v.last), period: Math.min(v.period, lo - 1), min: lo, max: hi }; };
  const card = (k, t, d, more = '') => `<div class="${k}"><dt>${t}</dt><dd>${d}</dd>${more ? `<dd class="s">${more}</dd>` : ''}</div>`;
  const ring = () => { const p = plan(), s = p.last ? C.status(p, today()) : { future: true }, late = s.late > 0 && (s.k === 1 || p.min !== p.max), at = s.future || late ? 0 : s.in; f('ring').innerHTML = C.ring({ ...p, last: p.last ? A.addDays(p.last, s.k > 0 && !late ? s.k * p.min : 0) : 0 }, { at: at <= p.max ? at : 0, pick, dates: !!p.last }); return { p, s, late }; };
  const draw = () => {
    const now = today(), { p, s, late } = ring(), ok = !!p.last && !s.future, one = p.min === p.max, [h, sub] = p.last ? C.headline(p, now) : ['Choose the first day of your last period.', 'Until then, the ring shows your cycle without dates.']; const L = C.notes(p).map(n => `<p class="cyn">${n}</p>`).join('');
    f('one').hidden = v.vary; f('two').hidden = !v.vary; f('vary').checked = v.vary; f('mk').hidden = !v.vary; $('.cyk .e', box).hidden = v.vary; for (const k of NUM) if (f(k) !== document.activeElement) f(k).value = v[k]; if (f('last') !== document.activeElement) f('last').value = v.last; f('last').max = iso(now);
    f('head').innerHTML = `<p class="cyh">${h}</p>${sub ? `<p>${sub}</p>` : ''}`; f('cal').hidden = !ok || late;
    if (!ok) { f('more').innerHTML = L; return; }
    if (late) { f('more').innerHTML = `<ul class="cyl"><li><b>It has come:</b> enter its first day above, and the days are counted again.</li><li><b>It has not come:</b> if you could be pregnant, take a test. <a href="#late">When a test works</a></li></ul>${L}`; return; }
    const k0 = s.k || 0, all = C.cycles(p, one ? k0 + Math.ceil(200 / p.min) + 1 : 1), soon = all.slice(k0).find(c => c.wide[1] >= now) || all.at(-1), c = all[k0];
    f('more').innerHTML = `<dl class="four cyc">${card('p', 'Next period', one ? C.span([c.next[0], A.addDays(c.next[0], p.period - 1)]) : C.span(c.next), one ? '' : 'first day')}${card('b', 'Most fertile days', C.span(soon.best))}${card('e', 'Ovulation', one ? 'about ' + C.short(soon.egg[0]) : C.span(soon.egg))}${card('w', 'Pregnancy also possible', C.span(soon.wide))}</dl>${L}<p class="cyn a">These days are estimates. <a href="#avoid">Do not use them to prevent a pregnancy.</a></p>`;
    const x = A.un(now); f('months').innerHTML = C.months(p, A.ymd(x.y, x.m, 1), one ? 6 : 3, now, all); f('months').scrollLeft = 0;
    f('list').innerHTML = one ? `<h2>Your next six periods</h2><table class="tbl"><thead><tr><th>Period</th><th>Most fertile</th><th>Ovulation</th></tr></thead><tbody>${all.slice(k0 + 1, k0 + 7).map(c => `<tr><td>${C.span([c.start[0], c.end[0]])}</td><td>${C.span(c.best)}</td><td>${C.short(c.egg[0])}</td></tr>`).join('')}</tbody></table>` : '<p class="fine">When cycles differ in length, only the next period can be estimated. Enter its first day when it comes, and the days are counted again.</p>';
  };
  const keep = () => { if (f('keep').checked) store.set('cycle', v); else try { localStorage.removeItem('mv.cycle'); } catch { /* private mode */ } };
  const set = o => { v = { ...v, ...o }; pick = 0; draw(); keep(); };
  f('last').oninput = () => set({ last: f('last').value }); f('vary').onchange = () => set({ vary: f('vary').checked }); f('keep').onchange = keep;
  for (const k of NUM) { f(k).oninput = () => { const n = +f(k).value; if (n >= lim(k)[0] && n <= lim(k)[1]) set({ [k]: Math.round(n) }); }; f(k).onblur = () => { set({ [k]: clean(k, f(k).value) }); f(k).value = v[k]; }; }
  for (const b of $$('[data-n]', box)) b.onclick = () => set({ [b.dataset.n]: clean(b.dataset.n, v[b.dataset.n] + +b.dataset.d) });
  f('ring').onclick = e => { const g = e.target.closest('[data-i]'); pick = g && +g.dataset.i !== pick ? +g.dataset.i : 0; ring(); };
  for (const b of $$('[data-go]', box)) b.onclick = () => { const m = f('months'); m.scrollBy({ left: b.dataset.go * (m.firstElementChild?.offsetWidth + 16), behavior: 'smooth' }); };
  f('forget').onclick = () => { f('keep').checked = false; v = { ...START }; pick = 0; keep(); f('last').value = ''; draw(); f('last').focus({ preventScroll: true }); };
  draw();
}

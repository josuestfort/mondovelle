// The weather panel: the city, the units and the present hour. The page brings the forecast for its own cities; any other city is asked from MET Norway.
import { $, $$, D, el, store, file, home, PREVIEW } from '../core.js'; import * as W from '../lib/forecast.js'; import { CITIES, cityById } from '../lib/cities.js';
export default function (box, { of }) {
  const list = W.LISTS[of], here = home(), f = n => $(`[data-f=${n}]`, box), img = n => file(`assets/3d/i-${n}.webp`), known = id => list.find(c => c.id === id) || (of === 'world' ? cityById(id) : null), more = f('more'), asked = new Set();
  let us = store.get('units', here.cc === 'US' || here.cc === 'PR'), on = known(store.get('wx.' + of, '')) || known(here.id) || list[0], all = {}, turn = 0, old = false;
  const draw = () => {
    const now = Date.now(), F = all[on.id], o = { us, now, img }, p = f('picks'); for (const b of $$('[data-u]', box)) b.setAttribute('aria-pressed', !!+b.dataset.u === us); if (more) more.value = list.includes(on) ? '' : on.id;
    if (list.some(c => all[c.id])) { const x = p.scrollLeft, had = p.contains(D.activeElement); p.innerHTML = W.picks(list, all, on.id, o); p.scrollLeft = x; if (had) $('[aria-pressed=true]', p)?.focus({ preventScroll: true }); } else for (const b of $$('[data-c]', p)) b.setAttribute('aria-pressed', b.dataset.c === on.id);
    const d = F && W.days(F, on.tz, now)[0]; if (!d) return; f('view').innerHTML = W.view(on, F, o);
    const n = W.hour(F, now), t = $('[data-wx=line]'); if (t) { $('[data-wx=name]').textContent = `Weather in ${on.name}`; t.textContent = `${W.deg(n ? n[0] : d[2], us)}${us ? 'F' : 'C'}, ${W.say(n ? n[1] : d[3])}`; }
  };
  /** From MET Norway itself: for a city that the page does not bring, or when the page is old. Kept for an hour. */
  const ask = async c => { const k = 'wxf.' + c.id, h = store.get(k); if (h && Date.now() - h.at < 36e5) return h.f; const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${c.lat}&lon=${c.lon}`); if (!r.ok) throw new Error(r.status); const F = W.read(await r.json(), c.tz); store.set(k, { at: Date.now(), f: F }); return F; };
  const show = async c => {
    const first = !turn, me = ++turn; on = c; draw(); box.classList.toggle('busy', !all[c.id]); if (all[c.id] && (!old || asked.has(c.id))) return;
    try { all[c.id] = await ask(c); asked.add(c.id); } catch { if (me === turn && !all[c.id] && !(first && c === list[0])) f('view').innerHTML = `<p class="wxe">The forecast for ${c.name} cannot be loaded now. Please try again later.</p>`; } // an older forecast is better than none
    if (me === turn) { box.classList.remove('busy'); draw(); }
  };
  const choose = c => { store.set('wx.' + of, c.id); show(c).then(() => { const b = $('[aria-pressed=true]', f('picks')); b?.scrollIntoView?.({ inline: 'center', block: 'nearest' }); f('said').textContent = `${c.name}: ${$('.wxt', box)?.textContent || 'no forecast'}`; }); };
  f('picks').onclick = e => { const b = e.target.closest('[data-c]'); if (b) choose(known(b.dataset.c)); };
  $('.wxu', box).onclick = e => { const b = e.target.closest('[data-u]'); if (b) { us = !!+b.dataset.u; store.set('units', us); draw(); } };
  if (more) { more.append(...[...CITIES].sort((a, b) => a.name.localeCompare(b.name)).filter(c => !list.includes(c)).map(c => el('option', { value: c.id }, `${c.name}, ${c.cc}`))); more.onchange = () => { const c = cityById(more.value); if (c) choose(c); }; }
  const load = async () => { try { const w = await (await fetch(file(`data/weather-${of}.json`))).json(), now = Date.now(); old = !PREVIEW && now - w.at > 432e5; for (const c of list) { const x = w.cities[c.id]; if (x && W.days(x, c.tz, now).length > 3) all[c.id] = x; } } catch { /* the city is asked for below */ } await show(on); };
  load(); const tick = setInterval(() => { if (!D.hidden && all[on.id]) draw(); }, 6e5); return () => clearInterval(tick);
}

// Runs on every page. Tools and games load their own module only where they are used.
import * as A from './lib/almanac.js'; import { cityById, guessCity } from './lib/cities.js';
export const D = document, R = D.documentElement, PREVIEW = 'preview' in R.dataset, BASE = R.dataset.base || '';
export const $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)];
export const store = { get(k, d = null) { try { const v = localStorage.getItem('mv.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('mv.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
export const link = p => { if (!PREVIEW) return BASE + p; const [a] = p.split('?'); return '#' + (a.replace(/^\/|\/$/g, '').replace(/\//g, '--') || 'front'); };
export const file = p => PREVIEW ? p : `${BASE}/${p}`;
export const el = (t, a = {}, ...kids) => { const e = D.createElement(t); for (const [k, v] of Object.entries(a)) k in e && k !== 'list' && typeof v !== 'string' ? e[k] = v : e.setAttribute(k, v); e.append(...kids.filter(k => k !== null && k !== undefined)); return e; };
export const params = () => new URLSearchParams(PREVIEW ? (window.mvQuery || '') : location.search);
export const today = () => { const d = new Date(); return A.ymd(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
export const home = () => cityById(store.get('city', '')) || guessCity(Intl.DateTimeFormat().resolvedOptions().timeZone);
export const setHome = id => { store.set('city', id); dispatchEvent(new Event('mv:city')); };
export const clock = (t, tz) => new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(t);
export const announce = (msg, act, fn) => { const t = $('#toast'); ($$('dialog[open]').pop() || D.body).append(t); t.textContent = msg; if (act) t.append(el('button', { type: 'button', onclick: fn }, act)); requestAnimationFrame(() => t.classList.add('on')); clearTimeout(announce.t); if (!act) announce.t = setTimeout(() => t.classList.remove('on'), 2600); };
export async function copy(text, msg = 'Copied') { try { await navigator.clipboard.writeText(text); announce(msg); return true; } catch { announce('Copy is blocked here. Select the text instead.'); return false; } }
/** Share a result: the phone's share sheet where there is one, the clipboard otherwise. */
export async function share(text, path, msg = 'Result copied, ready to paste') { const url = PREVIEW ? '' : location.origin + BASE + path; if (navigator.share && !PREVIEW) try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } copy(text + (url ? '\n' + url : ''), msg); }
const calm = matchMedia('(prefers-reduced-motion:reduce)');
let bundle; export const data = () => bundle ||= fetch(file('data/ask.json')).then(r => r.json()).catch(() => ({ rates: null, pages: [], stories: [] }));

/* ---- small modules that live on the front page ---- */
const moonSvg = (p, r = 20, south) => `<svg class="moon" viewBox="${-r - 1} ${-r - 1} ${2 * r + 2} ${2 * r + 2}" aria-hidden="true"><circle r="${r}" class="md"/><path d="${A.moonPath(p, r, south)}" class="ml"/></svg>`, hm = ms => `${Math.floor(ms / 36e5)} h ${Math.round(ms % 36e5 / 6e4)} min`;
const mods = {
  /** Photo covers that turn as they pass the middle. Works as a plain scrolling row without this script. */
  flow(box, { at }) {
    const t = $('.track', box), cv = $$('.cv', t), beads = $$('.beads i', box); let cur = -1, raf = 0;
    const lay = () => { raf = 0; const mid = t.scrollLeft + t.clientWidth / 2; let best = 0, near = 1e9; cv.forEach((c, i) => { const d = (c.offsetLeft + c.offsetWidth / 2 - mid) / (c.offsetWidth * .89), p = Math.max(-1, Math.min(1, d)); c.style.setProperty('--p', p.toFixed(3)); c.style.setProperty('--a', Math.abs(p).toFixed(3)); c.style.setProperty('--z', 20 - Math.round(Math.abs(d) * 2)); if (Math.abs(d) < near) { near = Math.abs(d); best = i; } }); if (best !== cur) { cur = best; beads.forEach((b, i) => b.classList.toggle('on', i === best)); cv.forEach((c, i) => c.classList.toggle('mid', i === best)); } };
    const to = (i, soft = true) => { const c = cv[Math.max(0, Math.min(cv.length - 1, i))]; t.scrollTo({ left: c.offsetLeft - (t.clientWidth - c.offsetWidth) / 2, behavior: soft && !calm.matches ? 'smooth' : 'instant' }); };
    const roll = () => { raf ||= requestAnimationFrame(lay); }, size = () => { const k = cur; to(k, false); lay(); }; t.addEventListener('scroll', roll, { passive: true }); addEventListener('resize', size); to(at, false); lay();
    $('[data-f=prev]', box).onclick = () => to(cur ? cur - 1 : cv.length - 1); $('[data-f=next]', box).onclick = () => to(cur < cv.length - 1 ? cur + 1 : 0);
    t.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); to(cur + k); } });
    t.addEventListener('click', e => { const i = cv.indexOf(e.target.closest('.cv')); if (e.detail && i >= 0 && i !== cur && !e.target.closest('.save')) { e.preventDefault(); e.stopPropagation(); to(i); } }, true); // a cover at the side comes to the middle first
    return () => removeEventListener('resize', size);
  },
  facts(box) {
    const f = n => $(`[data-f=${n}]`, box), put = (n, v) => { const e = f(n); if (e) e.textContent = v; };
    const draw = async () => {
      const now = Date.now(), c = home(), p = A.partsIn(now, c.tz), s = A.sunTimes(p.y, p.m, p.d, c.lat, c.lon, c.tz), m = A.moonAt(now);
      put('sunh', `Sun, ${c.name}`); put('sun', s.polar ? (s.polar === 'day' ? 'Up all day' : 'Below the horizon') : `Sets ${clock(s.set, c.tz)}`); put('len', s.polar ? '' : `Rises ${clock(s.rise, c.tz)}`); f('disc').innerHTML = moonSvg(m.phase, 20, c.lat < 0); put('moon', A.moonName(m.phase)); put('lit', Math.round(m.lit * 100) + '% lit');
      const w = await weather(c), b = f('wx'); if (w && b) { b.hidden = false; b.href = link(c.cc === 'HT' ? '/haiti/' : '/world/') + (PREVIEW ? '' : '#weather'); $('.nowr', box).scrollLeft = 0; $('small', b).textContent = `Weather, ${c.name}`; $('b', b).textContent = w.now ? `${w.now}, ${w.sky}` : w.sky[0].toUpperCase() + w.sky.slice(1); $('i', b).textContent = `High ${w.hi}, low ${w.lo}`; const night = w.now && !s.polar && (now < s.rise || now > s.set); $('img', b).src = file(`assets/3d/i-${/snow|sleet/.test(w.sky) ? 'snow' : /rain|shower|thunder/.test(w.sky) ? 'rain' : /partly|mostly/.test(w.sky) ? 'partly' : /cloud|fog/.test(w.sky) ? 'cloud' : night ? 'moon' : 'sun'}.webp`); }
    };
    draw(); addEventListener('mv:city', draw); return () => removeEventListener('mv:city', draw);
  },
  edition(e, { at }) { const d = new Date(at), n = seen ? $$('.cv,.card,.rowc').filter(x => +x.dataset.t > seen).length : 0; e.textContent = `Updated ${d.toDateString() === new Date().toDateString() ? '' : A.MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate() + ', '}${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}${n ? `, ${n} new since your last visit` : ''}`; },
  listen(btn, { of }) { return voice(btn, () => $$(of + ' li').map(li => `${$('.kick', li)?.textContent || ''}. ${$('p:last-child', li).textContent}`)); },
  daylight(box) { const draw = () => { const c = home(), n = A.partsIn(Date.now(), c.tz); import('./lib/daylight.js').then(({ daylight }) => { const o = daylight(c, A.ymd(n.y, n.m, n.d)); $('.lit', box).setAttribute('d', o.d); $('.td', box).setAttribute('d', `M${o.x} 0V${o.h}`); $('[data-f=dlt]', box).textContent = `${c.name} gets ${hm(A.sunTimes(n.y, n.m, n.d, c.lat, c.lon, c.tz).length)} of daylight`; }); }; draw(); addEventListener('mv:city', draw); return () => removeEventListener('mv:city', draw); }
};
/** Reads text aloud with the device's own voice, one sentence at a time. */
function voice(btn, lines) {
  const S = window.speechSynthesis; if (!S || !window.SpeechSynthesisUtterance) return; btn.hidden = false; let on = false; const word = $('span', btn);
  const set = v => { on = v; btn.setAttribute('aria-pressed', v); if (word) word.textContent = v ? 'Stop' : 'Listen'; }, stop = () => { if (on) S.cancel(); set(false); };
  btn.onclick = () => { if (on) return stop(); S.cancel(); set(true); const L = lines().flatMap(t => t.replace(/\s+/g, ' ').match(/.{1,220}(?:[.?!](?=\s|$)|\s|$)/g) || []).filter(t => /[\p{L}\d]/u.test(t)); L.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); u.lang = 'en'; if (i === L.length - 1) u.onend = () => set(false); u.onerror = e => { if (e.error !== 'canceled' && e.error !== 'interrupted') { stop(); announce('This device has no voice installed.'); } }; S.speak(u); }); };
  return stop;
}
/* Weather: MET Norway, free for commercial sites with credit. Kept for an hour. */
const SKY = { clearsky: 'clear', fair: 'mostly clear', partlycloudy: 'partly cloudy', cloudy: 'cloudy', fog: 'fog', lightrain: 'light rain', rain: 'rain', heavyrain: 'heavy rain', lightsnow: 'light snow', snow: 'snow', heavysnow: 'heavy snow', lightsleet: 'light sleet', sleet: 'sleet' };
export async function weather(c) {
  const F = store.get('units', c.cc === 'US' || c.cc === 'PR'), g = x => Math.round(F ? x * 1.8 + 32 : x) + '°' + (F ? 'F' : 'C');
  if (PREVIEW) try { const x = (await (await fetch('data/wx.json')).json())[c.id][isoToday()]; return { now: '', lo: g(x[0]), hi: g(x[1]), sky: SKY[x[2]] }; } catch { return null; }
  const k = 'wx.' + c.id; let w = store.get(k); if (!w || Date.now() - w.at > 36e5) try {
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${c.lat}&lon=${c.lon}`); if (!r.ok) throw 0; const ts = (await r.json()).properties.timeseries, d = A.partsIn(Date.now(), c.tz).d, day = ts.filter(x => A.partsIn(Date.parse(x.time), c.tz).d === d).map(x => x.data.instant.details.air_temperature), sy = (ts[0].data.next_1_hours || ts[0].data.next_6_hours).summary.symbol_code.split('_')[0];
    w = { at: Date.now(), t: ts[0].data.instant.details.air_temperature, hi: Math.max(...day), lo: Math.min(...day), s: SKY[sy] || (/thunder/.test(sy) ? 'thunderstorms' : /snow/.test(sy) ? 'snow showers' : /sleet/.test(sy) ? 'sleet showers' : /rain/.test(sy) ? 'showers' : sy) }; store.set(k, w);
  } catch { return null; }
  return { now: g(w.t), hi: g(w.hi), lo: g(w.lo), sky: w.s };
}

/* ---- mounting ---- */
let undo = [];
async function mountIn(root, keep) { for (const box of $$('[data-mount]', root)) { const n = box.dataset.mount; try { const f = mods[n] || (await import(`./m/${n}.js`)).default, u = await f(box, JSON.parse(box.dataset.props || '{}')); if (typeof u === 'function' && !keep) undo.push(u); box.dataset.ready = ''; } catch (e) { console.error(n, e); } } }
export async function mountAll(root = $('#page')) { undo.forEach(f => { try { f(); } catch { /* gone */ } }); undo = []; dress(root); views(root); if (!$('.talk', root)) talk(root); await mountIn(root); }
/** Relative times, saved marks and finished puzzles. */
export function dress(root = D) {
  for (const e of $$('[data-until]', root)) if (+e.dataset.until < Date.now()) e.remove(); // breaking news is over
  for (const t of $$('time[datetime*=T]', root)) { const m = Math.max(1, Math.round((Date.now() - Date.parse(t.dateTime)) / 6e4)); t.textContent = m < 60 ? `${m} min ago` : m < 1410 ? `${Math.round(m / 60)} hour${Math.round(m / 60) === 1 ? '' : 's'} ago` : m < 2880 ? 'yesterday' : `${Math.round(m / 1440)} days ago`; }
  const s = saved(), ids = new Set(s.map(x => x.id)); $('#savedn').textContent = s.length || '';
  for (const a of $$('[data-id]', root)) { const b = $('.save', a); if (b) { const on = ids.has(a.dataset.id); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Remove from saved stories' : 'Save this story'); } if (seen && a.dataset.t && +a.dataset.t > seen) a.classList.add('new'); }
  const done = store.get('done', {})[isoToday()] || {}; for (const t of $$('.gm[data-game]', root)) if (done[t.dataset.game]) t.dataset.done = done[t.dataset.game];
}
/* ---- saved stories, new since last visit, finished puzzles ---- */
const last = store.get('last', 0), first = store.get('visit', 0), seen = Date.now() - first > 18e5 ? first : last; if (Date.now() - first > 18e5) store.set('last', first); store.set('visit', Date.now());
const saved = () => store.get('saved', []);
export const isoToday = () => { const u = A.un(today()); return `${u.y}-${String(u.m).padStart(2, '0')}-${String(u.d).padStart(2, '0')}`; };
export function finish(game, text, date) { const all = store.get('done', {}), k = date || isoToday(); all[k] = { ...all[k], [game]: text }; const keep = Object.keys(all).sort().slice(-60); store.set('done', Object.fromEntries(keep.map(d => [d, all[d]]))); }
export function streak(game) { const all = store.get('done', {}); let n = 0; for (let t = today(); ; t = A.addDays(t, -1)) { const u = A.un(t), k = `${u.y}-${String(u.m).padStart(2, '0')}-${String(u.d).padStart(2, '0')}`; if (all[k]?.[game]) n++; else if (t !== today()) return n; if (n > 400) return n; } }

/* ---- how often an article was opened ---- */
const VIEWS = R.dataset.views, opened = {}, many = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const mark = (e, n, one, more) => { $('b', e).textContent = n < 1e4 ? n.toLocaleString('en-US') : many.format(n); e.lastElementChild.textContent = n === 1 ? one : more; e.hidden = false; };
const eyes = () => { for (const e of $$('.vw')) { const n = opened[e.dataset.v]; if (n) mark(e, n, ' view', ' views'); } };
/** Counts this visit, once per article in half an hour, and fills in the numbers beside the eyes. Without views.php on the host the eyes stay hidden. */
async function views(root) {
  const ids = [...new Set($$('.vw', root).map(e => e.dataset.v))]; if (PREVIEW || !VIEWS || !ids.length) return; if (D.hidden) await new Promise(r => D.addEventListener('visibilitychange', r, { once: true }));
  const a = $('[data-open]', root)?.dataset.open, hits = Object.fromEntries(Object.entries(store.get('hits', {})).filter(([, t]) => Date.now() - t < 18e5)), hit = a && !hits[a] && !/Google-Inspection|GoogleOther|Mediapartners/.test(navigator.userAgent) ? a : ''; // Google's testers read too, but they are no readers
  try { const r = await fetch(VIEWS, { method: 'POST', body: new URLSearchParams({ hit, ids: ids.join() }) }); Object.assign(opened, (await r.json()).v); if (hit) store.set('hits', { ...hits, [a]: Date.now() }); eyes(); } catch { /* not installed, or offline */ }
}

/* ---- how many comments an article has ---- */
const TALK = R.dataset.talk, said = {};
/** Fills in the numbers beside the bubbles; m/talk.js asks for the comments under an article in the same request. Without talk.php on the host, or before its password is chosen, nothing appears. */
export async function talk(root, more = {}) {
  const ids = [...new Set($$('.cm', root).map(e => e.dataset.c))]; if (PREVIEW || !TALK || !ids.length) return null;
  try {
    const r = await tell({ ids: ids.join(), ...more }); if (!r.open) return null; for (const i of ids) said[i] = r.c[i] || 0;
    for (const e of $$('.cm')) { const n = said[e.dataset.c], fr = e.closest('[lang=fr]'); if (n || (n === 0 && e.href)) mark(e, n, fr ? ' commentaire' : ' comment', fr ? n ? ' commentaires' : ' commentaire' : ' comments'); }
    return { ...r, n: said[more.of] };
  } catch { return null; /* not installed, or offline */ }
}
export const tell = async body => (await fetch(TALK, { method: 'POST', body: new URLSearchParams(body) })).json();

/* ---- the reader: stories open over the page, with an address of their own ---- */
const pages = new Map(), slugOf = h => h.replace(/^#/, ''), rd = $('#reader'), rb = $('.rbody', rd); let under = '', depth = 0, hush = null, title0 = D.title, at0 = '';
const load = h => { if (!pages.has(h)) pages.set(h, PREVIEW ? all().then(m => m.get(slugOf(h)) || '') : fetch(h).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })); return pages.get(h).then(t => { const d = new DOMParser().parseFromString(t, 'text/html'), m = $('#main', d); if (!m) throw new Error('no page'); return { m, title: m.dataset.title || d.title }; }); };
let bank; const all = () => bank ||= fetch('data/pages.json').then(r => r.json()).then(l => new Map(l));
async function read(h) {
  let p; try { p = await load(h); } catch { pages.delete(h); if (PREVIEW) announce('That page is not in this preview.'); else location.href = h; return false; }
  hush?.(); if (!rd.open) { title0 = D.title; rd.showModal(); } rb.replaceChildren(...[...D.importNode(p.m, true).childNodes]); rd.setAttribute('aria-label', p.title.split(' | ')[0]); D.title = p.title; rb.scrollTop = 0; rb.focus({ preventScroll: true }); at0 = h; dress(rb); views(rb); $('.talk', rb) ? mountIn(rb, true) : talk(rb); bar();
  hush = voice($('[data-r=listen]', rd), () => [$('h1', rb).textContent + '.', ...$$('.story .dek,.copy p,.copy li,.copy h2,.copy h3', rb).map(e => e.textContent)]); return true;
}
const bar = () => { const h = rb.scrollHeight - rb.clientHeight; $('.rprog i', rd).style.width = (h > 0 ? Math.min(100, rb.scrollTop / h * 100) : 100) + '%'; };
const shut = () => { if (!rd.open) return; hush?.(); hush = null; const t = $('#toast'); if (rd.contains(t)) D.body.append(t); rd.close(); rb.replaceChildren(); D.title = title0; depth = 0; dress(); };
const leave = () => { if (PREVIEW) { history.replaceState(null, '', '#' + (under || 'front')); shut(); } else { const n = depth; shut(); if (n) history.go(-n); } };
rb.addEventListener('scroll', bar, { passive: true }); rd.addEventListener('cancel', e => { e.preventDefault(); leave(); }); rd.addEventListener('click', e => { if (e.target === rd) leave(); });
$('[data-r=close]', rd).onclick = leave;
const SIZES = [1, 1.14, 1.3], size = () => R.style.setProperty('--fs', SIZES[store.get('type', 0)] || 1); size(); $('[data-r=type]', rd).onclick = () => { store.set('type', (store.get('type', 0) + 1) % SIZES.length); size(); bar(); };
$('[data-r=share]', rd).onclick = () => { if (PREVIEW) return announce('On the live site this shares the story’s own link.'); share($('h1', rb).textContent, at0.slice(BASE.length), 'Link copied'); };
if (!PREVIEW) addEventListener('popstate', e => { const s = e.state; if (s?.read) { depth = s.n; read(s.read); } else shut(); });

D.addEventListener('click', e => {
  const b = e.target.closest('.save'); if (b) { const a = b.closest('[data-id]'), s = saved(), i = s.findIndex(x => x.id === a.dataset.id); if (i >= 0) s.splice(i, 1); else { const l = $('h2 a,h3 a', a); s.unshift({ id: a.dataset.id, title: (a.dataset.path ? $('h1', a) : l).textContent.trim().replace(/\s+/g, ' '), path: a.dataset.path || l.getAttribute('href'), src: $('.by span', a)?.textContent || '', at: Date.now() }); } store.set('saved', s.slice(0, 200)); dress(); announce(i >= 0 ? 'Removed from Saved' : 'Saved on this device'); return; }
  const p = e.target.closest('[data-pass]'); if (p) return share(p.dataset.pass, p.dataset.to, 'Link copied, ready to paste');
  const q = e.target.closest('a[data-q]'); if (q && PREVIEW) window.mvQuery = q.dataset.q;
  const a = e.target.closest('a[data-read]'); if (!a || PREVIEW || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); const h = a.getAttribute('href'); read(h).then(ok => { if (ok) { depth++; history.pushState({ read: h, n: depth }, '', h); } });
});
if (!PREVIEW) D.addEventListener('pointerover', e => { const a = e.target.closest?.('a[data-read]'); if (a && e.pointerType === 'mouse') load(a.getAttribute('href')).catch(() => pages.delete(a.getAttribute('href'))); });

/* ---- light and dark ---- */
$('#theme').onclick = () => { const dark = R.dataset.theme !== 'dark'; if (dark) R.dataset.theme = 'dark'; else delete R.dataset.theme; store.set('theme', dark ? 'dark' : 'light'); night(); };
const night = () => { const dark = R.dataset.theme === 'dark'; $('#theme').setAttribute('aria-pressed', dark); const m = $('meta[name=theme-color]'); if (m) m.content = dark ? '#070c1a' : '#ffffff'; };
/* ---- a newer edition? ---- */
if (!PREVIEW) {
  const mine = +R.dataset.at || 0, up = R.dataset.update, ask = async u => (await (await fetch(u, { cache: 'no-store' })).json()).id || 0; let told = mine;
  const look = async () => {
    if (D.hidden) return; try {
      let id = await ask(file('data/edition.json'));
      // The web host collects a new build when GitHub calls it. If that call got lost, a reader's browser makes it, at most every ten minutes.
      if (up && Date.now() - id > 27e5 && Date.now() - store.get('asked', 0) > 6e5) { store.set('asked', Date.now()); id = Math.max(id, await ask(up + '?q=1')); }
      if (id > told && $('.flow')) { told = id; announce('There is fresh news.', 'Show it', () => location.reload()); }
    } catch { /* offline */ }
  };
  setTimeout(look, 3000); setInterval(look, 3e5); D.addEventListener('visibilitychange', look);
}
if (!PREVIEW && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(file('sw.js')).catch(() => {});
/* ---- the bell: a notification when a new piece is out (lib/bell.js). Only where deploy/push.php is on the web host ---- */
if (!PREVIEW && R.dataset.push) {
  let bell = null; const get = async () => bell ||= await import('./lib/bell.js');
  D.addEventListener('click', e => { const b = e.target.closest('button[data-bell]'); if (!b) return; if (bell) bell.tap(b); else get().then(m => m.open()).catch(() => announce('Please try again in a moment.')); }); // once it is here it answers without a pause, because a browser asks its question only right after a tap
  setTimeout(() => get().then(m => m.start()).catch(() => {}), 1200);
}
D.addEventListener('keydown', e => { if (e.key === '/' && !rd.open && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); $('#ask').focus(); $('#ask').select(); } });
const here = () => { const a = $('.nav a[aria-current]'), w = $('.nav>.wrap'); if (a) w.scrollLeft = a.offsetLeft - w.offsetLeft - (w.clientWidth - a.offsetWidth) / 2; };

/* ---- preview only: open the site's pages inside this one ---- */
if (PREVIEW) {
  const go = async () => {
    const s = slugOf(location.hash) || 'front'; if (s === 'main' || s === 'weather') return; if (/^(story|event)--/.test(s) && under) return read('#' + s); shut(); if (s === under) return;
    try { const { m, title } = await load('#' + s); under = s; $('#page').replaceChildren(D.importNode(m, true)); D.title = title; scrollTo(0, 0); for (const a of $$('.nav a')) { const h = a.getAttribute('href'); h === '#' + s ? a.setAttribute('aria-current', 'page') : h === '#' + m.dataset.nav ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); } here(); await mountAll(); window.mvQuery = ''; } catch { announce('That page is not in this preview.'); }
  };
  addEventListener('hashchange', go); if (location.hash.length > 1 && slugOf(location.hash) !== 'front') go(); else under = 'front';
}
night(); here(); mountIn($('.hd'), true); mountAll();
export async function saveFile(name, blob) { // the preview asks the host page; the live site uses a normal download
  if (PREVIEW) { const d = await window.claude?.use?.('downloads').catch(() => null); if (!d) return announce('Downloads work on the live site.'); try { await d.save({ filename: name, data: blob }); } catch { announce('Not saved.'); } return; }
  const a = el('a', { href: URL.createObjectURL(blob), download: name }); D.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
}

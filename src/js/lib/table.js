// What the board and card games share: the frame around the table, the whole-screen view, questions and results, sounds, and the record of wins.
import { D, el, store, file, share, finish, announce } from '../core.js';
const R = D.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)');
export const still = () => calm.matches, wait = ms => new Promise(r => setTimeout(r, still() ? Math.min(ms, 60) : ms));
export const pic = n => file(`assets/play/${n}.webp`);
const SHAPE = {
  fresh: '<path d="M20 11.500A8 8 0 1 0 17.700 17.700"/><path d="M20.500 5.500v6h-6"/>', undo: '<path d="M9 6 4 11l5 5"/><path d="M4.500 11H14a5.500 5.500 0 0 1 0 11h-2"/>', hint: '<path d="M9 18h6M10 21.500h4"/><path d="M8.300 14.800C6.800 13.600 6 11.900 6 10a6 6 0 0 1 12 0c0 1.900-.8 3.600-2.300 4.800-.5.400-.7.900-.7 1.500V18H9v-1.700c0-.6-.2-1.100-.7-1.500z"/>',
  flip: '<path d="M7 4v15M3.500 15.500 7 19l3.500-3.500M17 20V5M13.500 8.500 17 5l3.500 3.500"/>', big: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', small: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>', loud: '<path d="M4 9.500v5h3.500l5 4V5.500l-5 4zM16 9a4.300 4.300 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>', hush: '<path d="M4 9.500v5h3.500l5 4V5.500l-5 4zM16.500 9.500l5 5M21.500 9.500l-5 5"/>',
  mix: '<path d="M3 7h3.500c4.500 0 5.500 10 10 10H21M3 17h3.500c1.700 0 2.900-1.400 3.900-3.200M21 7h-4.500c-1.700 0-2.900 1.400-3.900 3.200"/><path d="M18 4l3 3-3 3M18 14l3 3-3 3"/>', see: '<path d="M2 12s3.700-6.700 10-6.700S22 12 22 12s-3.700 6.700-10 6.700S2 12 2 12z"/><circle cx="12" cy="12" r="3.100"/>', done: '<path d="M4.500 12.500 10 18 20 6.500"/>', far: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.300 3.300 3.300 14.700 0 18M12 3c-3.300 3.300-3.300 14.700 0 18"/>'
};
export const icon = n => { const s = D.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = SHAPE[n]; return s; };

/* ---- sounds, made on the spot: wood, cards, dice, a few bells ---- */
let ac = null, noise = null; const out = () => { if (!store.get('sound', true)) return null; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
const hiss = c => { if (!noise) { noise = c.createBuffer(1, c.sampleRate * .3 | 0, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(); s.buffer = noise; return s; };
function tone(c, at, f, len, vol, type = 'sine') { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .004); g.gain.exponentialRampToValueAtTime(.0004, at + len); o.connect(g).connect(c.destination); o.start(at); o.stop(at + len + .02); }
function puff(c, at, f, q, len, vol) { const s = hiss(c), b = c.createBiquadFilter(), g = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0004, at + len); s.connect(b).connect(g).connect(c.destination); s.start(at, Math.random() * .1); s.stop(at + len + .02); }
const knock = (c, at, f, vol) => { tone(c, at, f, .09, vol * .5); tone(c, at, f * 2.7, .04, vol * .16); puff(c, at, f * 4, 1.2, .035, vol * .7); };
const SOUND = { move: (c, t) => knock(c, t, 330, .34), take: (c, t) => { knock(c, t, 260, .36); knock(c, t + .07, 420, .26); }, card: (c, t) => puff(c, t, 2600, .8, .075, .22), tile: (c, t) => { knock(c, t, 1150, .2); knock(c, t + .05, 1420, .17); }, step: (c, t) => knock(c, t, 520, .16), bad: (c, t) => tone(c, t, 150, .13, .16, 'triangle'),
  dice: (c, t) => { for (let i = 0; i < 7; i++) knock(c, t + i * .062 + Math.random() * .03, 480 + Math.random() * 420, .26 - i * .024); }, good: (c, t) => { tone(c, t, 784, .3, .1); tone(c, t + .09, 1047, .4, .1); }, home: (c, t) => [659, 784, 988].forEach((f, i) => tone(c, t + i * .08, f, .4, .1)), win: (c, t) => [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(c, t + i * .11, f, .7, .12); tone(c, t + i * .11, f * 2, .4, .04); }), lose: (c, t) => [392, 330, 262].forEach((f, i) => tone(c, t + i * .17, f, .5, .1, 'triangle')) };
export const sound = n => { const c = out(); if (c) try { SOUND[n](c, c.currentTime + .005); } catch { /* no sound on this device */ } };

/* ---- the frame ---- */
/** Builds the frame in the page. "fit" is told how much room there is for the table, in pixels, whenever that changes. */
export function frame(box, { id, name, fit, deep = false }) {
  const top = el('div', { class: 'tg-top' }), stage = el('div', { class: 'tg-stage' }), say = el('p', { class: 'tg-say', role: 'status' }), extra = el('div', { class: 'tg-x' }), bar = el('div', { class: 'tg-bar' }), side = el('div', { class: 'tg-side' }, say, extra, bar), root = el('div', { class: `tg tg-${id}${deep ? ' tg-deep' : ''}` }, top, stage, side); let big = false, last = '';
  box.replaceChildren(root); stage.addEventListener('scroll', e => { if (e.target.scrollLeft || e.target.scrollTop) e.target.scrollLeft = e.target.scrollTop = 0; }, true); // a table never slips inside its frame, whatever gets the focus
  const T = { root, top, stage, side, extra, bar, id, name, get big() { return big; } };
  T.say = (t, tone = '') => { if (say.textContent !== t) say.textContent = t; say.className = 'tg-say' + (tone ? ' ' + tone : ''); };
  const size = force => {
    const low = innerHeight < 520, wide = innerWidth >= 900 || (low && innerWidth >= 640); root.classList.toggle('tg-wide', wide); root.classList.toggle('tg-low', low); const cs = getComputedStyle(root), gap = parseFloat(cs.rowGap) || 0; let w, h;
    if (big) { const pad = parseFloat(cs.paddingLeft) * 2, pv = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom); w = root.clientWidth - pad - (wide ? 330 : 0); h = root.clientHeight - pv - (wide ? 0 : top.offsetHeight + side.offsetHeight + gap * 2); } else { w = root.clientWidth - (wide ? 330 : 0); h = wide ? Math.max(300, Math.min(760, innerHeight - (low ? 24 : 178))) : Math.max(380, innerHeight - 150); }
    const k = `${Math.round(w)} ${Math.round(h)} ${big}`; if (k === last && !force) return; last = k; fit(Math.max(240, w), Math.max(240, h), { big, wide });
  };
  T.size = () => size(true); const ro = new ResizeObserver(() => size()); ro.observe(box); ro.observe(top); ro.observe(side); const rs = () => size(); addEventListener('resize', rs);
  const set = v => { if (big === v) return; big = v; root.classList.toggle('tg-full', v); R.classList.toggle('tg-lock', v); if (T.keys) T.keys(); size(true); if (!v) root.scrollIntoView({ block: 'center', behavior: 'instant' }); }, pop = () => { if (big) set(false); }; addEventListener('popstate', pop);
  T.toggle = () => { if (big) history.back(); else { history.pushState({ tg: 1 }, ''); set(true); } }; // the Back button of a phone leaves the whole screen, not the page
  /** The buttons below the table: [picture, word, what it does, { off, on, go }]. Sound and whole screen are always the last two. */
  T.buttons = list => { const make = ([i, w, f, o = {}]) => { const b = el('button', { type: 'button', class: 'tgb' + (o.go ? ' go' : ''), onclick: f }, icon(i), el('span', {}, w)); if (o.off) b.disabled = true; if (o.on !== undefined) b.setAttribute('aria-pressed', o.on); if (o.id) b.dataset.b = o.id; return b; }; T.keys = () => { const on = store.get('sound', true), had = bar.contains(D.activeElement) && D.activeElement.dataset.n; const all = [...list, [on ? 'loud' : 'hush', on ? 'Sound' : 'Silent', () => { store.set('sound', !on); T.keys(); if (!on) sound('good'); }], [big ? 'small' : 'big', big ? 'Smaller' : 'Larger', T.toggle]].map(make); all.forEach((b, i) => { b.dataset.n = String(i + 1); }); bar.style.setProperty('--n', all.length); bar.style.setProperty('--m', all.length === 4 ? 2 : 3); bar.replaceChildren(...all); if (had) bar.children[had - 1]?.focus({ preventScroll: true }); }; T.keys(); };
  T.dispose = () => { ro.disconnect(); removeEventListener('resize', rs); removeEventListener('popstate', pop); R.classList.remove('tg-lock'); clear(); };
  requestAnimationFrame(() => size(true)); return T;
}

/* ---- questions and results ---- */
/** A small window. groups: [{ key, label, options: [[value, word, small print]], value, when }]; actions: [[word, what it does, main]]. */
/** Takes a window away, but not the note at the foot of the page, if that is showing in it. */
const away = d => { const t = D.querySelector('#toast'); if (d.contains(t)) D.body.append(t); if (d.open) d.close?.(); d.remove(); };
export const clear = () => D.querySelectorAll('dialog.tg-ask').forEach(away);
export function ask({ title, text = '', groups = [], actions = [], close = true, picture = '' }) {
  clear(); const v = Object.fromEntries(groups.map(g => [g.key, g.value])), d = el('dialog', { class: 'tg-ask', 'aria-label': title }), body = el('div', { class: 'tg-in' });
  const parts = groups.map(g => { const row = el('div', { class: 'tg-opt' + (g.options.some(o => o[2]) ? ' two' : ''), role: 'group', 'aria-label': g.label }, ...g.options.map(([val, word, small]) => el('button', { type: 'button', 'data-v': String(val), onclick: () => { v[g.key] = val; paint(); } }, el('b', {}, word), small ? el('small', {}, small) : ''))); return [g, el('div', { class: 'tg-g' }, el('h3', {}, g.label), row)]; });
  const paint = () => { for (const [g, e] of parts) { e.hidden = g.when ? !g.when(v) : false; for (const b of e.querySelectorAll('button')) b.setAttribute('aria-pressed', String(v[g.key]) === b.dataset.v); } };
  const shut = () => away(d); body.append(...(picture ? [el('img', { src: picture, alt: '', width: '120', height: '120' })] : []), el('h2', {}, title), ...(text ? [el('p', {}, text)] : []), ...parts.map(p => p[1]), el('div', { class: 'tg-go' }, ...actions.map(([word, f, main]) => el('button', { type: 'button', class: main ? 'btn go' : 'btn', onclick: () => { if (f?.(v) !== false) shut(); } }, word))));
  if (close) body.append(el('button', { type: 'button', class: 'tg-cl', 'aria-label': 'Close', onclick: shut }, '×')); d.append(body); d.addEventListener('click', e => { if (e.target === d && close) shut(); }); d.addEventListener('cancel', e => { e.preventDefault(); if (close) shut(); }); paint(); D.body.append(d); d.showModal ? d.showModal() : d.setAttribute('open', ''); d.querySelector('.btn.go')?.focus({ preventScroll: true }); return shut;
}
/** Glass marbles rain down over a win. */
export function rain() { if (still()) return; const m = ['world', 'politics', 'business', 'science', 'environment', 'health', 'culture', 'mondo'], w = el('div', { class: 'tg-rain', 'aria-hidden': 'true' }); for (let i = 0; i < 26; i++) { const e = el('img', { src: file(`assets/3d/m-${m[i % 8]}.webp`), alt: '' }); e.style.cssText = `left:${(i * 37 + Math.random() * 20) % 100}%;width:${22 + Math.random() * 34}px;animation-delay:${(Math.random() * 1.1).toFixed(2)}s;animation-duration:${(1.7 + Math.random() * 1.5).toFixed(2)}s`; w.append(e); } (D.querySelector('dialog[open].tg-ask') || D.body).append(w); setTimeout(() => w.remove(), 4600); }
/** Counts a game: won, lost or drawn, for this kind of game. Gives [played, won] back. */
export function count(id, key, won) { const all = store.get('tg.' + id, {}), s = all[key] || [0, 0]; s[0]++; if (won) s[1]++; all[key] = s; store.set('tg.' + id, all); return s; }
export const record = (id, key) => store.get('tg.' + id, {})[key] || [0, 0];
/** The end of a game: what happened, and what now. */
export function result(T, { title, text, win = false, brag = '', mark = '', path, again, more = [] }) { sound(win ? 'win' : 'lose'); if (win && mark) finish(T.id, mark); setTimeout(() => { ask({ title, text, picture: win ? file(`assets/3d/i-${T.id}.webp`) : '', actions: [[more.length ? more[0][0] : 'Play again', more.length ? more[0][1] : again, true], ...more.slice(1), ...(brag ? [['Share', () => { share(brag, path || `/games/${T.id}/`); return false; }]] : [])] }); if (win) rain(); }, still() ? 100 : 650); }
export const time = ms => { const s = Math.floor(ms / 1e3); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** Keeps count of the time while the page is in front. */
export function watch(on) { let t = Date.now(); const i = setInterval(() => { const n = Date.now(); if (!D.hidden && n - t < 2500) on(n - t); t = n; }, 500); return () => clearInterval(i); }
/** The computer player works beside the page, so that nothing stutters while it thinks; in old browsers it works in the page. */
let mind = null, asked = 0; const open = new Map();
export function brain(job) {
  const slow = () => new Promise(r => setTimeout(() => import('./brain.js').then(m => r(m.answer(job))), 30)); if (mind === false) return slow();
  try { mind ||= Object.assign(new Worker(new URL('./brain.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module' }), { onmessage: e => { const p = open.get(e.data.id); open.delete(e.data.id); p?.yes(e.data.out); }, onerror: () => { mind = false; for (const p of open.values()) p.no(); open.clear(); } }); } catch { mind = false; return slow(); }
  return new Promise((yes, no) => { const id = ++asked; open.set(id, { yes, no }); mind.postMessage({ id, job }); }).catch(slow);
}
export { el, store, share, announce, finish, file };

// The bell: a short notification when a new piece is out, also when the site is closed. The browser asks the reader once, the web host keeps the list
// and sends (deploy/push.php), and sw.js shows what arrives. This file is the bell itself, the window behind it, and the invitation on a first visit.
import { D, $, $$, el, store, link, file, announce, copy } from '../core.js';
const R = D.documentElement, AT = R.dataset.push, BASE = R.dataset.base || '', UA = navigator.userAgent, fits = q => matchMedia(q).matches, DAY = 864e5;
const pad = /iPad/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), apple = pad || /iPhone|iPod/.test(UA), app = navigator.standalone === true || fits('(display-mode: standalone)'), device = pad ? 'iPad' : 'iPhone';
const inside = /FBAN|FBAV|FB_IAB|Instagram|Snapchat|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Pinterest|Twitter|Line\/|; wv\)/.test(UA), able = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const KINDS = [['all', 'Everything new', 'every piece by Mondovelle'], ['haiti', 'News from Haiti', 'only pieces about Haiti'], ['breaking', 'Breaking news', 'only large events, as they happen']];

/** on, off or blocked; or why it cannot work here: phone (an iPhone shows notifications only from websites on its Home Screen), inside (the browser inside another app), none. */
export const state = () => !able ? inside ? 'inside' : apple && !app ? 'phone' : 'none' : Notification.permission === 'denied' ? 'blocked' : Notification.permission === 'granted' && store.get('bell')?.on ? 'on' : 'off';

/* ---- the browser's mailbox, and the host that has to know it ---- */
const bytes = k => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const tell = async (what, box, more = {}) => { const { endpoint, keys } = box.toJSON(), s = btoa(JSON.stringify({ e: endpoint, p: keys.p256dh, a: keys.auth, ...more })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return (await fetch(AT, { method: 'POST', body: new URLSearchParams({ do: what, s }) })).json(); };
const worker = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(no, 15e3, new Error('no service worker')))]);
async function mailbox() {
  const { on, key } = await (await fetch(AT, { cache: 'no-store' })).json(); if (!on) throw new Error('off'); const w = await worker(), how = { userVisibleOnly: true, applicationServerKey: bytes(key) };
  try { return await w.pushManager.subscribe(how); } catch (e) { const old = await w.pushManager.getSubscription(); if (!old) throw Object.assign(e, { box: true }); await old.unsubscribe(); return w.pushManager.subscribe(how); } // one that was made for another key
}
let busy = '', trouble = ''; // ask: the browser is waiting for the reader's answer; work: the rest
async function turnOn(kind = 'all') {
  if (busy) return; trouble = ''; busy = 'ask'; const asked = Notification.requestPermission(); paint(); // the browser asks only right after a tap, so nothing may come before its question
  try {
    if (await asked !== 'granted') { if (Notification.permission === 'denied') hide(false); return; }
    busy = 'work'; paint(); const box = await mailbox(), r = await tell('on', box, { c: kind }); if (!r.ok) { await box.unsubscribe().catch(() => {}); throw Object.assign(new Error(r.no), { box: r.no === 'box' }); }
    store.set('bell', { on: true, c: r.c || kind, e: box.endpoint, at: Date.now() }); hide(false); if (win?.open) win.close(); announce(r.first ? 'Notifications are on. The first one is on its way.' : 'Notifications are on.');
  } catch (e) { trouble = e.box ? 'This browser did not let us set it up. Please try another one, such as Chrome, Edge or Firefox.' : 'That did not work just now. Please try again in a few minutes.'; if (!win?.open) announce(trouble); } finally { busy = ''; paint(); }
}
async function turnOff() { try { const box = await (await worker()).pushManager.getSubscription(); if (box) { await tell('off', box).catch(() => {}); await box.unsubscribe(); } } catch { /* it is off here in any case */ } store.set('bell', { on: false }); win?.close(); paint(); announce('Notifications are off.'); }
async function choose(kind) { const b = store.get('bell'); store.set('bell', { ...b, c: kind }); try { const box = await (await worker()).pushManager.getSubscription(), r = await tell('set', box, { c: kind }); if (!r.ok) throw 0; announce('Saved'); } catch { store.set('bell', b); paint(); announce('That did not work just now. Please try again.'); } }
/** Once a week, and whenever the mailbox has moved: does the host still have this reader on its list? */
async function check() {
  if (!able || Notification.permission !== 'granted') return; const b = store.get('bell'); if (b && !b.on) return; let box = await (await worker()).pushManager.getSubscription(); if (!b && !box) return;
  if (b && box?.endpoint === b.e && Date.now() - (b.at || 0) < 7 * DAY) return; box ||= await mailbox(); let r = !b || b.e === box.endpoint ? await tell('see', box) : await tell('on', box, { c: b.c, o: b.e }); if (r.no === 'gone' && b) r = await tell('on', box, { c: b.c });
  if (r.ok) store.set('bell', { on: true, c: r.c || 'all', e: box.endpoint, at: Date.now() }); paint();
}

/* ---- the window behind the bell ---- */
const p = (...k) => el('p', {}, ...k), fine = (...k) => el('p', { class: 'bl-fine' }, ...k), use = n => { const s = D.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = D.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + n); s.append(u); return s; };
const gel = (text, f, off = false) => el('button', { type: 'button', class: 'gel', onclick: f, disabled: off }, el('span', {}, text)), bell = px => el('img', { src: file('assets/3d/i-bell.webp'), width: String(px), height: String(px), alt: '' });
const subjects = (now, f) => el('fieldset', { class: 'bl-kinds' }, el('legend', { class: 'vh' }, 'What would you like to hear about?'), ...KINDS.map(([k, name, what]) => el('label', {}, el('input', { type: 'radio', name: 'kind', value: k, checked: k === now, onchange: () => f(k) }), el('span', {}, el('b', {}, name), what))));
let win = null, kind = 'all'; // while it is busy the window, the card and the button below an article say what is going on: the browser's own question can be small and easy to miss
const ALLOW = ['Now tap Allow', 'Your browser is asking whether it may show notifications from Mondovelle.'], SETUP = ['One moment…', 'Your notifications are being set up.'], says = () => busy === 'ask' ? ALLOW : SETUP;
function draw() {
  const s = state(), privacy = el('a', { href: link('/privacy/') + '#notifications' }, 'Privacy'), follow = R.dataset.fb ? fine('Or ', el('a', { href: R.dataset.fb, target: '_blank', rel: 'noopener' }, 'follow Mondovelle on Facebook'), '.') : null, [title, ...rest] = {
    off: () => [busy ? says()[0] : 'New pieces, straight to you', p(busy ? says()[1] : 'A short notification as soon as something new is out, also when the site is closed. A few a day at most.'), subjects(kind, k => { kind = k; }), gel(!busy ? 'Turn on notifications' : busy === 'ask' ? 'Waiting for your answer…' : says()[0], () => turnOn(kind), !!busy), trouble ? el('p', { class: 'err', role: 'alert' }, trouble) : null, fine('No email address and no account. You can turn it off here at any time. ', privacy)],
    on: () => ['Notifications are on', p('You hear from us when something new is out. What would you like to hear about?'), subjects(store.get('bell').c, choose), el('button', { type: 'button', class: 'bl-plain', onclick: turnOff }, 'Turn notifications off'), fine(privacy)],
    blocked: () => ['Your browser blocks notifications', apple ? p(`Open the Settings of your ${device}, tap Notifications, then Mondovelle, and allow them. Then come back to the bell.`) : p('It was told not to show any from this site. To change that, tap the small icon beside the address of this page, open the permissions and allow notifications. Then come back to the bell.'), fine('In a private window they stay blocked.')],
    phone: () => [`Three steps on an ${device}`, p(`Apple shows notifications only from websites that are on the Home Screen of the ${device}.`), el('ol', { class: 'bl-steps' }, el('li', {}, el('span', {}, 'Tap ', el('b', {}, 'Share'), ' ', use('share'), '. If you do not see it, tap the three dots first.')), el('li', {}, el('span', {}, 'Choose ', el('b', {}, 'Add to Home Screen'), ', then ', el('b', {}, 'Add'), '.')), el('li', {}, el('span', {}, 'Open Mondovelle from the Home Screen and tap the ', el('b', {}, 'bell'), ' there.'))), fine('This needs iOS 16.4 or newer.')],
    inside: () => ['Open this page in your browser', p('You are in the browser of another app, such as Facebook, and it cannot show notifications.'), el('ol', { class: 'bl-steps' }, el('li', {}, el('span', {}, 'Tap the ', el('b', {}, 'three dots'), ' in the corner of the screen.')), el('li', {}, el('span', {}, 'Choose ', el('b', {}, 'Open in browser'), apple ? ' or Open in Safari.' : ' or Open in Chrome.')), el('li', {}, el('span', {}, 'Tap the ', el('b', {}, 'bell'), ' there.'))), gel('Copy the link', () => copy(location.origin + location.pathname, 'Link copied')), follow],
    none: () => ['Not possible in this browser', p('This browser cannot show notifications from websites. Chrome, Edge, Firefox, Opera and Samsung Internet can.'), follow]
  }[s]();
  const t = $('#toast'), said = win.contains(t); win.replaceChildren(el('button', { type: 'button', class: 'ib bl-x', 'aria-label': 'Close', onclick: () => win.close() }, use('x')), bell(96), el('h2', { id: 'ndh' }, title), ...rest.filter(Boolean), ...(said ? [t] : []));
}
export function open() { if (!win) { win = el('dialog', { class: 'bl-win', 'aria-labelledby': 'ndh' }); win.addEventListener('click', e => { if (e.target === win) win.close(); }); win.addEventListener('close', () => { const t = $('#toast'); if (win.contains(t)) D.body.append(t); }); D.body.append(win); } trouble = ''; hide(false); draw(); if (!win.open) win.showModal(); }
/** A tap on the bell opens the window; the button below an article asks at once. */
export function tap(b) { if (b.dataset.bell === 'next' && state() === 'off') turnOn(); else open(); }
function paint() { const s = state(); R.dataset.ring = s; $('#bell')?.setAttribute('aria-pressed', String(s === 'on')); if (win?.open) draw();
  for (const x of [card?.querySelector('b'), card?.querySelector('p'), ...$$('[data-bell=next] span')].filter(Boolean)) { x.dataset.was ||= x.textContent; x.textContent = !busy ? x.dataset.was : x.tagName === 'P' ? says()[1] : x.tagName === 'SPAN' && busy === 'ask' ? 'Your browser is asking: tap Allow' : says()[0]; }
  const go = card?.querySelector('.gel'); if (go) go.disabled = !!busy; }

/* ---- the invitation: once per visit, until the reader has said yes or no ---- */
let card = null;
function hide(no = true) { if (no) { const a = store.get('bellask', {}), n = (a.no || 0) + 1; store.set('bellask', { ...a, no: n, until: Date.now() + (n < 3 ? [30, 120][n - 1] * DAY : 1e13) }); } if (!card) return; const c = card; card = null; c.classList.remove('bl-up'); setTimeout(() => c.remove(), 400); }
function invite() {
  const s = state(), a = store.get('bellask', {}), here = location.pathname.slice(BASE.length); if (!/^(off|phone)$/.test(s) || Date.now() < (a.until || 0) || (a.n || 0) > 7 || Date.now() - (a.at || 0) < 18e5 || /^\/(games\/.|period|privacy|terms)/.test(here)) return; // not on top of a game, and not where it is about something private
  const t0 = Date.now(), body = $('.rbody'), far = () => scrollY > innerHeight * .5 || body.scrollTop > innerHeight * .5, calm = () => !D.hidden && !win?.open && !$$('dialog[open]').some(d => d.id !== 'reader') && !/INPUT|TEXTAREA|SELECT/.test(D.activeElement?.tagName || '');
  const wait = setInterval(() => { if (state() !== s) { clearInterval(wait); return; } const t = Date.now() - t0; if (t < 4e3 || (t < 14e3 && !far()) || !calm()) return; clearInterval(wait); show(s, a); }, 700);
}
function show(s, a) {
  store.set('bellask', { ...a, n: (a.n || 0) + 1, at: Date.now() }); const go = s === 'off' ? ['Notify me', () => turnOn()] : ['Show me how', () => open()], reader = $('#reader');
  card = el('aside', { class: 'bl-card', 'aria-label': 'Notifications' }, bell(76), el('div', {}, el('b', {}, 'Know when a new piece is out'), s === 'off' ? p('Get a short notification, also when the site is closed. No email address needed.') : p(`Put Mondovelle on the Home Screen of your ${device}, and it can send you a notification.`)), el('div', { class: 'bl-acts' }, el('button', { type: 'button', class: 'gel sm', onclick: go[1] }, go[0]), el('button', { type: 'button', class: 'bl-plain', onclick: () => hide() }, 'Not now')));
  const place = () => { if (card) (reader.open ? reader : D.body).append(card); }; place(); new MutationObserver(place).observe(reader, { attributeFilter: ['open'] }); requestAnimationFrame(() => requestAnimationFrame(() => card?.classList.add('bl-up'))); // a story lies above the page, and the card has to lie above both
}

export function start() { paint(); check().catch(() => {}); invite(); }

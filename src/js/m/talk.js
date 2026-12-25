// Comments under our own articles. They live on the web host (deploy/comments.php) and appear here as plain text, never as code.
import { $, $$, el, store, talk, tell, link } from '../core.js';
const EN = {
  tag: 'en', head: n => n ? `${n.toLocaleString('en-US')} comment${n === 1 ? '' : 's'}` : 'Comments', none: 'Nobody has written yet. What do you think?',
  name: 'Your name', text: 'Your comment', send: 'Send comment', busy: 'Sending…', left: n => `${n.toLocaleString('en-US')} characters left`, now: 'just now', more: 'Show more comments',
  rules: ['We read every comment before it appears. ', 'The rules', 'Your comment appears at once. '], online: 'Thank you. Your comment is online.', thanks: 'Thank you. Your comment appears here as soon as it is approved.', wait: 'Waiting for approval. For now, only you see it.',
  no: { name: 'Please enter a name of 2 to 40 letters.', empty: 'Please write your comment first.', long: 'This comment is too long. It can have up to 2,000 characters.', links: 'Please leave out web addresses, email addresses and phone numbers.', words: 'Please say it without insults.', twice: 'This comment has been sent already.', often: 'You have sent several comments in a short time. Please try again later.', full: 'Very many comments are coming in at the moment. Please try again later.' },
  other: 'Your comment could not be sent. Please try again in a moment.'
};
const FR = {
  tag: 'fr', head: n => n ? `${n.toLocaleString('fr-FR')} commentaire${n === 1 ? '' : 's'}` : 'Commentaires', none: 'Personne n’a encore écrit. Qu’en pensez-vous ?',
  name: 'Votre nom', text: 'Votre commentaire', send: 'Envoyer', busy: 'Envoi en cours…', left: n => `${n.toLocaleString('fr-FR')} caractères restants`, now: 'à l’instant', more: 'Afficher plus de commentaires',
  rules: ['Nous lisons chaque commentaire avant sa parution. ', 'Les règles (en anglais)', 'Votre commentaire paraît aussitôt. '], online: 'Merci. Votre commentaire est en ligne.', thanks: 'Merci. Votre commentaire paraîtra ici dès qu’il sera approuvé.', wait: 'En attente d’approbation. Pour l’instant, vous seul le voyez.',
  no: { name: 'Indiquez un nom de 2 à 40 lettres.', empty: 'Écrivez d’abord votre commentaire.', long: 'Ce commentaire est trop long. Il peut compter jusqu’à 2 000 caractères.', links: 'N’indiquez ni adresse web, ni adresse électronique, ni numéro de téléphone.', words: 'Dites-le sans insultes, s’il vous plaît.', twice: 'Ce commentaire a déjà été envoyé.', often: 'Vous avez envoyé plusieurs commentaires en peu de temps. Réessayez plus tard.', full: 'De très nombreux commentaires arrivent en ce moment. Réessayez plus tard.' },
  other: 'Votre commentaire n’a pas pu être envoyé. Réessayez dans un instant.'
};
const MOST = 2000, STEP = 20, drafts = {}; // what someone has typed stays while the page is open, even if the article is closed in between

/** "3 hours ago" for a month, then the date. */
function ago(t, W) {
  const s = Date.now() / 1000 - t; if (s < 60) return W.now; if (s > 30 * 86400) return new Date(t * 1000).toLocaleDateString(W.tag, { year: 'numeric', month: 'long', day: 'numeric' });
  const [n, u] = s < 3600 ? [s / 60, 'minute'] : s < 86400 ? [s / 3600, 'hour'] : [s / 86400, 'day']; return new Intl.RelativeTimeFormat(W.tag, { numeric: 'auto' }).format(-Math.floor(n), u);
}

export default function (box, p) { start(box, p); } // the rest of the page does not wait for it

async function start(box, { id, fr }) {
  const W = fr ? FR : EN, root = box.closest('.rbody') || $('#page'), mine = () => store.get('talk', []).filter(x => x && x.of === id), keep = l => store.set('talk', [...store.get('talk', []).filter(x => x && x.of !== id), ...l].slice(-40));
  let list = [], key = '', at = 0, total = 0, shown = STEP, busy = false, free = false;
  const load = async () => {
    const r = await talk(root, { of: id, mine: mine().map(x => x.i).join() }); if (!r?.k) return false;
    list = r.l; key = r.k; at = Date.now(); total = r.n; free = !!r.free; if (mine().length) keep(mine().filter(x => r.w?.includes(x.i))); return true; // of this reader's own comments, those that still wait
  };
  if (!await load()) return;

  const face = n => { const i = [...n].reduce((a, c) => a + c.codePointAt(0), 0) % 7; return el('i', { class: `tv t${i}`, 'aria-hidden': 'true' }, [...n.matchAll(/\p{L}/gu)][0]?.[0].toLocaleUpperCase(W.tag) || '?'); };
  const one = (x, wait) => el('li', wait ? { class: 'wait' } : {}, face(x.n), el('div', {}, el('p', { class: 'tn' }, el('b', {}, x.n), ' ', el('time', { datetime: new Date(x.t * 1000).toISOString().replace('T', ' ') }, ago(x.t, W))), el('p', { class: 'tt' }, x.x), wait ? el('p', { class: 'tw' }, W.wait) : null));
  const head = el('h2', {}), all = el('ol', { class: 'tl' }), more = el('button', { type: 'button', class: 'btn', onclick: () => { const n = all.children.length; shown += STEP; draw(); all.children[n]?.setAttribute('tabindex', '-1'); all.children[n]?.focus({ preventScroll: true }); } }, W.more);
  const draw = () => { const own = mine().reverse(); head.textContent = W.head(total); all.replaceChildren(...own.map(x => one(x, true)), ...list.slice(0, shown).map(x => one(x))); all.hidden = !all.children.length; more.hidden = list.length <= shown; lead.hidden = !all.hidden; };

  const lead = el('p', { class: 'tq' }, W.none), name = el('input', { name: 'name', type: 'text', autocomplete: 'nickname', maxLength: 40, required: true, value: store.get('talkname', '') }), text = el('textarea', { name: 'text', rows: 3, maxLength: MOST, required: true }), trap = el('input', { name: 'subject', type: 'text', tabIndex: -1, autocomplete: 'off' });
  const left = el('small', { hidden: true }), note = el('p', { class: 'tm', role: 'status' }), go = el('button', { class: 'btn go' }, W.send);
  const form = el('form', { class: 'tf', noValidate: true }, el('label', { class: 'fl' }, el('span', {}, W.text), text), el('label', { class: 'fl' }, el('span', {}, W.name), name), el('label', { class: 'vh', 'aria-hidden': 'true' }, 'Leave this field empty', trap), el('div', { class: 'tg' }, go, left), note, el('p', { class: 'tr' }, W.rules[free ? 2 : 0], el('a', { href: link('/terms/') + '#comments' }, W.rules[1]), '.'));
  const grow = () => { drafts[id] = text.value; text.style.height = 'auto'; if (text.scrollHeight) text.style.height = Math.min(text.scrollHeight + 2, 420) + 'px'; const n = MOST - text.value.length; left.hidden = n > 300; left.textContent = W.left(n); };
  const report = (msg, bad, field) => { note.textContent = msg; note.classList.toggle('no', !!bad); for (const f of [name, text]) f === field ? f.setAttribute('aria-invalid', 'true') : f.removeAttribute('aria-invalid'); field?.focus(); };
  text.value = drafts[id] || ''; text.oninput = grow; name.oninput = () => name.removeAttribute('aria-invalid');
  const send = async () => { const early = 3600 - (Date.now() - at); if (early > 0) await new Promise(r => setTimeout(r, early)); try { return await tell({ say: id, name: name.value, text: text.value, subject: trap.value, k: key }); } catch { return {}; } };
  form.onsubmit = async e => {
    e.preventDefault(); if (busy) return; if (text.value.trim().length < 2) return report(W.no.empty, true, text); if (name.value.trim().length < 2) return report(W.no.name, true, name);
    busy = true; go.disabled = true; go.textContent = W.busy; report('');
    let r = await send(); if (r.no === 'old' && await load()) r = await send(); // the page was open since yesterday
    busy = false; go.disabled = false; go.textContent = W.send;
    if (!r.ok) return report(W.no[r.no] || W.other, true, { name, links: text, words: text, empty: text, long: text, twice: text }[r.no]);
    const x = { i: r.ok, n: r.n, x: r.x, t: r.t }; store.set('talkname', r.n); text.value = ''; grow();
    if (!r.on) keep([...mine(), { ...x, of: id }]); else if (!await load()) { list = [x, ...list]; total++; } // online: show what everyone sees now
    draw(); report(r.on ? W.online : W.thanks);
  };

  box.replaceChildren(head, lead, form, all, more); draw(); box.hidden = false; grow();
  for (const a of $$('a.cm', root)) a.onclick = e => { e.preventDefault(); box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); text.focus({ preventScroll: true }); };
  if (location.hash === '#comments' && root.id === 'page') box.scrollIntoView();
}

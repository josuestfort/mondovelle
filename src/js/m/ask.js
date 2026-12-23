import { $, $$, D, el, data, home, link, PREVIEW } from '../core.js'; import { ask } from '../lib/ask.js';
export default async function (box) {
  const inp = $('#ask', box), pop = $('#askpop', box), out = $('#askout', box), hits = $('#hits', box), idea = [$('.try', box), $('.chips', box)]; let D0 = { rates: null, pages: [], stories: [] };
  const show = r => { out.replaceChildren(); if (!r) return; const a = r.l ? el('a', { href: link(r.l), 'data-q': r.l.split('?')[1] || '' }, 'Open the full tool') : null; out.append(el('strong', {}, r.v), el('span', {}, r.s, a ? '. ' : '', a)); };
  const find = q => { const ws = q.toLowerCase().split(/\s+/).filter(w => w.length > 1 && !/^(the|of|in|to|and|for|on|is)$/.test(w)); if (!ws.length) return []; const score = t => { const l = ' ' + t.toLowerCase(); let n = 0; for (const w of ws) n += l.includes(' ' + w) ? 2 : l.includes(w) ? 1 : -1; return n; }; return [...D0.pages.map(([t, p, a]) => ({ t, p, k: 'On this site', n: Math.max(score(t), a ? score(t + ' ' + a) : -9) + .5 })), ...D0.stories.map(([t, p, s]) => ({ t, p, k: s, n: score(t), x: 1 }))].filter(o => o.n > ws.length * .6).sort((a, b) => b.n - a.n).slice(0, 7); };
  const run = () => {
    const q = inp.value.trim(), r = q ? ask(q, { home: home(), rates: D0.rates }) : null, list = r || !q ? [] : find(q); show(r); if (!r && q.length > 2 && !list.length) out.append(el('span', {}, 'Nothing for that yet. Try a sum, a date, a city’s time, or a word from the news.'));
    hits.hidden = !list.length; hits.replaceChildren(...list.map(o => el('li', {}, el('a', { href: link(o.p), ...(o.x ? { 'data-read': '' } : {}) }, o.t, el('span', {}, o.k))))); idea.forEach(e => { e.hidden = !!q; });
  };
  const open = () => { pop.hidden = false; data().then(d => { D0 = d; run(); }); }, shut = () => { pop.hidden = true; };
  inp.addEventListener('focus', open); inp.addEventListener('input', () => { pop.hidden = false; run(); });
  $('form', box).addEventListener('submit', e => { e.preventDefault(); run(); if (!hits.hidden) $('a', hits)?.click(); else inp.blur(); });
  for (const b of $$('.chips button', box)) b.onclick = async () => { inp.value = b.textContent; D0 = await data(); run(); };
  D.addEventListener('pointerdown', e => { if (!box.contains(e.target)) shut(); }); box.addEventListener('keydown', e => { if (e.key === 'Escape') { shut(); inp.blur(); } }); box.addEventListener('focusout', e => { if (e.relatedTarget && !box.contains(e.relatedTarget)) shut(); });
  hits.addEventListener('click', e => { if (e.target.closest('a')) shut(); }); out.addEventListener('click', e => { if (e.target.closest('a')) shut(); });
  const q = new URLSearchParams(PREVIEW ? '' : location.search).get('q'); if (q) { inp.value = q; open(); }
}

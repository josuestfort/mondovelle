// /haiti/: the news about Haiti, newest first, and a page for every month, so that each post stays within reach.
import { esc } from '../html.mjs'; import { SECTIONS } from '../edition.mjs'; import * as A from '../../src/js/lib/almanac.js';
const of = S => S.ed.own.filter(s => s.topic === 'haiti'), INTRO = 'Politics, security, the economy, farming, culture and daily life in Haiti. A new post most days, each with links to its sources.';
/** What lists by day need: the New York day and month of a post, the name of a day, and one block for each day. */
const calendar = S => {
  const { ed, cfg } = S, at = t => { const p = A.partsIn(t, cfg.timezone); return { ...p, day: A.ymd(p.y, p.m, p.d), month: `${p.y}-${String(p.m).padStart(2, '0')}` }; };
  const name = d => { const n = A.daysBetween(d, ed.T), q = A.un(d), date = `${A.MONTHS[q.m - 1]} ${q.d}`; return n <= 0 ? `Today, ${date}` : n === 1 ? `Yesterday, ${date}` : `${A.WEEKDAYS[q.w]}, ${date}`; };
  const byDay = (list, row) => { const days = new Map(); for (const s of list) { const d = at(s.t).day; days.has(d) ? days.get(d).push(s) : days.set(d, [s]); } return [...days].map(([d, l]) => `<h3 class="hday">${name(d)}</h3>${row(l)}`).join(''); };
  return { at, byDay, monthName: m => `${A.MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}` };
};
export function haiti(S) {
  const L = of(S); if (!L.length) return; const { ed, cfg, u } = S, seen = new Set(), { at, byDay, monthName } = calendar(S);
  const months = [...new Set(L.map(s => at(s.t).month))], note = `<p class="fine">Each post links to the reports that it is based on. <a href="${u('/about/#haiti')}">About our news from Haiti</a></p>`;
  const older = `<nav class="months" aria-label="Earlier news about Haiti">${months.map((m, i) => `<a class="gel sm" href="${u(`/haiti/${m}/`)}">${i ? '' : 'All of '}${monthName(m)}</a>`).join('')}</nav>`;
  S.page({ path: '/haiti/', title: 'Haiti news today', desc: INTRO, crumbs: [['/haiti/', 'Haiti']], ads: true, mod: L[0].t,
    body: `<header class="head wrap has sechead">${S.icon('m-mondo', 104, 'i3 bigm')}<div><h1>Haiti news</h1><p>${INTRO}</p></div></header><div class="wrap arts">${ed.gourde?.length ? `<p class="rate"><span>Dollar to gourde today</span><a href="${u('/currency/usd-to-htg/')}">1 USD = ${ed.gourde.at(-1)[1].toFixed(2)} HTG</a></p>` : ''}<section class="feat"><h2 class="vh">Newest posts</h2>${S.card(L[0], { seen, cls: 'hero', sizes: '(min-width:1100px) 820px, 92vw' })}<div class="four4">${L.slice(1, 9).map(s => S.card(s, { seen, sizes: '(min-width:900px) 390px, 46vw' })).join('')}</div></section>${L.length > 9 ? `<section class="hold"><h2>Earlier</h2>${byDay(L.slice(9, 45), l => `<div class="rows">${l.map(s => S.row(s, { seen, kick: true })).join('')}</div>`)}</section>` : ''}${S.ad('article')}${older}${note}</div>` });
  for (const m of months) { const l = L.filter(s => at(s.t).month === m), title = `Haiti news, ${monthName(m)}`;
    S.page({ path: `/haiti/${m}/`, title, desc: `Every post about Haiti on ${cfg.name} in ${monthName(m)}, day by day, on politics, the economy, farming, culture and more.`, crumbs: [['/haiti/', 'Haiti'], [`/haiti/${m}/`, monthName(m)]], mod: l[0].t, body: `${S.head(title)}<div class="wrap hold">${byDay(l, d => `<ul class="hl">${d.map(s => `<li><a href="${u(s.path)}" data-read>${esc(s.title)}</a><span>${s.label ? `${esc(s.label)}, ` : ''}${S.clock(s.t)}</span></li>`).join('')}</ul>`)}${months.length > 1 ? older : ''}${note}</div>` }); }
}
/** /news/: the pieces of the news desk, day by day, and a page for every month. */
export function news(S) {
  const L = S.ed.own.filter(s => s.desk === 'news'); if (!L.length) return; const { cfg, u } = S, seen = new Set(), { at, byDay, monthName } = calendar(S), months = [...new Set(L.map(s => at(s.t).month))], order = Object.keys(SECTIONS), sort = l => [...l].sort((a, b) => order.indexOf(a.section) - order.indexOf(b.section));
  const intro = `The news of the day in seven short pieces, from World to Culture. Each one links to the reports it is based on.`, older = `<nav class="months" aria-label="Earlier news">${months.map((m, i) => `<a class="gel sm" href="${u(`/news/${m}/`)}">${i ? '' : 'All of '}${monthName(m)}</a>`).join('')}</nav>`, note = `<p class="fine"><a href="${u('/about/#news')}">How these pieces are made</a></p>`;
  S.page({ path: '/news/', title: 'News by day', desc: intro, crumbs: [['/news/', 'News by day']], ads: true, mod: L[0].t, body: `<header class="head wrap has sechead">${S.icon('m-mondo', 104, 'i3 bigm')}<div><h1>News by day</h1><p>${intro}</p></div></header><div class="wrap hold">${byDay(L.slice(0, 49), l => `<div class="rows">${sort(l).map(s => S.row(s, { seen, kick: true })).join('')}</div>`)}${S.ad('article')}${older}${note}</div>` });
  for (const m of months) { const l = L.filter(s => at(s.t).month === m), title = `News by day, ${monthName(m)}`;
    S.page({ path: `/news/${m}/`, title, desc: `Every piece that ${cfg.name} wrote in ${monthName(m)} about the news of the day, from politics and business to science, health and culture.`, crumbs: [['/news/', 'News by day'], [`/news/${m}/`, monthName(m)]], mod: l[0].t, body: `${S.head(title)}<div class="wrap hold">${byDay(l, d => `<ul class="hl">${sort(d).map(s => `<li><a href="${u(s.path)}" data-read>${esc(s.title)}</a><span>${esc(SECTIONS[s.section])}</span></li>`).join('')}</ul>`)}${months.length > 1 ? older : ''}${note}</div>` }); }
}
/** The row on the front page: the newest posts that no other place on the page shows. */
export const row = (S, list, seen) => list.length ? `<section class="wrap ours arts"><h2><a href="${S.u('/haiti/')}"><i class="mb m-mondo"></i>Haiti</a></h2>${list.length === 1 ? S.card(list[0], { seen, cls: 'hero', sizes: '(min-width:900px) 760px, 92vw' }) : `<div class="four4">${list.map(s => S.card(s, { seen, sizes: '(min-width:900px) 620px, 46vw' })).join('')}</div>`}</section>` : '';
export const latest = of;

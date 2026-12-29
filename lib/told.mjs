// What the bell may tell: our own pieces of the last two days, the most important one first. deploy/push.php remembers which of them it has told already.
import { trim } from './parse.mjs'; import { hotUntil } from './haiti.mjs';
export function told(S) {
  const { ed } = S, row = [ed.lead, ...ed.ranked], at = s => { const i = row.indexOf(s); return i < 0 ? 1e6 : i; };
  /** Breaking news, then what was written for the articles or as an explainer, then the post about Haiti, then the news of the day in the order of the front page. */
  const rank = s => S.until(s) ? 0 : !s.auto ? 1 : s.desk === 'haiti' ? 2 : 3, pic = s => { const p = s.pics?.[0]; return p ? '/' + (p.share?.f || p.v[960] || Object.values(p.v).at(-1)) : ''; };
  return [...ed.own, ...(S.explainers || [])].filter(s => s.id && s.t <= ed.now && ed.now - s.t < 48 * 36e5).sort((a, b) => rank(a) - rank(b) || at(a) - at(b) || b.t - a.t).slice(0, 40)
    .map(s => ({ // an explainer has a day but no hour, so it counts from the end of that day
      id: s.id, t: Math.floor((s.own ? s.t : Math.min(ed.now, s.t + 864e5)) / 1e3), title: s.title, text: trim(s.text || s.desc || '', 200), url: S.u(s.path), ...(S.until(s) ? { b: Math.floor(hotUntil(s) / 1e3) } : {}), ...(s.topic === 'haiti' ? { h: 1 } : {}), ...(pic(s) ? { pic: S.file(pic(s).slice(1)) } : {}) }));
}

import { $, today } from '../core.js'; import * as A from '../lib/almanac.js';
export default function (box, { id }) {
  const f = n => $(`[data-f=${n}]`, box); const run = () => { const T = today(), t = A.nextEvent(id, T), u = A.un(t), ms = new Date(u.y, u.m - 1, u.d).getTime() - Date.now(), n = A.daysBetween(T, t); f('n').textContent = n === 0 ? 'Today' : n.toLocaleString('en-US'); f('u').textContent = n === 0 ? '' : n === 1 ? 'day' : 'days'; f('t').textContent = n === 0 ? 'Enjoy it.' : `${Math.floor(ms / 864e5)} days, ${Math.floor(ms / 36e5) % 24} hours, ${Math.floor(ms / 6e4) % 60} minutes and ${Math.floor(ms / 1e3) % 60} seconds to midnight where you are`; };
  run(); const i = setInterval(run, 1000); return () => clearInterval(i);
}

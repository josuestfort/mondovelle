// Dollars, gourdes and Haitian dollars (five gourdes): type in one box and the other two follow.
import { $, data } from '../core.js';
export default async function (box, { rate }) {
  const f = n => $(`[data-f=${n}]`, box), per = { usd: () => rate, htg: () => 1, hd: () => 5 }, show = x => x.toLocaleString('en-US', { maximumFractionDigits: x < 1000 ? 2 : 0 }); let last = 'usd';
  const run = () => { const g = (parseFloat(f(last).value.replace(/[^\d.]/g, '')) || 0) * per[last](); for (const k in per) if (k !== last) f(k).value = show(g / per[k]()); };
  for (const k in per) { f(k).oninput = () => { last = k; run(); }; f(k).onfocus = () => f(k).select(); } run();
  const d = await data(); if (d.rates?.rates?.HTG && d.rates.rates.HTG !== rate) { rate = d.rates.rates.HTG; run(); }
}

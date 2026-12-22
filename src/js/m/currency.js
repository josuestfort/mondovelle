import { $, el, params, data } from '../core.js'; import { MONEY } from '../lib/ask.js'; import { fmt } from '../lib/units.js';
export default async function (box, props) {
  let R = { USD: 1, ...props.rates }; const f = n => $(`[data-f=${n}]`, box), q = params(), codes = Object.keys(MONEY).filter(c => R[c]).sort(), main = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'INR', 'MXN', 'BRL', 'KRW'];
  for (const s of [f('a'), f('b')]) s.replaceChildren(...codes.map(c => el('option', { value: c }, `${c}, ${MONEY[c]}`))); f('a').value = R[q.get('a')] ? q.get('a') : 'USD'; f('b').value = R[q.get('b')] ? q.get('b') : 'EUR'; if (q.get('v')) f('v').value = q.get('v');
  const m = (n, c) => n.toLocaleString('en-US', { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol', maximumFractionDigits: n >= 1000 && ['JPY', 'KRW', 'IDR', 'HUF', 'ISK'].includes(c) ? 0 : 2 });
  const run = () => { const x = parseFloat(f('v').value.replace(/,/g, '')) || 0, a = f('a').value, b = f('b').value; f('out').textContent = m(x / R[a] * R[b], b); f('rule').textContent = `1 ${a} = ${fmt(R[b] / R[a], 5)} ${b}. 1 ${b} = ${fmt(R[a] / R[b], 5)} ${a}.`; f('all').replaceChildren(...main.filter(c => c !== a).map(c => el('li', {}, el('button', { type: 'button', onclick: () => { f('b').value = c; run(); } }, el('b', {}, m(x / R[a] * R[c], c)), el('span', {}, MONEY[c]))))); };
  f('v').oninput = f('a').onchange = f('b').onchange = run; f('swap').onclick = () => { const a = f('a').value; f('a').value = f('b').value; f('b').value = a; run(); }; run();
  const d = await data(); if (d.rates?.rates) { R = { USD: 1, ...d.rates.rates }; f('date').textContent = new Date(d.rates.date + 'T12:00').toLocaleDateString('en-US', { dateStyle: 'long' }); run(); }
}

import { $, $$, el, params, copy } from '../core.js'; import { CATS, UNIT, PAIR, convert, fmt } from '../lib/units.js';
const small = n => Math.abs(n) > 0 && Math.abs(n) < 1e-3 ? n.toExponential(2).replace('e-', ' × 10^−').replace(/\^(.+)$/, (m, p) => [...p].map(c => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['−0123456789'.indexOf(c)]).join('')) : fmt(n, 5);
export default function (box, props) {
  const q = params(), f = n => $(`[data-f=${n}]`, box); let c = CATS[q.get('c')] ? q.get('c') : props.c, a = UNIT[q.get('a')]?.cat === c ? q.get('a') : props.a, b = UNIT[q.get('b')]?.cat === c ? q.get('b') : props.b; if (q.get('v')) f('v').value = q.get('v'); else if (props.v !== undefined) f('v').value = props.v;
  const fill = () => { for (const [s, v] of [[f('a'), a], [f('b'), b]]) { s.replaceChildren(...CATS[c].u.map(u => el('option', { value: u.id }, u.many[0].toUpperCase() + u.many.slice(1)))); s.value = v; } for (const t of $$('[data-c]', box)) t.setAttribute('aria-pressed', t.dataset.c === c); };
  const run = () => {
    const x = parseFloat(f('v').value.replace(/,/g, '').replace('−', '-')), ok = isFinite(x), r = ok ? convert(x, a, b) : NaN; f('out').textContent = ok ? fmt(r) : '–'; f('sym').textContent = UNIT[b].sym;
    f('rule').textContent = c === 'temperature' || c === 'fuel' ? '' : `1 ${UNIT[a].one} = ${fmt(convert(1, a, b))} ${UNIT[b].many}`;
    f('all').replaceChildren(...CATS[c].u.filter(u => u.id !== a).map(u => el('li', {}, el('button', { type: 'button', onclick: () => { b = u.id; f('b').value = b; run(); } }, el('b', {}, ok ? small(convert(x, a, u.id)) : '–'), el('span', {}, u.many)))));
  };
  f('v').oninput = run; f('a').onchange = e => { const o = a; a = e.target.value; if (a === b) { b = o; f('b').value = b; } run(); }; f('b').onchange = e => { const o = b; b = e.target.value; if (a === b) { a = o; f('a').value = a; } run(); };
  f('swap').onclick = () => { const x = parseFloat(f('v').value.replace(/,/g, '')); if (isFinite(x)) f('v').value = String(+convert(x, a, b).toPrecision(8)); [a, b] = [b, a]; f('a').value = a; f('b').value = b; run(); };
  f('copy').onclick = () => copy(`${f('v').value} ${UNIT[a].sym} = ${f('out').textContent} ${UNIT[b].sym}`);
  for (const t of $$('[data-c]', box)) t.onclick = () => { c = t.dataset.c; a = CATS[c].u.find(u => PAIR[u.id])?.id || CATS[c].u[0].id; if (c === 'length') a = 'in'; if (c === 'weight') a = 'lb'; if (c === 'volume') a = 'cup'; if (c === 'speed') a = 'mph'; b = PAIR[a]; fill(); run(); };
  fill(); run();
}

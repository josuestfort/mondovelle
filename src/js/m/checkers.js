import { Checkers, row, col, at } from '../lib/checkers.js'; import { duel } from '../lib/duel.js';
const i8 = s => row(s) * 8 + col(s), CODE = { 1: 'rm', 2: 'rk', '-1': 'wm', '-2': 'wk' }, WORD = { 1: 'red piece', 2: 'red king', '-1': 'white piece', '-2': 'white king' };
function create(s) {
  const g = new Checkers(s.rules), log = []; let L = null; const moves = () => L ||= g.moves(), path = m => m.p.map(i8), cells = () => { const o = Array(64).fill(''); g.b.forEach((p, k) => { if (p) o[i8(k)] = CODE[p]; }); return o; }, spot = i => at(i >> 3, i & 7), sq = k => `${'abcdefgh'[col(k)]}${8 - row(k)}`;
  return {
    turn: () => g.side > 0 ? 0 : 1, ways: () => moves().map(path), path, jumps: m => m.t.map(i8), cells, job: (level, ms) => ({ game: 'checkers', start: s.rules, moves: [...log], level, ms }),
    find: w => { const o = moves().filter(m => m.p.length === w.length && m.p.every((x, k) => i8(x) === w[k])); return o.slice(0, 1); },
    play(m) { const x = moves().find(y => y.p.join() === m.p.join() && y.t.join() === m.t.join()); if (!x) throw new Error('not legal'); const king = g.play(x); log.push(x); L = null; return { name: sq(x.p[0]) + (x.t.length ? '×' : '-') + sq(x.p[x.p.length - 1]), moved: [[i8(x.p[0]), i8(x.p[x.p.length - 1])]], noise: king ? 'good' : x.t.length ? 'take' : 'move' }; },
    undo() { g.undo(); log.pop(); L = null; return cells(); }, back: m => [[i8(m.p[m.p.length - 1]), i8(m.p[0])]], look: i => { const k = spot(i); return k < 0 ? 'light square' : `${sq(k)}${g.b[k] ? ', ' + WORD[g.b[k]] : ''}`; }, pack: m => 'm' + path(m).join('.'), unpack: t => t[0] === 'm' ? moves().find(m => path(m).join('.') === t.slice(1)) : undefined, tell: m => `${sq(m.p[0])} to ${m.p.slice(1).map(sq).join(', then ')}`, alarm: () => [],
    hint: t => moves()[0]?.t.length ? `${t.replace(/\.$/, '')}: you must take.`.replace(/^Your move.*:/, 'Your move:') : t,
    over() { const o = g.over(); if (!o) return null; if (o === 'none') return { text: g.count(g.side) ? `${g.side > 0 ? 'Red' : 'White'} cannot move any more.` : `All ${g.side > 0 ? 'red' : 'white'} pieces are off the board.`, winner: g.side > 0 ? 1 : 0 }; return { text: o === 'three' ? 'The same position has come up three times.' : 'Nobody has taken anything for a long time.', winner: -1 }; },
    lost(c) { const foe = c ? 1 : -1, n = 12 - g.count(foe), d = g.count(-foe) - g.count(foe); return { list: Array(n).fill(c ? 'rm' : 'wm'), more: Math.max(0, d) }; }
  };
}
export default box => duel(box, { id: 'checkers', name: 'Checkers', colors: [['w', 'Red'], ['b', 'White']], start: { rules: 'fly' }, v: 2, create, choose: L => L[0], groups: [{ key: 'rules', label: 'Which rules?', value: 'fly', options: [['fly', 'Standard', 'kings go any distance'], ['back', 'Backward jumps', 'for all pieces'], ['us', 'American', 'kings go one square']] }] });

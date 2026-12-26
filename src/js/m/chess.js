import { Chess, START, from, to, taken, becomes, kind, name } from '../lib/chess.js'; import { duel } from '../lib/duel.js'; import { ask } from '../lib/table.js';
const CODE = ['', 'wp', 'wn', 'wb', 'wr', 'wq', 'wk', '', '', 'bp', 'bn', 'bb', 'br', 'bq', 'bk'], WORD = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], WORTH = [0, 1, 3, 3, 5, 9, 0], i8 = s => (s >> 4) * 8 + (s & 7), x88 = i => (i >> 3) * 16 + (i & 7), FULL = [0, 8, 2, 2, 2, 1, 1];
const END = { stalemate: 'Stalemate: there is no legal move left, and the king is not in check.', bare: 'Neither side has enough pieces left to win.', fifty: 'Fifty moves without a capture or a pawn move.', three: 'The same position has come up three times.' };
function create() {
  const g = new Chess(START); let L = null; const moves = () => L ||= g.moves();
  const moved = m => { const f = from(m), t = to(m), o = [[i8(f), i8(t)]]; if (kind(m) === 3) { const h = f & 0x70; o.push(t & 4 ? [i8(h + 7), i8(h + 5)] : [i8(h), i8(h + 3)]); } return o; }, cells = () => Array.from({ length: 64 }, (_, i) => CODE[g.b[x88(i)]]);
  return {
    turn: () => g.side >> 3, ways: () => moves().map(m => [i8(from(m)), i8(to(m))]), find: w => moves().filter(m => i8(from(m)) === w[0] && i8(to(m)) === w[1]), path: m => [i8(from(m)), i8(to(m))], jumps: () => [], cells, job: (level, ms) => ({ game: 'chess', start: START, moves: played(), level, ms }),
    play(m) { const n = g.san(m), noise = taken(m) ? 'take' : 'move'; if (!g.make(m)) throw new Error('not legal'); L = null; return { name: n, moved: moved(m), noise }; }, undo() { g.undo(); L = null; return cells(); }, back: m => moved(m).map(([a, b]) => [b, a]),
    look: i => { const p = g.b[x88(i)]; return name(x88(i)) + (p ? `, ${p & 8 ? 'black' : 'white'} ${WORD[p & 7]}` : ''); }, tell: m => { const p = WORD[g.b[from(m)] & 7]; return kind(m) === 3 ? 'castling' : `the ${p} from ${name(from(m))} to ${name(to(m))}`; }, alarm: () => g.check() ? [i8(g.kings[g.side >> 3])] : [], hint: t => g.check() ? `Check! ${t}` : t,
    over() { const o = g.over(); return !o ? null : o === 'mate' ? { text: `Checkmate in ${Math.ceil(g.past.length / 12)} moves.`, winner: g.side ? 0 : 1, alarm: true } : { text: END[o], winner: -1 }; },
    lost(c) { const have = [0, 0, 0, 0, 0, 0, 0], foe = [...have]; let w = 0; for (let i = 0; i < 64; i++) { const p = g.b[x88(i)]; if (p) { (p >> 3 === c ? have : foe)[p & 7]++; w += (p >> 3 === c ? 1 : -1) * WORTH[p & 7]; } } return { list: [1, 2, 3, 4, 5].flatMap(k => Array(Math.max(0, FULL[k] - foe[k])).fill(CODE[k + (c ? 0 : 8)])), more: Math.max(0, w) }; } // the pieces that this side has taken
  }; function played() { const o = []; for (let i = 0; i < g.past.length; i += 6) o.push(g.past[i]); return o; }
}
const choose = L => new Promise(r => { const act = [5, 4, 3, 2].map(k => { const m = L.find(x => becomes(x) === k); return [WORD[k][0].toUpperCase() + WORD[k].slice(1), () => r(m), k === 5]; }); ask({ title: 'Your pawn becomes', close: false, actions: act }); });
export default box => duel(box, { id: 'chess', name: 'Chess', colors: [['w', 'White'], ['b', 'Black']], create, choose });

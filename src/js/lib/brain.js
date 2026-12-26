// The computer players for chess and checkers, in a worker of their own (see brain() in table.js).
import { Chess, think as chess } from './chess.js'; import { Checkers, think as checkers } from './checkers.js';
export function answer({ game, start, moves, level, ms }) {
  if (game === 'chess') { const g = new Chess(start); for (const m of moves) g.make(m); return chess(g, level, { ms }); }
  const g = new Checkers(start); for (const m of moves) g.play(m); return checkers(g, level, { ms });
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => self.postMessage({ id: e.data.id, out: answer(e.data.job) });

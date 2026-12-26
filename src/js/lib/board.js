// The board of 64 squares for chess and checkers: draws it, moves the pieces, and turns taps, drags and keys into moves. The rules stay outside.
import { el } from '../core.js'; import { wait } from './table.js';
/**
 * look(i) names square i (0 is the top left, 63 the bottom right) for people who listen to the page; ways() gives the legal moves as lists of squares [from, ..., to];
 * done(list, k, quick) is called with the squares once a move is complete; walk(list, k, quick) then shows it. After every change call sync().
 */
export function board({ look, ways, done, hue = 'chess', letters = true }) {
  const root = el('div', { class: `b64 b64-${hue}`, role: 'group', 'aria-label': 'Board' }), sq = [], layer = el('div', { class: 'b64-p', 'aria-hidden': 'true' }), at = Array(64).fill(null); let flip = false, path = [], cur = 60, on = true, drag = null, fresh = false;
  const pos = i => flip ? 63 - i : i, put = (e, i) => { const p = pos(i); e.style.setProperty('--x', p % 8); e.style.setProperty('--y', p >> 3); e.style.zIndex = 10 + (p >> 3); };
  for (let i = 0; i < 64; i++) { const b = el('button', { type: 'button', class: (i + (i >> 3)) % 2 ? 'b-d' : 'b-l', tabindex: '-1', 'data-i': String(i) }); sq.push(b); }
  const lay = () => { root.replaceChildren(...sq.map((_, k) => sq[pos(k)]), layer); for (let k = 0; k < 64; k++) { const i = pos(k), b = sq[i]; b.replaceChildren(...(letters ? [...(k % 8 === 0 ? [el('i', { class: 'b-r' }, String(8 - (i >> 3)))] : []), ...(k > 55 ? [el('i', { class: 'b-f' }, 'abcdefgh'[i % 8])] : [])] : [])); } at.forEach((e, i) => { if (e) put(e, i); }); };
  const next = () => { const n = path.length, o = new Map(); for (const w of ways()) if (w.length > n && path.every((s, k) => w[k] === s)) o.set(w[n], w.length === n + 1); return o; };
  const paint = () => { const N = on ? next() : new Map(), own = path.length === 0; sq.forEach((b, i) => { b.classList.toggle('b-sel', path[path.length - 1] === i); b.classList.toggle('b-to', !own && N.has(i)); b.classList.toggle('b-cap', !own && N.has(i) && !!at[i]); b.classList.toggle('b-own', on && (own ? N.has(i) : path.length === 1 && ways().some(w => w[0] === i))); b.tabIndex = i === cur ? 0 : -1; b.setAttribute('aria-label', look(i) + (!own && N.has(i) ? ', can move here' : '')); }); };
  const clear = () => { path = []; paint(); };
  const slide = (e, i, soft = true) => { if (!e) return; e.classList.toggle('jump', !soft); put(e, i); e.style.zIndex = 40; if (!soft) { void e.offsetWidth; e.classList.remove('jump'); } };
  /** Shows a piece going along the squares of a move, from number k on; quick: the first of them without a slide, because a finger has put it there. */
  const walk = async (w, k = 1, quick = false, hop) => { const e = at[w[0]]; for (let j = k; j < w.length; j++) { const at_once = quick && j === k; slide(e, w[j], !at_once); if (w.length > 2) e?.classList.add('hop'); hop?.(j); await wait(at_once ? 30 : w.length > 2 ? 230 : 170); } e?.classList.remove('hop'); };
  function step(i, soft = true) { // one more square of the move; where there is only one way to go on, it goes on by itself
    const N = next(); if (path.length && N.has(i)) { const k = path.length; path.push(i); let full = N.get(i); while (!full) { const M = next(); if (M.size !== 1) break; const [[j, f]] = M; path.push(j); full = f; } const w = [...path]; if (full) { path = []; on = false; paint(); done(w, k, !soft); } else { paint(); walk(w, k, !soft); } return true; }
    if (path.length > 1) return false; if (ways().some(w => w[0] === i)) { path = path[0] === i && !fresh ? [] : [i]; paint(); return true; } if (path.length) clear(); return false;
  }
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !on) return; if (root.dataset.no) { delete root.dataset.no; return; } cur = +b.dataset.i; if (fresh) { fresh = false; if (path[0] === cur) return; } step(cur); });
  root.addEventListener('pointerdown', e => { fresh = false; delete root.dataset.no; const b = e.target.closest('button'); if (!b || !on || e.button) return; const i = +b.dataset.i; if (path.length < 2 && ways().some(w => w[0] === i)) { if (path[0] !== i) { path = [i]; fresh = true; paint(); } drag = { i, x: e.clientX, y: e.clientY, id: e.pointerId, e: at[i], live: false }; } });
  root.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.live && Math.hypot(dx, dy) > 7) { drag.live = true; path = [drag.i]; try { root.setPointerCapture(drag.id); } catch { /* gone */ } drag.e?.classList.add('held'); paint(); } if (drag.live && drag.e) { drag.e.style.setProperty('--dx', dx + 'px'); drag.e.style.setProperty('--dy', dy + 'px'); const o = under(e); sq.forEach((b, k) => b.classList.toggle('b-over', k === o)); } });
  const under = e => { const r = root.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8); return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : pos(y * 8 + x); };
  const drop = e => { const d = drag; drag = null; if (!d || e.pointerId !== d.id || !d.live) return; sq.forEach(b => b.classList.remove('b-over')); d.e?.classList.remove('held'); d.e?.style.removeProperty('--dx'); d.e?.style.removeProperty('--dy'); root.dataset.no = '1'; setTimeout(() => { delete root.dataset.no; }, 60); const i = e.type === 'pointerup' ? under(e) : -1; fresh = false; if (i < 0 || i === d.i || !step(i, false)) { if (path.length < 2) clear(); } };
  root.addEventListener('pointerup', drop); root.addEventListener('pointercancel', drop);
  root.addEventListener('keydown', e => { const m = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (m) { e.preventDefault(); const p = pos(cur), q = p + m; if (q < 0 || q > 63 || (Math.abs(m) === 1 && p >> 3 !== q >> 3)) return; cur = pos(q); paint(); sq[cur].focus({ preventScroll: true }); } else if (e.key === 'Escape' && path.length === 1) { e.preventDefault(); clear(); } });
  lay();
  return {
    root, clear, paint, walk, fade: i => at[i]?.classList.add('gone'), get flip() { return flip; }, set flip(v) { flip = v; lay(); }, set on(v) { on = v; if (!v) path = []; paint(); }, get on() { return on; },
    size(px) { root.style.setProperty('--s', px / 8 + 'px'); },
    /** Brings the pieces in line with cells (64 names of pieces, '' for none). moved: [[from, to], ...] tells which piece went where; quick skips the animation. */
    sync(cells, moved = [], quick = false) {
      const lifted = moved.map(([a]) => { const e = at[a]; at[a] = null; return e; }); moved.forEach(([, b], k) => { const e = lifted[k]; if (!e) return; if (at[b]) { const o = at[b]; o.classList.add('gone'); setTimeout(() => o.remove(), 220); } at[b] = e; slide(e, b, !quick); setTimeout(() => { if (at[b] === e) put(e, b); }, 260); });
      cells.forEach((c, i) => { let e = at[i]; if (e && !c) { at[i] = null; e.classList.add('gone'); setTimeout(() => e.remove(), 220); return; } if (!c) return; if (!e) { e = at[i] = el('i', {}); e.className = 'pc x-' + c; e.dataset.c = c; put(e, i); layer.append(e); } else if (e.dataset.c !== c) { e.className = 'pc x-' + c; e.dataset.c = c; } }); path = []; paint();
    },
    /** Marks squares: last (the last move), chk (a king in danger), tip (the hint). */
    mark(kind, list = []) { sq.forEach((b, i) => b.classList.toggle('b-' + kind, list.includes(i))); }, focus() { sq[cur].focus({ preventScroll: true }); }
  };
}

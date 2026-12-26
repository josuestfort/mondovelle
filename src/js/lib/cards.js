// The deck on the table, for Crazy Eights and solitaire: 52 cards that stay on the page all the time and only change place.
import { el } from '../core.js'; import { still } from './table.js';
const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], WORD = ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Jack', 'Queen', 'King'], SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
export const title = c => `${WORD[c % 13]} of ${SUITS[c / 13 | 0]}`;
/** kind "four": every suit has its own color, and some cards show what they do. kind "two": red and black, as in most card games. */
export function deck(layer, kind) {
  const four = kind === 'four', all = Array.from({ length: 52 }, (_, c) => {
    const r = c % 13, s = c / 13 | 0, act = four && { 0: 3, 1: 1, 7: 9, 11: 2 }[r], pic = act === 9 ? 'cw' : act ? `cp${act}` : r > 9 ? `cp${r - 6}` : 'cp0', mark = !act && r < 10 && four;
    const e = el('div', { class: `cd s${s} ${four ? 'k4' : 'k2'} dn`, 'data-c': String(c) }, el('div', { class: 'ci' }, el('div', { class: 'cf' }, el('b', {}, RANK[r]), el('i', { class: 'cs' }), el('span', { class: `cp ${pic}` }), mark ? el('em', {}, RANK[r]) : ''), el('div', { class: 'cb' }))); layer.append(e); return e;
  });
  return {
    all,
    /** Puts a card in its place: x and y in pixels, z its height in the pile. up: face up. more: extra classes; turn: degrees; late: wait so many ms first; quick: no slide. */
    put(c, x, y, z, { up = true, turn = 0, late = 0, quick = false, more = '', scale = 1 } = {}) {
      const e = all[c], was = !e.classList.contains('dn'), go = !quick && !still(); e.style.transitionDuration = go ? '' : '0s'; e.style.transitionDelay = go && late ? late + ms : ''; e.style.transform = `translate(${x}px,${y}px) rotate(${turn}deg)${scale === 1 ? '' : ` scale(${scale})`}`; clearTimeout(e.zt); if (go && (e.dataset.z !== String(z) || +e.style.zIndex !== z)) { e.style.zIndex = z + 200; e.zt = setTimeout(() => { e.style.zIndex = z; }, 215 + late); } else e.style.zIndex = z; e.dataset.z = z;
      const keep = e.className.split(' ').filter(k => /^(cd|s\d|k4|k2|dn)$/.test(k)).join(' '); e.className = keep + (more ? ' ' + more : ''); if (was !== up) { const i = e.firstChild; if (go && i.animate) { const half = late + 60; clearTimeout(e.ft); i.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.02)' }], { duration: 85, delay: half, easing: 'ease-in' }); e.ft = setTimeout(() => { e.classList.toggle('dn', !up); i.animate([{ transform: 'scaleX(.02)' }, { transform: 'scaleX(1)' }], { duration: 105, easing: 'ease-out' }); }, half + 85); } else { clearTimeout(e.ft); e.classList.toggle('dn', !up); } }
    },
    size(w) { layer.style.setProperty('--w', w + 'px'); }
  };
}
const ms = 'ms';

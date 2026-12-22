import { el, store, link, dress } from '../core.js';
export default function (box) {
  const draw = () => { const s = store.get('saved', []); box.replaceChildren(s.length ? el('ul', { class: 'recap' }, ...s.map(x => el('li', { class: 'sv' }, el('div', {}, el('a', { href: x.path, 'data-read': '' }, x.title), el('small', {}, x.src)), el('button', { type: 'button', class: 'btn', onclick: () => { store.set('saved', store.get('saved', []).filter(y => y.id !== x.id)); draw(); dress(); } }, 'Remove')))) : el('p', {}, 'Nothing saved yet. Tap the ribbon on any story on the ', el('a', { href: link('/') }, 'front page'), ' and it will wait for you here.')); };
  draw();
}

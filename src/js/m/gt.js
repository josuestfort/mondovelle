// Mondo GT: the game itself is loaded only when somebody wants to play, and then fills the whole screen.
import { D, file } from '../core.js';
export default function (box, { v, credit }) {
  const b = box.querySelector('button'), say = box.querySelector('[role=status]'); let mod = null, game = null, host = null; b.hidden = false; say.textContent = '';
  const get = () => mod ||= import(`${new URL(file('assets/gt/mondo-gt.js'), location.href)}?v=${v}`).catch(e => { mod = null; throw e; });
  const leave = () => { if (!game) return; game.stop(); game = null; host.remove(); D.documentElement.style.overflow = ''; b.focus({ preventScroll: true }); };
  b.addEventListener('pointerdown', () => get().catch(() => {}), { once: true });
  b.onclick = async () => {
    if (game || b.disabled) return; b.disabled = true; say.textContent = 'Loading the game'; try { const { start } = await get(); say.textContent = ''; host = D.createElement('div'); D.body.append(host); D.documentElement.style.overflow = 'hidden'; history.pushState({ gt: 1 }, ''); // the Back button of a phone closes the game, not the page
      game = start(host.attachShadow({ mode: 'open' }), { url: location.origin + location.pathname, credit, close: () => history.back() }); } catch (e) { console.error(e); host?.remove(); D.documentElement.style.overflow = ''; say.textContent = 'The game did not load. Please check your connection and try again.'; } b.disabled = false; };
  addEventListener('popstate', leave); return () => { removeEventListener('popstate', leave); leave(); };
}

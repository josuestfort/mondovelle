// Two people in two places, one game. The web host (deploy/play.php) keeps the list of moves, and both pages ask it for what is new. The rules stay here:
// each page checks every move of the other. All that the two can tell each other are the phrases below, so nobody has to watch over it.
import { D, el, store, copy, share, link, params, announce } from '../core.js'; import { ask, clear, sound, icon } from './table.js';
const AT = D.documentElement.dataset.play || '', AWAY = 30, FOLDER = { eights: 'crazy-eights' }, PHRASES = ['Hello!', 'Good move', 'Well played', 'Oops', 'One moment, please', 'Are you still there?'];
const WHY = {
  gone: ['This game is no longer open', 'An invitation is good for one day, and a game for seven days after its last move.'], key: ['This game is no longer open', 'It belongs to another phone or browser.'], full: ['Both seats are taken', 'Two people are playing this game already.'],
  often: ['One moment, please', 'Many games were opened from your connection in a short time. Please try again in a few minutes.'], net: ['No connection', 'Please check your internet and try again.'], long: ['This game has become very long', 'Please open a new one to go on.'], page: ['Not possible here', 'Online games do not work in this browser. Please try another one.'], off: ['Online games are taking a break', 'Please try again later.']
};
async function call(body) { const c = new AbortController(), t = setTimeout(() => c.abort(), 12e3); try { const r = await fetch(AT, { method: 'POST', body: new URLSearchParams(body), signal: c.signal, cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); return await r.json(); } finally { clearTimeout(t); } }
/** What a page keeps of its game. A game with somebody far away belongs to one window, so that two windows of one browser do not get mixed up. */
export const kept = id => { try { const t = sessionStorage.getItem('mv.' + id); if (t) return JSON.parse(t); } catch { /* blocked */ } return store.get(id); };
export const keep = (id, s) => { store.set(id, s); try { if (s?.far) sessionStorage.setItem('mv.' + id, JSON.stringify(s)); else sessionStorage.removeItem('mv.' + id); } catch { /* blocked */ } };

/** The list of moves on the web host, seen from one of the two seats. The list is the truth: a page can always start again from it. */
export class Room {
  /** card: { id, key, me, g, o, z, p }. on: what the table does when something happens. */
  constructor(card, on) { Object.assign(this, { card, on, out: [], fails: 0, live: true, last: Date.now(), heard: Date.now(), wait: [1300, 4000], title: '' }); this.blank(); this.wake = () => { if (D.hidden) return; if (this.title) { D.title = this.title; this.title = ''; } this.pump(); }; D.addEventListener('visibilitychange', this.wake); addEventListener('online', this.wake); }
  /** Nothing read yet: the next answer brings the whole list. */
  blank() { Object.assign(this, { raw: 0, rounds: [{ seed: this.card.z, plays: [] }], used: 0, hungry: null, want: [false, false], left: [false, false], ago: [null, null], ready: false }); }
  get other() { return 1 - this.card.me; } get round() { return this.rounds.length - 1; } get plays() { return this.rounds[this.round].plays; }
  get come() { return this.ago[this.other] !== null; } get gone() { return this.left[this.other]; } get quiet() { return this.ago[this.other] + (Date.now() - this.heard) / 1e3; }
  /** The next move of this round that is not on the table yet: { seat, text, r }. r is the host's number of chance, for dice and cards. */
  next() { if (this.plays.length > this.used) return Promise.resolve(this.plays[this.used++]); return new Promise(yes => { this.hungry = yes; }); }
  /** Sends a move. The answer comes when the host has it. */
  send(text) { return new Promise(yes => { this.out.push({ text, yes }); this.pump(); }); }
  take(a) {
    const live = this.ready, had = this.come; this.ago = a.a || this.ago; this.heard = Date.now(); this.fails = 0; if (a.w) this.wait = a.w;
    for (const [seat, text, r] of a.e || []) {
      const own = seat === this.card.me && this.out[0]?.text === text ? this.out.shift() : null, ev = { seat, text, r }; this.raw++; this.last = Date.now();
      if (text === 'bye') { this.left[seat] = true; if (live && seat === this.other) this.on.left(); }
      else if (text === 'again') { this.want[seat] = true; if (this.want[0] && this.want[1]) { this.rounds.push({ seed: r, plays: [] }); Object.assign(this, { used: 0, hungry: null, want: [false, false] }); if (live) this.on.start(); } }
      else if (/^say\d$/.test(text)) { if (live && seat === this.other) this.on.said(+text[3]); }
      else { this.plays.push(ev); if (own) this.used = this.plays.length; else { if (live && D.hidden && !this.title) { this.title = D.title; D.title = 'Your move! ' + this.title; } if (this.hungry) { const f = this.hungry; this.hungry = null; this.used = this.plays.length; f(ev); } } }
      own?.yes(ev);
    }
    if (!live) { this.ready = true; this.on.start(); } else if (!had && this.come) this.on.come(); this.on.seen();
  }
  async pump() {
    clearTimeout(this.timer); if (!this.live) return; if (this.busy) { this.more = true; return; } this.busy = true; this.more = false; const p = this.ready && this.out[0], { id, key } = this.card; let a = null;
    try { a = await call({ do: p ? 'say' : 'see', id, key, n: this.raw, ...(p ? { e: p.text } : {}) }); } catch { /* no connection: it tries again */ } this.busy = false; if (!this.live) return;
    if (!a || /^(disk|often|full)$/.test(a.no)) { this.fails++; this.on.seen(); } else if (a.no) { this.stop(); this.on.lost(a.no); return; } else this.take(a);
    clearTimeout(this.timer); if (this.live && !this.busy) this.timer = setTimeout(() => this.pump(), this.more || (this.out.length && !this.fails) ? 0 : this.pace());
  }
  /** How long until the next question: short while the other one is to move, long when nothing is likely to come. */
  pace() { if (this.fails) return Math.min(15e3, 600 * 2 ** this.fails); const idle = Date.now() - this.last; if (D.hidden) return idle < 6e5 ? 8e3 : 3e4; return (this.come && this.on.mine() ? this.wait[1] : this.wait[0]) * (idle < 12e4 ? 1 : idle < 9e5 ? 2 : 4); }
  stop() { this.live = false; clearTimeout(this.timer); D.removeEventListener('visibilitychange', this.wake); removeEventListener('online', this.wake); if (this.title) D.title = this.title; }
}
const NOBODY = { start() {}, come() {}, seen() {}, said() {}, left() {}, lost() {}, mine: () => false };

/**
 * All that the games share when two people play from different places. T: the frame of the table. groups(): questions before a new game; opt(v): the answers as one short word,
 * tell(word): the same as a sentence. colors: names of the two sides, if there are any. start(): sets the table up from net.room.rounds, and goes on from there. stopped(): the other
 * one has left. home(): back to a game on this device. mine(): is it the turn of the person here?
 */
export function online({ T, id, name, groups = () => [], opt = () => '', tell = () => '', colors = null, start, stopped, home, mine }) {
  const word = /^(ludo|eights)$/.test(id) ? name : name.toLowerCase(), path = `/games/${FOLDER[id] || id}/`, net = { room: null, over: false, can: !!AT, get on() { const r = net.room; return !!r && r.ready && r.come && !r.gone; } };
  /** "Your friend" or "Your opponent"; mid: in the middle of a sentence; short: on a name plate. */
  net.who = (mid = false, short = false) => { const w = net.room?.card.p ? 'opponent' : 'friend'; return short ? w[0].toUpperCase() + w.slice(1) : (mid ? 'your ' : 'Your ') + w; };
  /** What the table says while there is nothing to play. */
  net.state = () => { const r = net.room; return !r ? '' : !r.ready ? 'Connecting to your game.' : r.gone ? `${net.who()} has left. The game ends here.` : r.card.p ? 'The game starts when somebody comes.' : 'The game starts when your friend opens the link.'; };
  if (!AT) return Object.assign(net, { boot() {}, stop() {}, leave(then = home) { then(); }, again() {}, done() {}, broken() {}, open() {} });

  /* ---- the line above the table: is the other one there? ---- */
  const dot = el('i', { class: 'n-dot', 'aria-hidden': 'true' }), line = el('p', { role: 'status' }), acts = el('div', { class: 'n-do' }), bar = el('div', { class: 'n-bar' }, dot, line, acts), go = el('button', { type: 'button', class: 'btn go n-go', onclick: () => menu() }, icon('far'), el('span', {}, 'Play with a friend online')); let shown = '', until = 0;
  T.side.append(go);
  function paint() {
    const r = net.room; go.hidden = !!r; if (!r) { bar.remove(); shown = ''; return; } if (!bar.isConnected) T.top.prepend(bar); const w = net.who(), min = Math.floor(r.quiet / 60), me = r.card.me;
    const [key, text, tone] = r.fails > 1 ? ['net', 'No connection. Trying again.', 'off'] : !r.ready ? ['net', 'Connecting', ''] : r.gone ? ['gone', `${w} has left.`, 'off'] : !r.come ? ['come', `Waiting for ${r.card.p ? 'another player' : 'your friend'}`, ''] : net.over && r.want[me] ? ['play', `Waiting for ${net.who(true)}`, ''] : net.over && r.want[r.other] ? ['over', net.label ? `${w} is ready.` : `${w} wants to play again.`, 'on'] : [net.over ? 'over' : 'play', r.quiet > AWAY ? `${w} is away${min ? `, for ${min} minute${min > 1 ? 's' : ''} now` : ''}.` : `${w} is here.`, r.quiet > AWAY ? 'off' : 'on'];
    dot.className = 'n-dot ' + tone; if (Date.now() >= until) { bar.classList.remove('said'); if (line.textContent !== text) line.textContent = text; } if (key === shown) return; shown = key;
    const b = (t, f, main) => el('button', { type: 'button', ...(main ? { class: 'go' } : {}), onclick: f }, t); acts.replaceChildren(...{ come: [b('Invite', () => invite(), true), b('Cancel', () => net.leave())], play: [b('Say', phrases), b('Leave', () => net.leave())], over: [b(net.label || 'Play again', () => net.again(), true), b('Leave', () => net.leave())], gone: [b('New game', () => menu(), true), b('Close', () => net.leave())], net: [b('Leave', () => net.leave())] }[key]);
  }
  function phrases() { ask({ title: 'Say something', actions: PHRASES.map((p, i) => [p, () => { net.room?.send('say' + i); announce('Sent'); }]) }); }

  /* ---- a new game ---- */
  const side = () => colors ? [{ key: 'side', label: 'Your pieces', value: 'r', options: [['w', colors[0], 'moves first'], ['b', colors[1], 'moves second'], ['r', 'By chance', '']] }] : [];
  async function menu() {
    ask({ title: `Play ${word} online`, text: 'Each of you plays on your own phone or computer, wherever you are.', groups: [...groups(), ...side()], actions: [['Invite a friend', v => { net.open(v); }, true], ['Play whoever comes', v => { net.open(v, true); }]] });
    const b = D.querySelector('dialog.tg-ask .tg-go .btn:last-child'), a = await call({ do: 'look', g: id }).catch(() => null); if (a?.w && b?.isConnected) b.textContent = 'Somebody is waiting. Play now';
  }
  const sorry = (no, again) => { const [title, text] = WHY[no] || WHY.off; ask({ title, text, actions: again ? [['Try again', () => { again(); }, true], ['Close', null]] : [['Open a new game', () => { menu(); }, true], ['Close', null]] }); };
  net.open = async (v, any = false) => { const slow = setTimeout(() => announce('One moment'), 700), a = await call({ do: any ? 'find' : 'new', g: id, o: opt(v), s: v.side === 'w' ? '0' : v.side === 'b' ? '1' : '' }).catch(() => ({ no: 'net' })); clearTimeout(slow); if (a.no) { sorry(a.no, /net|disk/.test(a.no) ? () => net.open(v, any) : null); return; } sit(a); if (net.room?.come) sound('good'); else invite(); };
  function sit(a) { drop(); const { id: code, key, me, g, o, z, p } = a, r = net.room = new Room({ id: code, key, me, g, o, z, p }, on); net.over = false; r.take(a); r.pump(); }
  function invite(note) {
    const r = net.room; if (!r) return; const p = `${path}?play=${r.card.id}`, url = location.origin + link(p), text = `Play ${word} with me:`, more = typeof navigator.share === 'function';
    ask({ title: r.card.p ? 'Waiting for another player' : 'Send this link to your friend', text: note || (r.card.p ? 'The game starts as soon as somebody comes. If you would rather not wait, send this link to a friend.' : 'The game starts when your friend opens it. This page may stay in the background while you send it.'), actions: [...(more ? [['Other apps', () => { share(text, p, 'Link copied'); return false; }]] : []), ['Copy the link', () => { copy(url, 'Link copied'); return false; }]] });
    const box = D.querySelector('dialog.tg-ask .tg-go'); box.before(el('input', { class: 'n-link', type: 'text', readonly: '', value: url, 'aria-label': 'Link to this game', onfocus: e => e.target.select() })); box.prepend(el('a', { class: 'btn go', href: 'https://wa.me/?text=' + encodeURIComponent(`${text} ${url}`), target: '_blank', rel: 'noopener' }, 'WhatsApp'));
  }

  /* ---- a visitor who opens the link ---- */
  const join = async code => { const a = await call({ do: 'join', id: code }).catch(() => ({ no: 'net' })); if (a.no) { sorry(a.no, /net|disk/.test(a.no) ? () => join(code) : null); return; } sit(a); sound('good'); };
  async function arrive(code) {
    if (net.room?.card.id === code) { if (net.room.come) return; ask({ title: 'This is your own invitation', text: 'Your friend has to open it on another phone or computer.', actions: [['Send it to a friend', () => { invite(); }, true], ['Play both sides in two windows', () => { net.room = (net.room.stop(), null); join(code); }]] }); return; }
    const a = await call({ do: 'peek', id: code }).catch(() => ({ no: 'net' })); if (a.no) { sorry(a.no, /net|disk/.test(a.no) ? () => arrive(code) : null); return; } if (a.g !== id) { location.href = link(`/games/${FOLDER[a.g] || a.g}/?play=${code}`); return; } if (a.free < 0) { sorry('full'); return; }
    ask({ title: `${a.p ? 'Somebody' : 'A friend'} wants to play ${word} with you`, text: [tell(a.o), colors ? `You play ${colors[a.free].toLowerCase()}.` : '', net.on ? 'Your other online game ends then.' : ''].filter(Boolean).join(' '), actions: [['Play', () => { join(code); }, true], ['Not now', null]] });
  }

  /* ---- what the room tells the table ---- */
  const on = {
    start() { net.over = false; start(); paint(); }, come() { clear(); sound('good'); on.start(); }, seen: paint, mine: () => net.over || mine(),
    said(i) { if (!PHRASES[i]) return; until = Date.now() + 6e3; line.textContent = `“${PHRASES[i]}”`; bar.classList.add('said'); sound('step'); setTimeout(paint, 6100); },
    left() { const over = net.over; net.over = true; stopped(); paint(); if (over) return; sound('lose'); ask({ title: `${net.who()} has left`, text: 'This game ends here.', actions: [['New game online', () => { menu(); }, true], ['Play on this device', () => { net.leave(); }]] }); },
    lost(no) { net.room = null; paint(); home(); sorry(no); }
  };
  /** Gets up from the table; the other one is told. */
  function drop() { const r = net.room; if (!r) return; net.room = null; r.on = NOBODY; if (r.live) { r.send('bye').then(() => r.stop()); setTimeout(() => r.stop(), 2e4); } paint(); }
  net.leave = (then = home) => { const r = net.room, quit = () => { drop(); then(); }; if (!r || !r.come || r.gone || net.over) { quit(); return; } ask({ title: 'Leave this game?', text: `${net.who()} will see that you have left.`, actions: [['Stay', null, true], ['Leave', quit]] }); };
  net.again = () => { const r = net.room; if (!r || r.gone) { menu(); return; } if (!r.want[r.card.me] && !r.out.some(o => o.text === 'again')) r.send('again'); paint(); };
  net.done = (label = '') => { net.over = true; net.label = label; paint(); };
  /** The other page has sent something that the rules do not allow, so one of the two has lost the thread: start again from the list, once. */
  net.broken = () => { const r = net.room; if (!r) return; if (Date.now() - (r.bad || 0) > 2e4) { r.bad = Date.now(); r.out = []; r.blank(); paint(); r.pump(); return; } drop(); home(); ask({ title: 'The two pages no longer agree', text: 'Please open a new game. If it happens again, load the page anew on both phones.', actions: [['New game', () => { menu(); }, true], ['Close', null]] }); };
  net.stop = () => net.room?.stop();
  /** At the start: goes on with the game of the last visit, and answers an invitation in the address. */
  net.boot = card => { if (card) { net.room = new Room(card, on); paint(); net.room.pump(); } const code = (params().get('play') || '').toUpperCase(); if (!code) return; const u = new URL(location.href); u.searchParams.delete('play'); history.replaceState(history.state, '', u); arrive(code); };
  return net;
}

// The page on Facebook: what goes there, with what words, and when (content/FACEBOOK.md).
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { fresh, plan, posted, RULES } from '../lib/facebook.mjs'; import { when } from '../lib/own.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), tz = 'America/New_York', site = 'https://mondovelle.com', at = s => when(s, tz), min = 6e4;
const piece = (n, t, more = {}) => ({ path: `/articles/${n}/`, title: n, text: `About ${n}.`, t: at(t), auto: true, topic: '', breaking: false, ...more }), go = (list, now, more = {}) => plan(list, { now: at(now), tz, site, ...more }), hours = l => l.map(p => p.dueAt.slice(11, 16)), names = l => l.map(p => p.title);
test('what Buffer says: which pieces are there, and when the page is busy', () => {
  const node = (status, slug, dueAt, sentAt = null) => ({ node: { id: 'x', status, text: `Words.\n\n${site}/articles/${slug}/`, dueAt, sentAt, assets: [] } }), b = posted(JSON.stringify([{ edges: [node('scheduled', 'waits', '2026-12-30T15:00:00.000Z'), node('sent', 'is-there', '2026-12-29T15:00:00.000Z', '2026-12-29T15:00:04.000Z'), node('error', 'failed', '2026-12-29T16:00:00.000Z'), { node: { status: 'sent', text: 'Mondovelle updated their cover photo.', dueAt: '2026-12-29T14:50:00.000Z', sentAt: '2026-12-29T14:50:00.000Z' } }], pageInfo: {} }, { rateLimit: [] }]));
  assert.deepEqual([...b.seen].sort(), ['/articles/is-there/', '/articles/waits/']); assert.equal(b.waiting, 1); assert.equal(b.busy.length, 3); assert.throws(() => posted('no list'));
});
test('new is what is online, not on the page yet, and not old', () => {
  const now = at('2026-12-30 08:42'), l = [piece('news', '2026-12-30 07:40'), piece('haiti', '2026-12-29 21:12', { topic: 'haiti' }), piece('article', '2026-12-30 08:00', { auto: false }), piece('breaking', '2026-12-30 08:10', { breaking: true }), piece('just-now', '2026-12-30 08:38'), piece('there', '2026-12-30 07:00'), piece('old', '2026-12-28 20:00'), piece('no-words', '2026-12-30 07:00', { text: '' })];
  assert.deepEqual(fresh(l, new Set(['/articles/there/']), now, tz).map(p => p.title), ['breaking', 'haiti', 'article', 'news']); assert.deepEqual(fresh([piece('before', '2026-12-28 23:50')], new Set(), at('2026-12-29 09:00'), tz), [], `nothing from before ${RULES.start}`);
});
test('the words are the approved description and the address, nothing else', () => { const [p] = go([piece('one', '2026-12-30 07:00')], '2026-12-30 08:42'); assert.deepEqual(p, { title: 'one', text: `About one.\n\n${site}/articles/one/`, url: `${site}/articles/one/`, dueAt: '2026-12-30T08:48:00-05:00' }); });
test('spread over the day, with the evening free for Haiti', () => {
  const seven = [1, 2, 3, 4, 5, 6, 7].map(i => piece('p' + i, '2026-12-30 07:41')), a = go(seven, '2026-12-30 08:42'), t = a.map(p => Date.parse(p.dueAt)); assert.equal(a.length, 7); for (let i = 1; i < 7; i++) assert.ok(t[i] - t[i - 1] >= 60 * min && t[i] - t[i - 1] <= 110 * min); assert.ok(hours(a).every(h => h >= '07:30' && h <= '20:00'), String(hours(a)));
  const e = go([piece('haiti', '2026-12-30 20:20', { topic: 'haiti' })], '2026-12-30 20:42', { busy: t }); assert.deepEqual(hours(e), ['20:48'], 'the evening is free for it');
});
test('nothing at night, nothing on top of another post, never more than Buffer keeps', () => {
  const n = go([1, 2, 3, 4].map(i => piece('n' + i, '2026-12-29 19:49')), '2026-12-29 20:42'); assert.equal(n[0].dueAt, '2026-12-29T20:48:00-05:00'); assert.ok(n.slice(1).every(p => { const h = p.dueAt.slice(11, 16); return h >= '07:30' && h <= '21:30'; })); assert.ok(n[3].dueAt.startsWith('2026-12-30'));
  assert.equal(go([piece('late', '2026-12-29 22:00')], '2026-12-29 23:10')[0].dueAt, '2026-12-30T07:30:00-05:00'); assert.equal(go([piece('early', '2026-12-30 04:00')], '2026-12-30 05:00')[0].dueAt, '2026-12-30T07:30:00-05:00');
  const b = at('2026-12-30 09:00'), x = go([piece('a', '2026-12-30 07:00'), piece('b', '2026-12-30 07:00')], '2026-12-30 08:42', { busy: [b] }).map(p => Date.parse(p.dueAt)); assert.ok(x.every(t => Math.abs(t - b) >= RULES.near * min));
  const many = Array.from({ length: 14 }, (_, i) => piece('m' + i, '2026-12-30 07:00')); assert.equal(go(many, '2026-12-30 08:42').length, 10); assert.equal(go(many, '2026-12-30 08:42', { waiting: 8 }).length, 2); assert.equal(go(many, '2026-12-30 08:42', { waiting: 10 }).length, 0);
});
test('breaking news goes at once, also at night, and summer time counts', () => {
  const l = go([piece('flash', '2026-12-30 22:20', { breaking: true }), piece('calm', '2026-12-30 22:20')], '2026-12-30 22:34'); assert.deepEqual(names(l), ['flash', 'calm']); assert.equal(l[0].dueAt, '2026-12-30T22:40:00-05:00'); assert.equal(l[1].dueAt, '2026-12-31T07:30:00-05:00'); assert.equal(go([piece('july', '2027-07-01 07:00')], '2027-07-01 08:42')[0].dueAt, '2027-07-01T08:48:00-04:00');
});
test('the tool plans nothing without the list from Buffer', () => {
  const run = (...a) => spawnSync('node', ['tools/facebook.mjs', ...a], { cwd: root, encoding: 'utf8' }), d = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-')); try { assert.equal(run().status, 1); assert.equal(run(path.join(d, 'none')).status, 1); fs.writeFileSync(path.join(d, 'x'), 'an error page'); const r = run(path.join(d, 'x')); assert.equal(r.status, 1); assert.match(r.stdout, /Plan nothing/); } finally { fs.rmSync(d, { recursive: true }); }
});

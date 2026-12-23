// A reader who comes back after a change must get the new styles and scripts together with the new page, never the old ones that the browser saved.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { walk, version, stamp } from '../lib/version.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
test('a version names the content, and scripts ask for their neighbors with it', () => {
  assert.match(version(['a']), /^[0-9a-f]{10}$/); assert.equal(version(['a', 'b']), version(['a', 'b'])); assert.notEqual(version(['ab', 'c']), version(['a', 'bc'])); assert.notEqual(version(['a']), version(['a ']));
  const js = "import { $ } from '../core.js'; import * as A from './lib/almanac.js'; const m = await import(`./m/${n}.js`); import('./lib/daylight.js').then(x => x); const t = 'from the past.js';", q = '?v=1';
  assert.equal(stamp(js, q), "import { $ } from '../core.js?v=1'; import * as A from './lib/almanac.js?v=1'; const m = await import(`./m/${n}.js?v=1`); import('./lib/daylight.js?v=1').then(x => x); const t = 'from the past.js';"); assert.equal(stamp(js, ''), js);
});
test('every page, script and saved copy goes by the version', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-')), site = path.join(d, 'site'); fs.cpSync(root, site, { recursive: true, filter: f => !/[\\/](\.git|dist|preview|package|node_modules)$|[\\/]data[\\/]photos$/.test(f) });
  const build = (name, at) => { const out = path.join(d, name); execFileSync('node', ['build.mjs', '--fixtures', '--now', at, '--out', out], { cwd: site, env: { ...process.env, SITE_DOMAIN: 'https://www.example.org' } }); const files = walk(out), read = f => fs.readFileSync(path.join(out, f), 'utf8'), q = read('index.html').match(/href="\/assets\/site\.css\?v=([0-9a-f]{10})"/)[1]; return { files, read, q, keep: read('sw.js').match(/const V = 'mondovelle-([^']+)'/)[1] }; };
  const a = build('a', '2026-12-22T18:00:00Z'), pages = a.files.filter(f => f.endsWith('.html')), js = a.files.filter(f => /^js\/.*\.js$/.test(f)); assert.ok(pages.length > 100 && js.length > 25);
  for (const f of pages) { const h = a.read(f); assert.ok(h.includes(`href="/assets/site.css?v=${a.q}"`) && h.includes(`src="/js/core.js?v=${a.q}"`), f); } for (const f of js) for (const m of a.read(f).matchAll(/(?:from |import\()['`](\.[^'`]+)['`]/g)) assert.ok(m[1].endsWith('.js?v=' + a.q), `${f}: ${m[1]}`);
  const b = build('b', '2026-12-22T21:00:00Z'); assert.equal(b.q, a.q, 'news alone changes nothing'); assert.equal(b.keep, a.keep, 'and leaves what readers have saved'); assert.notEqual(a.read('index.html'), b.read('index.html'));
  fs.appendFileSync(path.join(site, 'src/css/app.css'), '.new{color:red}\n'); const c = build('c', '2026-12-22T21:00:00Z'); assert.notEqual(c.q, b.q); assert.notEqual(c.keep, b.keep); fs.appendFileSync(path.join(site, 'src/js/m/percent.js'), '// new\n'); const e = build('e', '2026-12-22T21:00:00Z'); assert.notEqual(e.q, c.q); assert.notEqual(e.keep, c.keep); fs.rmSync(d, { recursive: true });
});

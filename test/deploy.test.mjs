// From the build to the web host: packing, and the one PHP file that collects the packages.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import zlib from 'node:zlib'; import { spawn, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { zip, pack } from '../deploy/package.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mv-')), put = (d, f, t) => { const p = path.join(d, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
const names = z => { const o = []; let p = z.readUInt32LE(z.length - 6); for (let n = z.readUInt16LE(z.length - 12); n--;) { const l = z.readUInt16LE(p + 28), at = z.readUInt32LE(p + 42), name = z.toString('utf8', p + 46, p + 46 + l), d = z.subarray(at + 30 + l, at + 30 + l + z.readUInt32LE(p + 20)); o.push([name, (z.readUInt16LE(p + 10) ? zlib.inflateRawSync(d) : d).toString()]); p += 46 + l; } return o; };
/** A tiny project with a finished site, two days of photos and a library. */
function project() {
  const d = tmp(); for (const f of ['index.html', 'about/index.html', 'story/one/index.html', 'js/core.js', '404.html']) put(d, 'dist/' + f, f + ' text'.repeat(20)); put(d, 'dist/data/edition.json', '{"id":1000}'); put(d, 'dist/.hidden', 'x'); put(d, 'dist/photos/lib-480.webp', 'copy');
  put(d, 'src/photos/lib-480.webp', 'library'); put(d, 'src/photos/library.json', '[]'); for (const [i, day] of [['w1', '2026-12-20'], ['w2', '2026-12-21']]) { put(d, `data/photos/${i}-480.webp`, i); put(d, `data/photos/${i}.json`, '{}'); fs.utimesSync(path.join(d, `data/photos/${i}.json`), new Date(day + 'T10:00Z'), new Date(day + 'T10:00Z')); } return d;
}
test('zip files: same content, same bytes, and everything comes back out', () => {
  const e = [['a/b.html', Buffer.from('hello '.repeat(50))], ['c.webp', Buffer.from('picture')], ['empty.txt', Buffer.alloc(0)]], z = zip(e); assert.ok(z.equals(zip(e))); assert.deepEqual(names(z), e.map(([n, d]) => [n, d.toString()])); assert.ok(z.length < 700);
});
test('packing: library, photos by day, pages last and the front page at the very end', () => {
  const d = project(), out = path.join(d, 'package'), v = pack(d, path.join(d, 'dist'), out, 0); assert.deepEqual(v.parts.map(p => p.name), ['library', 'photos-2026-12-20', 'photos-2026-12-21', 'pages']); assert.equal(v.id, 1000);
  const n = names(fs.readFileSync(path.join(out, v.parts[3].file))).map(x => x[0]); assert.equal(n.at(-1), 'index.html'); assert.ok(!n.includes('.hidden') && !n.some(x => x.startsWith('photos/')) && n.length === 6); assert.deepEqual(names(fs.readFileSync(path.join(out, v.parts[1].file))), [['photos/w1-480.webp', 'w1']]);
  assert.deepEqual(pack(d, path.join(d, 'dist'), out, 0), v); fs.rmSync(d, { recursive: true });
});
const php = spawnSync('php', ['-r', 'echo PHP_VERSION_ID;']).stdout?.toString();
test('the updater on a web host', { skip: !php && 'PHP is not installed here' }, async t => {
  const d = project(), gh = path.join(d, 'package'), www = tmp(), free = () => new Promise(r => { const s = http.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); }), port = await free();
  const files = http.createServer((q, r) => { const f = path.join(gh, path.basename(q.url)); fs.existsSync(f) ? r.end(fs.readFileSync(f)) : (r.statusCode = 404, r.end()); }); await new Promise(r => files.listen(0, '127.0.0.1', r)); const from = `http://127.0.0.1:${files.address().port}/`, site = `http://127.0.0.1:${port}`;
  put(www, 'update.php', fs.readFileSync(path.join(root, 'deploy/update.php'), 'utf8').replace(/\$SITE = '[^']*'/, `$SITE = '${site}'`).replace(/\$FROM = '[^']*'/, `$FROM = '${from}'`)); put(www, 'mine.html', 'mine'); put(www, '.htaccess', '# BEGIN WordPress\nsomething\n# END WordPress\n');
  const host = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', www], { env: { ...process.env, PHP_CLI_SERVER_WORKERS: '4', no_proxy: '127.0.0.1', NO_PROXY: '127.0.0.1' }, stdio: 'ignore', detached: true });
  t.after(() => { try { process.kill(-host.pid); } catch { /* gone */ } files.close(); for (const x of [d, www]) fs.rmSync(x, { recursive: true, force: true }); });
  const ask = async () => { const r = await fetch(site + '/update.php?q=1'); return JSON.parse(await r.text()); }, has = f => fs.existsSync(path.join(www, f)), text = f => fs.readFileSync(path.join(www, f), 'utf8'), rest = () => { const s = JSON.parse(text('.htmondovelle.json')); s.checked = 0; put(www, '.htmondovelle.json', JSON.stringify(s)); };
  for (let i = 0; ; i++) try { await fetch(site + '/mine.html'); break; } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)); }
  let r = await ask(); assert.equal(r.done, false); assert.match(r.say, /not ready/); assert.ok(!has('index.html'));
  pack(d, path.join(d, 'dist'), gh); r = await ask(); assert.deepEqual([r.done, r.id, r.files, r.rules], [true, 1000, 9, 'long']); assert.equal(text('index.html'), fs.readFileSync(path.join(d, 'dist/index.html'), 'utf8')); assert.equal(text('photos/w1-480.webp'), 'w1');
  assert.match(text('.htaccess'), /^# BEGIN Mondovelle\n[^]*ErrorDocument 404[^]*# END Mondovelle\n\n# BEGIN WordPress\nsomething/); r = await ask(); assert.equal(r.rested, true);
  // the next build: one page new, one changed, one gone, the older photos gone
  put(d, 'dist/new/index.html', 'new'); put(d, 'dist/index.html', 'front 2'); fs.rmSync(path.join(d, 'dist/story'), { recursive: true }); for (const f of ['w1-480.webp', 'w1.json']) fs.rmSync(path.join(d, 'data/photos', f)); put(d, 'dist/data/edition.json', '{"id":2000}');
  pack(d, path.join(d, 'dist'), gh); rest(); r = await ask(); assert.deepEqual([r.done, r.id, r.files], [true, 2000, 3]); assert.equal(text('index.html'), 'front 2'); assert.ok(has('new/index.html') && !has('story') && !has('photos/w1-480.webp') && has('photos/w2-480.webp') && has('mine.html'));
  // names that must never be written, even if a package holds them
  const bad = zip([['../out.html', Buffer.from('x')], ['shell.php', Buffer.from('x')], ['a.php.html', Buffer.from('x')], ['.htaccess', Buffer.from('x')], ['/etc/x.html', Buffer.from('x')], ['ok.html', Buffer.from('ok')], ['index.html', Buffer.from('front 3')]]), v = JSON.parse(fs.readFileSync(path.join(gh, 'version.json'), 'utf8')), sha = (await import('node:crypto')).createHash('sha256').update(bad).digest('hex');
  v.id = 3000; v.parts = [{ name: 'pages', file: 'pages-bad.zip', sha256: sha }]; fs.writeFileSync(path.join(gh, 'pages-bad.zip'), bad); fs.writeFileSync(path.join(gh, 'version.json'), JSON.stringify(v)); rest(); r = await ask(); assert.deepEqual([r.done, r.files], [true, 2]); assert.ok(has('ok.html') && !has('shell.php') && !has('a.php.html') && !fs.existsSync(path.join(www, '..', 'out.html')) && /WordPress/.test(text('.htaccess')));
  // a package that was damaged on the way changes nothing
  v.parts[0].sha256 = '0'.repeat(64); fs.writeFileSync(path.join(gh, 'version.json'), JSON.stringify(v)); rest(); r = await ask(); assert.equal(r.error, true); assert.equal(text('index.html'), 'front 3');
  assert.match(await (await fetch(site + '/update.php')).text(), /<title>Mondovelle updater/);
});

test('a site with https: the web host itself leads http there, but not the files for the certificate', () => {
  const src = fs.readFileSync(path.join(root, 'deploy/update.php'), 'utf8'), fn = src.slice(src.indexOf('function rules()'), src.indexOf('/** What a person sees.')), d = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-'));
  const go = codes => { fs.rmSync(path.join(d, '.htaccess'), { force: true }); fs.writeFileSync(path.join(d, 't.php'), `<?php $dir = '${d}'; $SITE = 'https://mondovelle.com'; $state = ['rules' => '']; $codes = ${JSON.stringify(codes)}; function fetch($u) { global $codes; return [array_shift($codes), '']; } function put($f, $t) { return file_put_contents($f, $t) !== false; }\n${fn}\necho rules(), ' ', rules();`); return spawnSync('php', [path.join(d, 't.php')]).stdout.toString(); }, text = () => fs.readFileSync(path.join(d, '.htaccess'), 'utf8');
  try {
    assert.equal(go([200]), 'https https'); assert.match(text(), /HTTPS\} !=on\nRewriteCond %\{HTTP:X-Forwarded-Proto\} !=https \[NC\]\nRewriteCond %\{REQUEST_URI\} !\^\/\\\.well-known\/\nRewriteRule \^ https:\/\/mondovelle\.com%\{REQUEST_URI\} \[R=301,L\]/);
    assert.equal(go([301, 200]), 'long long', 'the page leads to itself: without these lines, and not tried again at every call'); assert.ok(!/!=on/.test(text()));
  } finally { fs.rmSync(d, { recursive: true }); }
});

// Handing the packed site over when GitHub itself stumbles: old parts that cannot be removed never stop an edition, uploads are tried again.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const go = (gh) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-')); try {
  for (const x of ['bin', 'deploy', 'package']) fs.mkdirSync(path.join(d, x)); fs.copyFileSync(path.join(root, 'deploy/handover.sh'), path.join(d, 'deploy/handover.sh'));
  fs.writeFileSync(path.join(d, 'package/pages-new.zip'), 'x'); fs.writeFileSync(path.join(d, 'package/version.json'), '{"parts":[{"file":"pages-new.zip"}]}');
  const sh = (n, t) => fs.writeFileSync(path.join(d, 'bin', n), `#!/usr/bin/env bash\n${t}\n`, { mode: 0o755 }); sh('curl', 'exit 1'); sh('gh', `echo "$*" >> "${d}/calls"\ncase "$*" in *"--json assets"*) echo pages-old.zip;; ${gh} esac`);
  const r = spawnSync('bash', [path.join(d, 'deploy/handover.sh')], { env: { ...process.env, PATH: `${d}/bin:${process.env.PATH}`, GITHUB_REPOSITORY: 'a/b', PAUSE: '0' }, encoding: 'utf8' }); return { code: r.status, out: r.stdout, calls: fs.readFileSync(path.join(d, 'calls'), 'utf8') };
} finally { fs.rmSync(d, { recursive: true }); } };
test('an old part that GitHub does not remove stays for the next build and stops nothing', () => { const r = go('*delete-asset*) echo "HTTP 500" >&2; exit 1;;'); assert.equal(r.code, 0); assert.match(r.out, /sent {2}version\.json\nleft {2}pages-old\.zip/); });
test('normally the old part is removed', () => { const r = go(''); assert.equal(r.code, 0); assert.match(r.out, /gone {2}pages-old\.zip/); });
test('an upload is tried three times, and version.json never names a part that is missing', () => { const r = go('*"upload live pages-new"*) exit 1;;'); assert.notEqual(r.code, 0); assert.equal(r.calls.match(/upload live pages-new/g).length, 3); assert.ok(!r.calls.includes('upload live version.json')); });

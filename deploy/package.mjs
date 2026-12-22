#!/usr/bin/env node
// Packs the finished site for the web host. node deploy/package.mjs [dist] [out]
// One file holds the pages, one the photo library, and one each day's new photos, so the host only fetches what changed.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const TABLE = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n >>> 0; });
const crc32 = b => { let c = ~0; for (const x of b) c = c >>> 8 ^ TABLE[(c ^ x) & 255]; return ~c >>> 0; };
/** A plain zip file. Same content in, same bytes out: no dates, fixed order. */
export function zip(entries) {
  const body = [], index = []; let at = 0;
  for (const [name, data] of entries) {
    const n = Buffer.from(name), packed = /\.(webp|jpe?g|png|woff2)$/.test(name), d = packed ? data : zlib.deflateRawSync(data, { level: 9 }), h = Buffer.alloc(26);
    h.writeUInt16LE(20, 0); h.writeUInt16LE(0x800, 2); h.writeUInt16LE(packed ? 0 : 8, 4); h.writeUInt16LE(0, 6); h.writeUInt16LE(0x5a21, 8); h.writeUInt32LE(crc32(data), 10); h.writeUInt32LE(d.length, 14); h.writeUInt32LE(data.length, 18); h.writeUInt16LE(n.length, 22);
    const tail = Buffer.alloc(14); tail.writeUInt32LE(at, 10); body.push(Buffer.from('PK\x03\x04'), h, n, d); index.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), h, tail, n); at += 30 + n.length + d.length;
  }
  const dir = Buffer.concat(index), end = Buffer.alloc(22); end.write('PK\x05\x06', 'latin1'); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...body, dir, end]);
}
const walk = (d, base = d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name), base) : [path.relative(base, path.join(d, e.name)).split(path.sep).join('/')]).sort() : [];
/** Splits the site into parts: library, one per day of photos, and the pages last, so no page arrives before its pictures. */
export function parts(root, dist) {
  const pic = /\.(webp|jpe?g|png)$/, load = (dir, list, to = '') => list.map(f => [to + f, fs.readFileSync(path.join(dir, f))]), lib = path.join(root, 'src/photos'), live = path.join(root, 'data/photos'), days = {};
  for (const f of walk(live).filter(f => pic.test(f))) { const j = path.join(live, f.replace(/-\d+\.\w+$/, '.json')), t = fs.statSync(fs.existsSync(j) ? j : path.join(live, f)).mtime; (days['photos-' + t.toISOString().slice(0, 10)] ||= []).push(f); }
  const pages = walk(dist).filter(f => !f.startsWith('photos/') && !/(^|\/)\./.test(f)).sort((a, b) => (a === 'index.html') - (b === 'index.html') || (a < b ? -1 : 1));
  return [['library', load(lib, walk(lib).filter(f => pic.test(f)), 'photos/')], ...Object.keys(days).sort().map(d => [d, load(live, days[d].sort(), 'photos/')]), ['pages', load(dist, pages)]].filter(p => p[1].length);
}
export function pack(root, dist, out, now = Date.now()) {
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const list = parts(root, dist).map(([name, entries]) => { const z = zip(entries), sha = crypto.createHash('sha256').update(z).digest('hex'), file = `${name}-${sha.slice(0, 12)}.zip`; fs.writeFileSync(path.join(out, file), z); return { name, file, sha256: sha, bytes: z.length, count: entries.length }; });
  const v = { id: JSON.parse(fs.readFileSync(path.join(dist, 'data/edition.json'), 'utf8')).id, made: new Date(now).toISOString(), parts: list }; fs.writeFileSync(path.join(out, 'version.json'), JSON.stringify(v, null, 1)); return v;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), v = pack(root, path.resolve(root, process.argv[2] || 'dist'), path.resolve(root, process.argv[3] || 'package')); for (const p of v.parts) console.log(`${p.file.padEnd(38)} ${String(p.count).padStart(5)} files  ${(p.bytes / 1048576).toFixed(1)} MB`); }

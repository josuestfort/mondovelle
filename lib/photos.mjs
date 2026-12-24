// Finds a freely licensed photo for every story. First the subject itself, from Wikipedia and Wikimedia Commons;
// then the site's own small library, matched by keyword. Portraits, flags, maps and logos are left out.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { plain, trim } from './parse.mjs';
const WP = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&', CM = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&';
const FREE = /^(cc0|public domain|pd\b|cc by(-sa)? [1-4]\.\d)/i, NOPE = /map|flag|logo|seal|emblem|coat[ _]of|locator|diagram|chart|portrait|signature|montage|collage|poster|cover|screenshot|icon\b|painting|drawing|grave|attack|victim|crash|\bwar\b|destroy|corpse|mugshot|\bsign\b/i;
const PERSON = /\bborn\b|\(\d{4}[–-]|politician|president of|prime minister|minister of|actor|actress|singer|musician|rapper|footballer|player|writer|journalist|activist|businessm|businesswom|criminal|murder|killer|king of|queen of/i;
const COMMON = new Set('The A An How Why What When Where Who Watch Listen New In On At For From With After Before Is Are Can Could Should Two Three Four Five More Most Some All No Not My Your Our Their His Her This That These Those It As And But Or Of To By Up Inside Meet First Next Last'.split(' '));
/** What a one-word name must be before its picture is trusted. */
const GEO = /countr|city|town|village|capital|metropol|municipal|state (in|of)|province|district|region|island|archipelago|peninsula|river|lake|mountain|volcano|desert|sea\b|ocean|bay\b|continent|airport|bridge|building|telescope|spacecraft|space station|species|genus|bird|mammal|fish|frog|plant|reptile|insect|ethnic|people of/i;
const PLACE = /^(York|Hampshire|Jersey|Mexico|Zealand|Delhi|Orleans|England|Caledonia|Guinea|Brunswick|South)$/;
const sleep = ms => new Promise(r => setTimeout(r, ms)), chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

/** Names worth looking up: runs of capitalized words in a headline. */
export function subjects(title, text = '') {
  // a Headline In Title Case says nothing about names, so read the summary instead
  const w = title.split(/\s+/).slice(1).filter(x => x.length > 3), cased = w.length > 1 && w.filter(x => /^\W*[A-Z]/.test(x)).length / w.length >= .8, t = cased && text ? text.split(/(?<=[.?!])\s/)[0] : title;
  const out = []; for (const m of t.replace(/[‘’“”"]/g, ' ').matchAll(/(?:[A-Z][\p{L}'-]+)(?:\s+(?:of|the|and|de|la)\s+[A-Z][\p{L}'-]+|\s+[A-Z][\p{L}'-]+)*/gu)) { const w = m[0].split(' '); while (w.length && COMMON.has(w[0]) && !(w[0] === 'New' && PLACE.test(w[1] || ''))) w.shift();  while (/^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day$/.test(w.at(-1))) w.pop(); if (!w.length || w.join('').length < 4 || (w.length === 1 && m.index === 0)) continue; out.push(w.join(' ')); } return [...new Set(out)].sort((a, b) => b.split(' ').length - a.split(' ').length).slice(0, 4); }

export const library = root => { const f = path.join(root, 'src/photos/library.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).map(p => ({ ...p, re: new RegExp(p.when, 'i'), v: Object.fromEntries((p.sizes || [480, 960]).map(w => [w, `photos/${p.id}-${w}.webp`])) })) : []; };
const SAD = /\b(kill|dead(ly)?\b|deaths?\b|die[sd]?\b|dying|murder|execut(e|ion)|massacre|genocid|shoot(s|ing|er)|shot dead|bomb|air ?strikes?|missile|drone (attack|strike)|shelling|terror|suicid|hostage|kidnap|tortur|crash|collid|collision|victim|injur|wound|explosion|blast|assassin|slain|famine|collapse|rape\b|raped|abus|flood|wildfire|war\b|punishment)/i;
const LOSS = /\b(kill(s|ed|ing)?|murder\w*|massacre\w*|suicid\w*|died|deaths?)\b/i;
/** Library photos for a story, best first. News of a death or a disaster gets a picture only of the very place that it names. */
const pick = (s, lib) => {
  const t = ` ${s.title || s.topic || ''} `, x = ` ${s.text || ''} `, event = !!s.refs, sad = s.sad = SAD.test(event ? t + x : t) || LOSS.test(x), abroad = event || /^(globalvoices|mongabay)$/.test(s.src || '');
  const l = lib.filter(p => !(p.us && abroad) && (sad ? p.near && new RegExp(p.near, 'i').test(t + x) : !event || p.near || p.rank > 2))
    .map(p => ({ p, n: (p.re.test(t) ? 3 : !p.title && p.re.test(x) ? 1 : 0) * (p.rank || 1) })).filter(o => o.n).map(o => ({ ...o, n: o.n + (o.p.section === s.section ? .5 : 0) })).sort((a, b) => b.n - a.n);
  s.sure = l[0]?.n >= 9 || (event && l[0]?.p.rank > 3); return l.map(o => o.p);
};

export async function photos({ root, ed, net, bin, offline, log = console.log, limit = 26 }) {
  const lib = library(root), mine = ed.own || [], all = [...new Set([ed.lead, ...ed.ranked, ...ed.briefs, ...mine])].filter(Boolean), dir = path.join(root, 'data/photos'), idx = path.join(dir, 'index.json');
  for (const s of all) s.pics = s.breaking ? [] : pick(s, lib).slice(0, 6); // breaking news shows only a photo that its author chose: an archive picture could be taken for the event
  if (!offline && net) try { await live(); } catch (e) { log(`  ✗ photos         ${e.message}; using the library`); }
  for (const s of mine) for (const x of [s.photo, ...s.inside].filter(Boolean)) try {
    const p = await named(x.name); x.pic = { ...p, alt: x.caption || p.alt || '', by: x.credit || p.by || '', ...(p.h > p.w ? { pos: '50% 20%' } : {}) }; // the upper part of an upright picture matters most
    if (x === s.photo) { x.pic.share = await shared(p); s.pics = [x.pic, ...s.pics.filter(q => q.id !== p.id)]; }
  } catch (e) { log(`  ✗ photo          ${x.name}: ${e.message}`); }
  // an article that waits for its day has its photos ready beforehand, and a wrong name shows up early
  for (const n of mine.soon || []) try { await named(n); log(`  ✓ photo          ${n} is ready for a later article`); } catch (e) { log(`  ✗ photo          ${n}, for a later article: ${e.message}`); }
  ed.potd = await day().catch(() => null);
  return ed;

  async function live() {
    fs.mkdirSync(dir, { recursive: true }); const known = fs.existsSync(idx) ? JSON.parse(fs.readFileSync(idx, 'utf8')) : {}, week = 7 * 864e5, now = ed.now;
    const front = [...new Set([ed.lead, ...ed.ranked.slice(0, 40), ...ed.digest, ...mine.filter(s => !s.photo)])].filter(s => !s.breaking), names = new Map(front.map(s => [s, s.refs ? [...new Set([s.page, ...(s.links || [])])].filter(n => n && /^[^a-z]/.test(n)).slice(0, 5) : subjects(s.title, s.text)]));
    const linked = new Set(ed.briefs.flatMap(b => [b.page, ...(b.links || [])])), ask = [...new Set([...names.values()].flat())].filter(n => !(known[n] && now - known[n].at < week)), found = {};
    for (const part of chunk(ask, 40)) {
      const j = JSON.parse(await net(`${WP}prop=pageimages|description|categories&piprop=name&pilimit=50&cllimit=50&clcategories=${encodeURIComponent('Category:Living people')}&titles=${encodeURIComponent(part.join('|'))}`)).query || {};
      const to = new Map([...(j.normalized || []), ...(j.redirects || [])].map(r => [r.from, r.to])), end = n => { for (let i = 0; i < 4 && to.has(n); i++) n = to.get(n); return n; }, by = new Map((j.pages || []).map(p => [p.title, p]));
      for (const n of part) { const p = by.get(end(n)); found[n] = p?.pageimage && /\.jpe?g$/i.test(p.pageimage) && !p.categories?.length && !PERSON.test(p.description || '') && !NOPE.test(p.pageimage.replace(/_/g, ' ')) && (n.includes(' ') || linked.has(n) || GEO.test(p.description || '')) ? { file: p.pageimage, title: p.title, geo: GEO.test(p.description || '') } : null; }
      await sleep(1200);
    }
    const files = [...new Set(Object.values(found).filter(Boolean).map(f => f.file))], info = {};
    for (const part of chunk(files, 40)) { Object.assign(info, read(await net(`${CM}prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist&titles=${encodeURIComponent(part.map(f => 'File:' + f).join('|'))}`))); await sleep(1200); }
    for (const [n, f] of Object.entries(found)) known[n] = { at: now, geo: !!f?.geo, pic: f && info[f.file.replace(/_/g, ' ')] ? { ...info[f.file.replace(/_/g, ' ')], alt: f.title } : null };
    // the subject's own photo comes first, unless the library shows exactly what the headline is about
    let got = 0; const seen = new Set();
    for (const [s, list] of names) for (const n of list) { const p = known[n]?.pic; if (!p || (s.sad && !known[n].geo)) continue; if (got < limit || kept(p)) { const k = await fetchPhoto(p); if (k === 'new') got++; if (k) { s.pics.splice(s.sure && (s.refs || !n.includes(' ')) ? 1 : 0, 0, local(p)); seen.add(p.id); break; } } }
    fs.writeFileSync(idx, JSON.stringify(known)); log(`  ✓ photos         ${seen.size} subjects, ${got} new`);
    // a photo nobody has used for a month goes, and its note with it
    for (const f of fs.readdirSync(dir)) if (/\.(webp|jpg)$/.test(f) && now - fs.statSync(path.join(dir, f)).mtimeMs > 30 * 864e5) for (const x of [f, f.replace(/-\d+\.\w+$/, '.json')]) fs.rmSync(path.join(dir, x), { force: true });
  }
  /** The photo that one of your own articles asks for: a file in content/photos, a picture of the library, or a file on Wikimedia Commons. */
  async function named(want) {
    const box = path.join(root, 'content/photos'), same = (a, b) => a.toLowerCase().replace(/[ _]+/g, ' ') === b.toLowerCase().replace(/[ _]+/g, ' ');
    let name = /^https?:/i.test(want) ? want.replace(/[?#].*$/, '') : want; try { name = decodeURIComponent(name); } catch { /* a name with a % sign in it */ } name = name.replace(/^.*\//, '').replace(/^File:/i, '').replace(/^\d+px-/, '').replace(/_/g, ' ').trim();
    const here = fs.existsSync(box) && fs.readdirSync(box).find(f => same(f, name)); if (here) { const b = fs.readFileSync(path.join(box, here)), p = { id: 'm' + crypto.createHash('sha1').update(b).digest('hex').slice(0, 12), ...await size(b) }; await store(p, b); await shared(p, b); return local(p); }
    const l = lib.find(p => p.id === want); if (l) return l; if (!/\.(jpe?g|png|webp|tiff?)$/i.test(name)) throw new Error('there is no picture with this name in content/photos or in the library');
    const known = fs.existsSync(idx) ? JSON.parse(fs.readFileSync(idx, 'utf8')) : {}, old = known['own:' + name]; let p = old?.pic;
    if (!offline && net && !(p && ed.now - old.at < 30 * 864e5)) try {
      const q = Object.values(read(await net(`${CM}prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist|ImageDescription&titles=${encodeURIComponent('File:' + name)}`)))[0]; await sleep(1200);
      if (!q) throw new Error('Wikimedia Commons has no picture with this name under a free license'); p = { ...q, alt: trim(q.desc, 160) }; fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(idx, JSON.stringify({ ...known, ['own:' + name]: { at: ed.now, pic: p } }));
    } catch (e) { if (!p) throw e; }
    if (!p || !(kept(p) || (!offline && net)) || !await fetchPhoto(p, true)) throw new Error('it could not be fetched this time'); return local(p);
  }
  /** A JPEG for links that people share, because some apps show no WebP there. Google asks for a width of 1200. */
  async function shared(p, b) {
    const f = `${p.id}-1200.jpg`, to = path.join(dir, f), have = fs.existsSync(to); if (have) fs.utimesSync(to, new Date(ed.now), new Date(ed.now));
    try {
      const sharp = (await import('sharp')).default; if (!have) { fs.mkdirSync(dir, { recursive: true }); const from = b || (!offline && bin && p.url ? await bin(p.url) : null) || fs.readFileSync(path.join(p.dir === 'data' ? dir : path.join(root, 'src/photos'), `${p.id}-960.webp`)); await sharp(from).rotate().resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toFile(to); }
      const m = await sharp(to).metadata(); return { f: 'photos/' + f, w: m.width, h: m.height };
    } catch { return null; }
  }
  async function size(b) { try { const m = await (await import('sharp')).default(b).metadata(), side = (m.orientation || 1) > 4; return side ? { w: m.height, h: m.width } : { w: m.width, h: m.height }; } catch { return { w: 1200, h: 800 }; } }
  function read(t) { const o = {}; for (const p of JSON.parse(t).query?.pages || []) { const i = p.imageinfo?.[0], x = i?.extmetadata; if (!i || !x || !FREE.test(x.LicenseShortName?.value || '') || /contact me|before commercial|protected by copyright/i.test(plain(x.Artist?.value || ''))) continue; const by = author(x.Artist?.value || '') || 'Unknown author'; o[p.title.replace(/^File:/, '')] = { id: 'w' + p.pageid, w: i.width, h: i.height, url: i.thumburl || i.url, by, lic: x.LicenseShortName.value, licUrl: x.LicenseUrl?.value || '', page: i.descriptionurl, desc: plain(x.ImageDescription?.value || '') }; } return o; }
  function author(h) { const a = h.match(/licensetpl_attr[^>]*>([\s\S]*?)<\/span>/) || h.match(/title="(?:d:|en:|wikipedia:|w:en:)?User:[^"]*"[^>]*>([^<]+)</); return plain(a ? a[1] : h).replace(/^(photo )?credit:?\s*/i, '').slice(0, 70); }
  /** The picture's files, if all of them are here. */
  function kept(p) { try { const l = Object.values(JSON.parse(fs.readFileSync(path.join(dir, p.id + '.json'), 'utf8'))).map(f => path.join(dir, path.basename(f))); return l.length && l.every(f => fs.existsSync(f)) ? l : null; } catch { return null; } }
  function local(p) { return { ...p, dir: 'data', v: JSON.parse(fs.readFileSync(path.join(dir, p.id + '.json'), 'utf8')) }; }
  /** Download once, one at a time, and shrink with sharp when it is installed. */
  async function fetchPhoto(p, any) {
    const j = path.join(dir, p.id + '.json'); if (kept(p)) { for (const f of kept(p)) fs.utimesSync(f, new Date(ed.now), new Date(ed.now)); return 'old'; } if (!any && (p.w < 1200 || p.w / p.h < 1.2 || p.w / p.h > 2.6)) return null;
    const b = await bin(p.url); await sleep(1500); if (!b || b.length < 8e3) return null; await store(p, b); return 'new';
  }
  /** Two sizes of a picture, the right way up and without the camera's notes, such as the place where it was taken. */
  async function store(p, b) {
    if (kept(p)) { for (const f of kept(p)) fs.utimesSync(f, new Date(ed.now), new Date(ed.now)); return; } fs.mkdirSync(dir, { recursive: true });
    const v = {}; let sharp; try { sharp = (await import('sharp')).default; } catch { /* optional */ }
    if (sharp) for (const w of [480, 960]) { await sharp(b).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 74 }).toFile(path.join(dir, `${p.id}-${w}.webp`)); v[w] = `photos/${p.id}-${w}.webp`; } else { fs.writeFileSync(path.join(dir, p.id + '-1280.jpg'), b); v[1280] = `photos/${p.id}-1280.jpg`; }
    fs.writeFileSync(path.join(dir, p.id + '.json'), JSON.stringify(v));
  }
  /** Wikimedia Commons picture of the day. */
  async function day() {
    const f = path.join(root, 'src/photos/potd.json'); if (offline || !net) return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
    fs.mkdirSync(dir, { recursive: true }); const p = Object.values(read(await net(`${CM}generator=images&titles=Template:Potd/${ed.iso}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist|ImageDescription`))).find(p => /\.(jpe?g|png|webp)/i.test(p.url)); if (!p) return null;
    if (!await fetchPhoto(p, true)) return null; const say = p.desc.replace(/ - /g, ' – '), [first, ...more] = say.split(/(?<=[.!?])\s+(?=[A-Z])/), title = !first ? 'Picture of the day' : first.length > 110 ? trim(first, 105) : first.replace(/\.$/, ''), text = first.length > 110 ? say : more.join(' ');
    return { ...local(p), title, alt: say.slice(0, 180) || 'Picture of the day', text: trim(text, 320) };
  }
}

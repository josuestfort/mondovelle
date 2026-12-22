// Haiti news: posts that are prepared several times a day (content/haiti). This file says what a post may be about, which sources count,
// and what it must pass before it goes online. The build checks again: a post that fails, or that Josué has not approved, is never shown.
import fs from 'node:fs'; import path from 'node:path'; import { front } from './markdown.mjs'; import * as A from '../src/js/lib/almanac.js';

/** Subjects, and the section of the site where a post also appears. */
export const LABELS = { Politics: 'politics', Justice: 'politics', Security: 'world', Society: 'world', Diaspora: 'world', Education: 'world', Economy: 'business', Agriculture: 'environment', Environment: 'environment', Health: 'health', Culture: 'culture', Sport: 'culture', Science: 'science' };
/** Since this moment a post goes online only after Josué has read it and said yes. The publishing tool then adds his name and the time of his yes. */
export const APPROVAL = { since: '2026-12-22 16:00', by: 'Josué St Fort' };
/** Does this post still wait for his yes? */
export const waits = k => String(k.date || '') >= APPROVAL.since && !(k.author && /^20\d\d-\d\d-\d\d \d\d:\d\d$/.test(k.approved || ''));
/** The subjects of each run, by the hour in Haiti, so that two drafts that wait for a yes are never about the same thing. */
export const TURNS = [['Economy', 'Agriculture'], ['Health', 'Environment', 'Science'], ['Politics', 'Justice'], ['Education', 'Society'], ['Culture', 'Sport', 'Diaspora'], ['Security', 'Politics']];
/** News agencies, newsrooms that sign their work, and public bodies. Every post needs at least one of them. */
export const TRUSTED = `apnews.com reuters.com afp.com france24.com rfi.fr bbc.com bbc.co.uk aljazeera.com theguardian.com nytimes.com washingtonpost.com wsj.com miamiherald.com npr.org pbs.org cnn.com cbsnews.com abcnews.go.com nbcnews.com usatoday.com bloomberg.com ft.com economist.com lemonde.fr liberation.fr lefigaro.fr radio-canada.ca cbc.ca lapresse.ca ledevoir.com elpais.com euronews.com dw.com letemps.ch voanews.com insightcrime.org thenewhumanitarian.org mongabay.com globalvoices.org
lenouvelliste.com haitiantimes.com alterpresse.org ayibopost.com
un.org ohchr.org unocha.org reliefweb.int unicef.org wfp.org fao.org who.int paho.org iom.int undp.org unhcr.org unesco.org unfpa.org unwomen.org unep.org worldbank.org imf.org iadb.org oas.org caricom.org europa.eu state.gov usembassy.gov usda.gov noaa.gov nasa.gov usgs.gov fews.net ipcinfo.org hrw.org amnesty.org msf.org doctorswithoutborders.org ifrc.org icrc.org pih.org fifa.com concacaf.com
gouv.ht brh.ht cephaiti.ht ihsi.ht ueh.edu.ht`.split(/\s+/);
const SOCIAL = /(^|\.)(facebook\.com|fb\.watch|x\.com|twitter\.com|t\.co|tiktok\.com|instagram\.com|threads\.(net|com)|youtube\.com|youtu\.be|whatsapp\.com|wa\.me|t\.me|telegram\.org|reddit\.com|wikipedia\.org|mondovelle\.com)$/i;
const host = u => { try { return new URL(u).hostname.replace(/^(www|m|en|fr|amp|news|mail)\./, ''); } catch { return ''; } }, on = (h, d) => h === d || h.endsWith('.' + d);
/** "ohchr.org" and "news.un.org" stay apart, "edition.cnn.com" and "cnn.com" do not. */
const site = h => TRUSTED.find(d => on(h, d)) || h.split('.').slice(/\.(com?|org|gov|net|edu|gouv|go)\.[a-z]{2}$/.test(h) ? -3 : -2).join('.');
export const trusted = u => TRUSTED.some(d => on(host(u), d));
const words = t => t.trim().split(/\s+/).filter(Boolean).length, plain = md => md.replace(/\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, '$1').replace(/^#+ /gm, '').replace(/^[-*] /gm, '').replace(/[*`]/g, '');
const key = t => new Set(t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !/^(haiti|haitian|haitians|with|from|after|says|over|into|this|that|what|will|have|been)$/.test(w))), alike = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.max(3, Math.min(a.size, b.size)); };
export const links = body => [...body.matchAll(/\[([^\]]+)\]\(((?:[^\s()]|\([^\s()]*\))+)\)/g)].map(m => ({ text: m[1], url: m[2] }));

export const pictures = root => { const f = path.join(root, 'content/haiti/photos.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []; };
/** The files of all posts: content/haiti/2026-12/name.md */
export const files = root => { const d = path.join(root, 'content/haiti'); return fs.existsSync(d) ? fs.readdirSync(d).filter(m => /^20\d\d-\d\d$/.test(m)).sort().flatMap(m => fs.readdirSync(path.join(d, m)).filter(f => /\.md$/i.test(f)).sort().map(f => `content/haiti/${m}/${f}`)) : []; };
/** What earlier posts were about, newest first. */
export function posts(root, when, tz) { return files(root).map(f => { const { meta, body } = front(fs.readFileSync(path.join(root, f), 'utf8')); return { file: f, title: meta.title || '', label: meta.label || '', photo: meta.photo || '', waits: waits(meta), t: when(meta.date, tz), urls: links(body).map(l => l.url) }; }).filter(p => p.t).sort((a, b) => b.t - a.t); }

/** Everything that is wrong with a post, in plain words. An empty list means that it may go online. With "again", the rules about timing are left out: for the build, and for corrections. With "must", it needs Josué's yes: for the build, and for publishing. */
export function check(raw, { now = Date.now(), t = NaN, past = [], photos = [], again = false, must = false } = {}) {
  const { meta: k, body: b } = front(raw), body = b.trim(), bad = [], no = s => bad.push(s), text = plain(body), n = words(text), L = links(body), title = k.title || '', H = 36e5;
  if (title.length < 25 || title.length > 105) no(`the title has ${title.length} characters; it needs 25 to 105`); if (/[.!]$|\bBREAKING\b|^[^a-z]*$/.test(title)) no('the title shouts or ends with a period');
  if (!k.desc || k.desc.length < 60 || k.desc.length > 220) no(`the description (desc) has ${(k.desc || '').length} characters; it needs 60 to 220`);
  if (!LABELS[k.label]) no(`the label must be one of: ${Object.keys(LABELS).join(', ')}`);
  for (const x of Object.keys(k)) if (!['title', 'desc', 'label', 'date', 'photo', 'updated', 'lang', 'author', 'approved'].includes(x)) no(`the line "${x}" does not belong at the top of a post`);
  if (k.author && k.author !== APPROVAL.by) no(`the line "author" can only name ${APPROVAL.by}`); if (must && waits(k)) no('Josué has not approved it yet');
  if (k.photo && !photos.some(p => p.id === k.photo)) no(`"${k.photo}" is not in content/haiti/photos.json; use an id from there or leave the line out`);
  if (n < 230 || n > 950) no(`the text has ${n} words; it needs 230 to 950`); if (body.split(/\n{2,}/).length < 4) no('the text needs at least four paragraphs'); if (/^# /m.test(body)) no('the title stands at the top, not in the text; use ## for headings');
  if (/<[a-z!/]|!\[|\{\{/i.test(body)) no('the text holds HTML, a picture or a chart; only plain text, headings, lists and links are allowed'); if (/\b(TODO|TBD|XXX|lorem ipsum)\b|\[[^\]]*\](?!\()/.test(body)) no('the text holds something unfinished in brackets');
  if (/[—―]|\s--\s/.test(raw)) no('the text holds a long dash; use a comma, a colon or a new sentence');
  for (const q of text.matchAll(/[“"«]\s*([^”"»]{20,}?)\s*[”"»]/g)) if (words(q[1]) > 14) no(`a quotation has ${words(q[1])} words; 14 is the limit: “${q[1].slice(0, 50)}…”`);
  if (/\b(told|tells) Mondovelle\b|\bMondovelle (has )?(learned|obtained|seen|visited|spoke)|\bour (reporter|correspondent|sources?|team)\b|\bwe (spoke|visited|learned|obtained|interviewed)\b/i.test(text)) no('the text claims reporting of our own; Mondovelle has no reporter in Haiti');
  const real = L.filter(l => /^https?:\/\//.test(l.url) && !SOCIAL.test(host(l.url))), sites = new Set(real.map(l => site(host(l.url))));
  for (const l of L) { if (!/^https:\/\//.test(l.url) && !/^\/[a-z]/.test(l.url)) no(`this link is not a full https address: ${l.url}`); if (/^https?:/.test(l.url) && SOCIAL.test(host(l.url)) && !on(host(l.url), 'mondovelle.com')) no(`a social network or Wikipedia is not a source: ${l.url}`); if (words(l.text) > 14) no(`the words of a link are too long: “${l.text.slice(0, 50)}…”`); }
  if (new Set(real.map(l => l.url)).size < 2 || sites.size < 2) no('the text needs links to at least two reports from two different newsrooms or public bodies'); if (real.length < 3) no('the text needs at least three links to its sources'); if (!real.some(l => trusted(l.url))) no('none of the links leads to a trusted source (the list is in lib/haiti.mjs)');
  if (again) return bad;
  if (!t) no('the date is missing; write it like 2026-12-22 15:30, New York time'); else if (Math.abs(now - t) > H) no('the date must be the present time, New York time');
  const day = past.filter(p => now - p.t < 24 * H); if (day.length >= 8) no('there are eight posts in the last 24 hours already');
  if (k.label === 'Security' && day.filter(p => p.label === 'Security').length >= 2) no('there are two posts about security in the last 24 hours already; choose another subject');
  const same = past.filter(p => now - p.t < 14 * 24 * H).find(p => alike(key(p.title), key(title)) > .7); if (same) no(`it looks like an earlier post: “${same.title}”; write about something else, or update that post`);
  const twin = past.slice(0, 40).find(p => { const u = new Set(real.map(l => l.url)); return p.urls.length && [...u].every(x => p.urls.includes(x)); }); if (twin) no(`all of its sources were used before, in “${twin.title}”`);
  if (k.photo && past.slice(0, 6).some(p => p.photo === k.photo)) no(`the photo "${k.photo}" stands beside one of the last six posts; take another one`);
  return bad;
}
/** The present time as it stands at the top of a post. */
export const stamp = (now, tz) => { const p = A.partsIn(now, tz), two = n => String(n).padStart(2, '0'); return `${p.y}-${two(p.m)}-${two(p.d)} ${two(p.h)}:${two(p.min)}`; };
/** What the next post needs to know: the time, what was written lately, which subjects have waited longest, and which photos are free. */
export function brief(root, { now, tz, when }) {
  const past = posts(root, when, tz), pics = pictures(root), used = new Set(past.slice(0, 6).map(p => p.photo)), time = stamp(now, tz), turn = TURNS[Math.floor(+time.slice(11, 13) / 4)], ago = t => { const h = (now - t) / 36e5; return h < 48 ? `${Math.round(h)} h ago` : `${Math.round(h / 24)} days ago`; };
  const last = Object.fromEntries(Object.keys(LABELS).map(l => [l, past.find(x => x.label === l)?.t || 0])), order = Object.keys(LABELS).sort((a, b) => last[a] - last[b]);
  return `NOW: ${time} (New York and Haiti time)
WRITE TO: content/haiti/${time.slice(0, 7)}/short-name-in-english.md   (small letters, digits and hyphens; the name becomes the address)

POSTS OF THE LAST TEN DAYS (${past.length} in all)
${past.filter(x => now - x.t < 10 * 864e5).map(x => `- ${ago(x.t)} | ${x.label} | ${x.title} | photo ${x.photo || 'none'} | ${x.file}${x.waits ? ' | NOT ONLINE, it waits for his yes' : ''}`).join('\n') || '- none yet'}

SUBJECTS FOR THIS RUN: ${order.filter(l => turn.includes(l)).join(', ')}. Another subject only if there is no real news about these.

ALL SUBJECTS, the ones that have waited longest first
${order.map(l => `- ${l}: ${last[l] ? ago(last[l]) : 'never'}`).join('\n')}

PHOTOS THAT ARE FREE NOW (id: what it shows). The caption, the author and the license are added by the site.
${pics.filter(x => !used.has(x.id)).map(x => `- ${x.id}: ${x.say} [${x.for}]`).join('\n')}

HOW A POST LOOKS
---
title: Twenty-five to 105 characters, no period at the end
desc: One or two sentences of 60 to 220 characters that say what the post is about.
label: Agriculture
date: ${time}
photo: an-id-from-the-list-above
---
First paragraph: what happened, where, when, and [who reports it](https://address-of-the-report).

More paragraphs, with [links to the other sources](https://another-address).

## What it means

...

## What is not known yet

...`;
}

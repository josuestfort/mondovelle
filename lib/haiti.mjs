// The two desks whose texts wait for Josué's yes: news about Haiti, one post a day (content/haiti), and news of the day, one piece
// for every section and five more from around the world (content/news). This file says what a text may be about, which sources count, and what it must pass before it
// goes online. The build checks again: a text that fails, or that Josué has not approved, is never shown.
import fs from 'node:fs'; import path from 'node:path'; import { front } from './markdown.mjs'; import * as A from '../src/js/lib/almanac.js';

/** Subjects, and the section of the site where a post also appears. */
export const LABELS = { Politics: 'politics', Justice: 'politics', Security: 'world', Society: 'world', Diaspora: 'world', Education: 'world', Economy: 'business', Agriculture: 'environment', Environment: 'environment', Health: 'health', Culture: 'culture', Sport: 'culture', Science: 'science' };
/** The sections of the site, which are the subjects of the news desk. */
export const NEWS = { World: 'world', Politics: 'politics', Business: 'business', Science: 'science', Environment: 'environment', Health: 'health', Culture: 'culture' };
/** What differs between the desks: the folder, the line at the top that names the subject, the length, the links, and how many a day at the most (each: for one section). */
export const DESKS = {
  haiti: { dir: 'content/haiti', line: 'label', kinds: LABELS, min: 230, max: 950, links: 3, day: 8, top: ['title', 'desc', 'label', 'breaking', 'date', 'photo', 'hashtags', 'updated', 'lang', 'author', 'approved'] },
  news: { dir: 'content/news', line: 'section', kinds: NEWS, min: 180, max: 600, links: 2, day: 36, each: 6, top: ['title', 'desc', 'section', 'breaking', 'date', 'photo', 'caption', 'credit', 'hashtags', 'updated', 'author', 'approved'] }
};
/** Breaking news, for both desks: a short first report on something large that has just happened (content/news/BREAKING.md). It is marked in red and stands first for some hours after it went online or was last updated, and never longer than a day. */
export const BREAKING = { min: 90, max: 350, links: 2, day: 4 }, HOT = { hours: 6, most: 24 }, UNKNOWN = '## What is not known yet', isBreaking = k => /^yes$/i.test(k.breaking || '');
/** Until when a text counts as breaking news; 0 for every other text. */
export const hotUntil = s => s?.breaking ? Math.min((s.upd || s.t) + HOT.hours * 36e5, s.t + HOT.most * 36e5) : 0;
/** Since this moment a post goes online only after Josué has read it and said yes. The publishing tool then adds the time of his yes. The texts are signed with the name of the site; "by" is the only other signature, and it stands above a text only when he has asked for it (his decision of December 23, 2026, 9:57 AM). */
export const APPROVAL = { since: '2026-12-22 16:00', by: 'Josué St Fort' };
/** Does this post still wait for his yes? */
export const waits = k => String(k.date || '') >= APPROVAL.since && !/^20\d\d-\d\d-\d\d \d\d:\d\d$/.test(k.approved || '');
/** News agencies, newsrooms that sign their work, and public bodies. Every post needs at least one of them. */
export const TRUSTED = `apnews.com reuters.com afp.com france24.com rfi.fr bbc.com bbc.co.uk aljazeera.com theguardian.com nytimes.com washingtonpost.com wsj.com miamiherald.com npr.org pbs.org cnn.com cbsnews.com abcnews.go.com nbcnews.com usatoday.com bloomberg.com ft.com economist.com lemonde.fr liberation.fr lefigaro.fr radio-canada.ca cbc.ca lapresse.ca ledevoir.com elpais.com euronews.com dw.com letemps.ch voanews.com insightcrime.org thenewhumanitarian.org mongabay.com globalvoices.org
lenouvelliste.com haitiantimes.com alterpresse.org ayibopost.com
un.org ohchr.org unocha.org reliefweb.int unicef.org wfp.org fao.org who.int paho.org iom.int undp.org unhcr.org unesco.org unfpa.org unwomen.org unep.org worldbank.org imf.org iadb.org oas.org caricom.org europa.eu state.gov usembassy.gov usda.gov noaa.gov nasa.gov usgs.gov fews.net ipcinfo.org hrw.org amnesty.org msf.org doctorswithoutborders.org ifrc.org icrc.org pih.org fifa.com concacaf.com
gouv.ht brh.ht cephaiti.ht ihsi.ht ueh.edu.ht
espn.com cnbc.com space.com politico.com politico.eu axios.com thehill.com time.com csmonitor.com theconversation.com kffhealthnews.org statnews.com nature.com science.org scientificamerican.com newscientist.com carbonbrief.org insideclimatenews.org variety.com nikkei.com scmp.com straitstimes.com thehindu.com indianexpress.com dawn.com thedailystar.net rappler.com inquirer.net manilatimes.net thejakartapost.com japantimes.co.jp yna.co.kr abc.net.au smh.com.au rnz.co.nz theglobeandmail.com thestar.com irishtimes.com irishnews.com rte.ie usnews.com independent.co.uk telegraph.co.uk sky.com spiegel.de zeit.de swissinfo.ch elpais.com.co eltiempo.com lanacion.com.ar folha.uol.com.br kyivindependent.com timesofisrael.com middleeasteye.net arabnews.com aa.com.tr africanews.com theafricareport.com mg.co.za news24.com premiumtimesng.com nation.africa
cdc.gov nih.gov fda.gov epa.gov bls.gov bea.gov census.gov federalreserve.gov treasury.gov sec.gov justice.gov supremecourt.gov congress.gov whitehouse.gov esa.int jaxa.jp eso.org cern.ch wmo.int ipcc.ch iucn.org iea.org oecd.org wto.org bis.org nato.int icj-cij.org icc-cpi.int olympics.com nba.com uefa.com spacex.com ecb.europa.eu gov.uk canada.ca`.split(/\s+/);
const SOCIAL = /(^|\.)(facebook\.com|fb\.watch|x\.com|twitter\.com|t\.co|tiktok\.com|instagram\.com|threads\.(net|com)|youtube\.com|youtu\.be|whatsapp\.com|wa\.me|t\.me|telegram\.org|reddit\.com|wikipedia\.org|mondovelle\.com)$/i;
const host = u => { try { return new URL(u).hostname.replace(/^(www|m|en|fr|amp|news|mail)\./, ''); } catch { return ''; } }, on = (h, d) => h === d || h.endsWith('.' + d);
/** "ohchr.org" and "news.un.org" stay apart, "edition.cnn.com" and "cnn.com" do not. */
const site = h => TRUSTED.find(d => on(h, d)) || h.split('.').slice(/\.(com?|org|gov|net|edu|gouv|go)\.[a-z]{2}$/.test(h) ? -3 : -2).join('.');
export const trusted = u => TRUSTED.some(d => on(host(u), d));
const words = t => t.trim().split(/\s+/).filter(Boolean).length, plain = md => md.replace(/\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, '$1').replace(/^#+ /gm, '').replace(/^[-*] /gm, '').replace(/[*`]/g, '');
const key = t => new Set(t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !/^(haiti|haitian|haitians|with|from|after|says|over|into|this|that|what|will|have|been)$/.test(w))), alike = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.max(3, Math.min(a.size, b.size)); };
export const links = body => [...body.matchAll(/\[([^\]]+)\]\(((?:[^\s()]|\([^\s()]*\))+)\)/g)].map(m => ({ text: m[1], url: m[2] }));

export const pictures = root => { const f = path.join(root, 'content/haiti/photos.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []; };
/** The files of all posts of a desk: content/haiti/2026-12/name.md */
export const files = (root, desk = 'haiti') => { const { dir } = DESKS[desk], d = path.join(root, dir); return fs.existsSync(d) ? fs.readdirSync(d).filter(m => /^20\d\d-\d\d$/.test(m)).sort().flatMap(m => fs.readdirSync(path.join(d, m)).filter(f => /\.md$/i.test(f)).sort().map(f => `${dir}/${m}/${f}`)) : []; };
/** What earlier posts were about, newest first. */
export function posts(root, when, tz, desk = 'haiti') { return files(root, desk).map(f => { const { meta, body } = front(fs.readFileSync(path.join(root, f), 'utf8')); return { file: f, title: meta.title || '', desc: meta.desc || '', label: meta[DESKS[desk].line] || '', photo: /^none$/i.test(meta.photo || '') ? '' : meta.photo || '', breaking: isBreaking(meta), waits: waits(meta), t: when(meta.date, tz), upd: when(meta.updated, tz) || 0, urls: links(body).map(l => l.url) }; }).filter(p => p.t).sort((a, b) => b.t - a.t); }

/** The hashtags for the page on Facebook, as they stand at the top of a text: "hashtags: Haiti, SoupJoumou". Two to four: Facebook shows posts with many or unfitting ones to fewer people (content/FACEBOOK.md). */
const TAGS = { min: 2, max: 4 }, HOLLOW = /^(news|breaking|breakingnews|viral|trending|follow|followme|like|share|fyp|foryou|explore|mondovelle)$/i, tagList = v => String(v || '').split(/[\s,#]+/).filter(Boolean), tagFits = x => /^\p{Lu}[\p{L}\d]{1,29}$/u.test(x) && !HOLLOW.test(x);
export const hashtags = v => tagList(v).filter((x, i, a) => tagFits(x) && a.findIndex(y => y.toLowerCase() === x.toLowerCase()) === i).slice(0, TAGS.max);
/** Everything that is wrong with a post, in plain words. An empty list means that it may go online. With "again", the rules about timing are left out: for the build, and for corrections. With "must", it needs Josué's yes: for the build, and for publishing. */
export function check(raw, { now = Date.now(), t = NaN, past = [], photos = [], again = false, must = false, desk = 'haiti' } = {}) {
  const { meta: k, body: b } = front(raw), brk = isBreaking(k), D = { ...DESKS[desk], ...(brk ? BREAKING : {}) }, kind = k[D.line], body = b.trim(), bad = [], no = s => bad.push(s), text = plain(body), n = words(text), L = links(body), title = k.title || '', H = 36e5;
  if (title.length < 25 || title.length > 105) no(`the title has ${title.length} characters; it needs 25 to 105`); if (/[.!]$|\bBREAKING\b|^[^a-z]*$/.test(title)) no('the title shouts or ends with a period');
  if (!k.desc || k.desc.length < 60 || k.desc.length > 220) no(`the description (desc) has ${(k.desc || '').length} characters; it needs 60 to 220`);
  if (!D.kinds[kind]) no(`the ${D.line} must be one of: ${Object.keys(D.kinds).join(', ')}`);
  for (const x of Object.keys(k)) if (!D.top.includes(x)) no(`the line "${x}" does not belong at the top of a post`);
  if (k.author && k.author !== APPROVAL.by) no(`the line "author" can only name ${APPROVAL.by}`); if (must && waits(k)) no('Josué has not approved it yet');
  const bare = /^none$/i.test(k.photo || ''); if (k.photo && !bare && !photos.some(p => p.id === k.photo)) { if (desk === 'haiti') no(`"${k.photo}" is not in content/haiti/photos.json; use an id from there`); else if (!/\.(jpe?g|png)$/i.test(k.photo)) no(`"${k.photo}" is neither an id of the site's library (the brief lists them) nor the name of a photo on Wikimedia Commons`); else if (!k.caption || k.caption.length < 12) no('a photo from Wikimedia Commons needs a caption that says what it shows, with the place and the year'); }
  if (n < D.min || n > D.max) no(`the text has ${n} words; it needs ${D.min} to ${D.max}`); if (body.split(/\n{2,}/).length < 4) no('the text needs at least four paragraphs');
  if ('breaking' in k && !brk) no('the line "breaking" can only say yes; leave it out of every other text'); if (/^breaking\b/i.test(title)) no('the site adds the word Breaking itself'); if (brk && !body.split('\n').includes(UNKNOWN)) no(`breaking news says what nobody can say yet, under the heading "${UNKNOWN}"`); if (/^# /m.test(body)) no('the title stands at the top, not in the text; use ## for headings');
  if (/<[a-z!/]|!\[|\{\{/i.test(body)) no('the text holds HTML, a picture or a chart; only plain text, headings, lists and links are allowed'); if (/\b(TODO|TBD|XXX|lorem ipsum)\b|\[[^\]]*\](?!\()/.test(body)) no('the text holds something unfinished in brackets');
  if (/[—―]|\s--\s/.test(raw)) no('the text holds a long dash; use a comma, a colon or a new sentence');
  for (const q of text.matchAll(/[“"«]\s*([^”"»]{20,}?)\s*[”"»]/g)) if (words(q[1]) > 14) no(`a quotation has ${words(q[1])} words; 14 is the limit: “${q[1].slice(0, 50)}…”`);
  if (/\b(told|tells) Mondovelle\b|\bMondovelle (has )?(learned|obtained|seen|visited|spoke)|\bour (reporter|correspondent|sources?|team)\b|\bwe (spoke|visited|learned|obtained|interviewed)\b/i.test(text)) no(`the text claims reporting of our own; Mondovelle has no reporter${desk === 'haiti' ? ' in Haiti' : 's'}`);
  const real = L.filter(l => /^https?:\/\//.test(l.url) && !SOCIAL.test(host(l.url))), sites = new Set(real.map(l => site(host(l.url))));
  for (const l of L) { if (!/^https:\/\//.test(l.url) && !/^\/[a-z]/.test(l.url)) no(`this link is not a full https address: ${l.url}`); if (/^https?:/.test(l.url) && SOCIAL.test(host(l.url)) && !on(host(l.url), 'mondovelle.com')) no(`a social network or Wikipedia is not a source: ${l.url}`); if (words(l.text) > 14) no(`the words of a link are too long: “${l.text.slice(0, 50)}…”`); }
  if (new Set(real.map(l => l.url)).size < 2 || sites.size < 2) no('the text needs links to at least two reports from two different newsrooms or public bodies'); if (real.length < D.links) no(`the text needs at least ${D.links === 3 ? 'three' : 'two'} links to its sources`); if (!real.some(l => trusted(l.url))) no('none of the links leads to a trusted source (the list is in lib/haiti.mjs)'); if (brk && new Set(real.filter(l => trusted(l.url)).map(l => site(host(l.url)))).size < 2) no('breaking news needs two trusted sources (the list is in lib/haiti.mjs)');
  if (again) return bad;
  if ((!k.photo || bare) && !brk) no(`the line "photo" ${bare ? 'says none' : 'is missing'}; every piece needs a related photo that makes people curious, for the page and for Facebook. Look through the list of the brief${desk === 'haiti' ? '' : ', then search Wikimedia Commons by name'} (part 5 of the rules)`);
  const tags = tagList(k.hashtags), odd = tags.find(x => !tagFits(x)); if (tags.length < TAGS.min || tags.length > TAGS.max) no(`the line "hashtags" names ${tags.length || 'no'} hashtag${tags.length === 1 ? '' : 's'}; the page on Facebook needs two to four, such as "hashtags: Haiti, Coffee, Agriculture"`); else if (odd) no(`"${odd}" does not work as a hashtag; take one word of letters and digits with a capital letter at the start that fits the text, and nothing general such as News or Viral`); else if (hashtags(k.hashtags).length < tags.length) no('a hashtag is named twice');
  if (!t) no('the date is missing; write it like 2026-12-22 15:30, New York time'); else if (Math.abs(now - t) > H) no('the date must be the present time, New York time');
  const day = past.filter(p => now - p.t < 24 * H && !!p.breaking === brk); if (day.length >= D.day) no(brk ? 'there are four pieces of breaking news in the last 24 hours already; if everything is breaking, nothing is' : `there are ${D.day === 8 ? 'eight' : D.day} posts in the last 24 hours already`);
  if (D.each && !brk && day.filter(p => p.label === kind).length >= D.each) no(`there are ${D.each} pieces for ${kind} in the last 24 hours already`);
  if (k.label === 'Security' && !brk && day.filter(p => p.label === 'Security').length >= 2) no('there are two posts about security in the last 24 hours already; choose another subject');
  const same = past.filter(p => now - p.t < 14 * 24 * H).find(p => alike(key(p.title), key(title)) > .7); if (same) no(`it looks like an earlier post: “${same.title}”; write about something else, or update that post`);
  const twin = past.slice(0, 40).find(p => { const u = new Set(real.map(l => l.url)); return p.urls.length && [...u].every(x => p.urls.includes(x)); }); if (twin) no(`all of its sources were used before, in “${twin.title}”`);
  const near = desk === 'news' ? past.filter(p => now - p.t < 4 * 24 * H) : past.slice(0, 6); if (k.photo && near.some(p => p.photo === k.photo)) no(desk === 'news' ? `the photo "${k.photo}" was used in the last four days; take another one` : `the photo "${k.photo}" stands beside one of the last six posts; take another one`);
  return bad;
}
/** The present time as it stands at the top of a post. */
export const stamp = (now, tz) => { const p = A.partsIn(now, tz), two = n => String(n).padStart(2, '0'); return `${p.y}-${two(p.m)}-${two(p.d)} ${two(p.h)}:${two(p.min)}`; };
/** For both overviews: the breaking news of the last two days that nobody has turned into a full text yet. */
const stillShort = (past, now, ago, what) => { const l = past.filter(p => p.breaking && !p.waits && now - p.t < 48 * 36e5); return l.length ? `
BREAKING NEWS THAT IS STILL SHORT
${l.map(p => `- ${ago(p.t)} | ${p.label} | ${p.title} | ${p.file}`).join('\n')}
If there is more to say now, make it ${what} today: keep the file and its address, take out the line "breaking" and write the full text (content/news/BREAKING.md, part 5).
` : ''; };
/** What the next post needs to know: the time, what was written lately, which subjects have waited longest, and which photos are free. */
export function brief(root, { now, tz, when }) {
  const past = posts(root, when, tz), pics = pictures(root), used = new Set(past.slice(0, 6).map(p => p.photo)), time = stamp(now, tz), ago = t => { const h = (now - t) / 36e5; return h < 48 ? `${Math.round(h)} h ago` : `${Math.round(h / 24)} days ago`; };
  const last = Object.fromEntries(Object.keys(LABELS).map(l => [l, past.find(x => x.label === l)?.t || 0])), order = Object.keys(LABELS).sort((a, b) => last[a] - last[b]);
  return `NOW: ${time} (New York and Haiti time)
WRITE TO: content/haiti/${time.slice(0, 7)}/short-name-in-english.md   (small letters, digits and hyphens; the name becomes the address)

POSTS OF THE LAST TEN DAYS (${past.length} in all)
${past.filter(x => now - x.t < 10 * 864e5).map(x => `- ${ago(x.t)} | ${x.label}${x.breaking ? ', breaking' : ''} | ${x.title} | photo ${x.photo || 'none'} | ${x.file}${x.waits ? ' | NOT ONLINE, it waits for his yes' : ''}`).join('\n') || '- none yet'}
${stillShort(past, now, ago, 'the post')}
SUBJECTS, the ones that have waited longest first
${order.map(l => `- ${l}: ${last[l] ? ago(last[l]) : 'never'}`).join('\n')}

PHOTOS THAT ARE FREE NOW (id: what it shows). The caption, the author and the license are added by the site.
${pics.filter(x => !used.has(x.id)).map(x => `- ${x.id}: ${x.say} [${x.for}]`).join('\n')}

HOW A POST LOOKS
---
title: Twenty-five to 105 characters, no period at the end
desc: One or two sentences of 60 to 220 characters that say what the post is about.
label: Agriculture
date: ${time}
photo: an-id-from-the-list-above, a photo that belongs to the subject and makes people curious
hashtags: two to four for Facebook, such as Haiti, Coffee, Agriculture (part 3 of the rules)
---
First paragraph: what happened, where, when, and [who reports it](https://address-of-the-report).

More paragraphs, with [links to the other sources](https://another-address).

## What it means

...

## What is not known yet

...`;
}
/** What Josué wants to follow (December 30, 2026): the AES, Hormuz, Russia and all the continents. The same day he asked for more pieces from more regions, so the world stands here in twenty of them (part 1 of the rules).
    A piece counts by the countries that its title, its description or the name of its file names. The United States is not in the list: it has a piece almost every day. Haiti has a desk of its own. */
const FOLLOW = [['The AES: Mali, Burkina Faso, Niger', /\bAES\b|sahel|\bmali\b|burkina|\bniger\b/i], ['The Strait of Hormuz', /hormuz/i], ['Russia', /russia|kremlin|moscow|putin/i]];
const REGIONS = [
  ['Africa, north', /egypt|libya|tunisia|algeria|morocc|western sahara/i],
  ['Africa, west', /\bAES\b|sahel|\bmali\b|burkina|\bniger|senegal|gambia|(?<!new |equatorial )\bguinea|sierra leone|liberia|ivory coast|ghana|\btogo|\bbenin\b|mauritania|cape verde/i],
  ['Africa, center', /cameroon|\bchad\b|central african|congo|gabon|equatorial guinea/i],
  ['Africa, east', /kenya|uganda|tanzania|ethiopia|eritrea|djibouti|somali|sudan|rwanda|burundi/i],
  ['Africa, south', /south africa|namibia|botswana|zimbabwe|zambia|mozambique|malawi|madagascar|angola|lesotho|eswatini|mauritius|comoros/i],
  ['Middle East', /israel|gaza|palestin|west bank|lebanon|syria|\bjordan\b|iraq|\biran|saudi|yemen|houthi|\boman\b|emirates|qatar|kuwait|bahrain|hormuz/i],
  ['Central Asia and the Caucasus', /central asia|kazakh|uzbek|kyrgyz|tajik|turkmen|armenia|azerbaijan|caucasus|tbilisi/i],
  ['South Asia', /\bindia\b|\bindian\b(?! ocean)|tamil nadu|kashmir|pakistan|bangladesh|hasina|sri lanka|nepal|bhutan|maldives|afghan/i],
  ['Southeast Asia', /thailand|vietnam|cambodia|\blaos\b|myanmar|malaysia|singapore|indonesia|philippine|timor|brunei/i],
  ['East Asia', /china|chinese|beijing|hong kong|taiwan|japan|korea|mongolia/i],
  ['Europe, east, with Russia', /russia|ukrain|belarus|moldova|poland|czech|slovak|hungar|romania|bulgaria|latvia|lithuania|estonia|liepāja/i],
  ['Europe, west and north', /germany|france|french|britain|british|england|scotland|united kingdom|\bUK\b|ireland|irish|dutch|netherlands|belgi|austria|switzerland|swiss|sweden|norway|denmark|finland|iceland|greenland/i],
  ['Europe, south, with Türkiye', /spain|spanish|portugal|évora|italy|italian|vatican|greece|greek|cyprus|malta|t[uü]rki?ye|turkish|serbia|croatia|bosnia|kosovo|albania|macedonia|slovenia|montenegro/i],
  ['Canada', /canad/i],
  ['Mexico and Central America', /(?<!new )mexic|central america|guatemala|honduras|el salvador|salvadoran|nicaragua|costa rica|panama|belize/i],
  ['The Caribbean', /caribbean|\bcuba|havana|dominican|jamaica|puerto ric|trinidad|barbados|bahamas|antigua|grenada|guadeloupe|martinique|curaçao/i],
  ['South America, north', /colombia|venezuela|guyana|suriname|guiana|ecuador|\bperu|bolivia|\bandes\b/i],
  ['South America, south', /brazil|argentin|\bchile|paraguay|uruguay/i],
  ['Australia and New Zealand', /australia|new zealand|christchurch/i],
  ['Islands of the Pacific', /pacific (island|nation)|fiji|papua|samoa|\btonga|vanuatu|solomon islands|tuvalu|kiribati|marshall islands|micronesia|palau|nauru|new caledonia|polynesia/i]
];
/** How many days ago each of them last had a piece; Infinity if it never had one. */
const waited = (list, past, now) => list.map(([name, re]) => { const p = past.find(p => re.test(`${p.title} ${p.desc || ''} ${p.file.replace(/^.*\/|\.md$/g, '').replace(/-/g, ' ')}`)); return { name, days: p ? Math.floor((now - p.t) / 864e5) : Infinity, title: p?.title || '' }; });
export const follow = (past, now) => waited(FOLLOW, past, now), regions = (past, now) => waited(REGIONS, past, now).sort((a, b) => (b.days > a.days) - (b.days < a.days));
/** Five pieces a day in all (Josué, December 31, 2026, after Google had all but stopped showing the site on December 29): so many from this desk, and the post of the Haiti desk. Before, the goal was twelve. */
export const GOAL = 4;
/** What the news desk needs in the morning: the time, the sections without a piece, what was written lately, free photos, and a start. */
export function newsBrief(root, { now, tz, when, lib = [], leads = '' }) {
  const past = posts(root, when, tz, 'news'), haiti = posts(root, when, tz), H = 36e5, used = new Set(past.filter(p => now - p.t < 96 * H).map(p => p.photo)), time = stamp(now, tz), ago = t => { const h = (now - t) / H; return h < 48 ? `${Math.round(h)} h ago` : `${Math.round(h / 24)} days ago`; };
  const today = past.filter(p => !p.breaking && stamp(p.t, tz).slice(0, 10) === time.slice(0, 10)), due = Object.keys(NEWS).filter(n => !today.some(p => p.label === n)), since = l => l.map(x => `- ${x.name}: ${x.days === Infinity ? 'never' : `${x.days < 1 ? 'today' : x.days === 1 ? 'yesterday' : `${x.days} days ago`}, ${x.title}`}`).join('\n'), list = l => l.map(p => `- ${ago(p.t)} | ${p.label}${p.breaking ? ', breaking' : ''} | ${p.title} | ${p.file}${p.waits ? ' | NOT ONLINE, it waits for his yes' : ''}`).join('\n') || '- none yet';
  return `NOW: ${time} (New York time)
WRITE TO: content/news/${time.slice(0, 7)}/short-name-in-english.md   (one file for each piece; small letters, digits and hyphens; the name becomes the address)

PIECES TODAY: ${today.length}. The goal is ${GOAL} a day, the best ones, each from another section. With the post about Haiti that makes five. Fewer is fine; more only when he asks.

SECTIONS WITHOUT A PIECE TODAY
${due.join(', ') || 'none: every section has its piece'}
${stillShort(past, now, ago, 'the piece of its section')}
REGIONS, the ones that have waited longest first. Between two equally good subjects, take the one from higher up in this list (part 1 of the rules)
${since(regions(past, now))}

WHAT JOSUÉ WANTS TO FOLLOW, and how long ago it last had a piece. Look at each of them every day
${since(follow(past, now))}

PIECES OF THE LAST TEN DAYS
${list(past.filter(p => now - p.t < 240 * H))}

POSTS ABOUT HAITI OF THE LAST THREE DAYS (that desk has its own post every day)
${list(haiti.filter(p => now - p.t < 72 * H))}

PHOTOS OF THE SITE'S LIBRARY THAT ARE FREE NOW (id: what it shows). The author and the license are added by the site.
${lib.filter(p => !used.has(p.id)).map(p => `- ${p.id}: ${p.alt}`).join('\n')}

LEADS: events and headlines of the latest edition. Only a start: open the reports, and never use a line from here as a source.
${leads || '- none could be fetched; search the web'}

HOW A PIECE LOOKS
---
title: Twenty-five to 105 characters, no period at the end
desc: One or two sentences of 60 to 220 characters that say what the piece is about.
section: Science
date: ${time}
photo: an id from the list above, or the name of a photo on Wikimedia Commons such as Some place at night.jpg. It belongs to the subject and makes people curious (part 5 of the rules)
caption: only for a photo from Wikimedia Commons, what it shows, with the place and the year
hashtags: two to four for Facebook, such as Maldives, Christmas, Travel (part 3 of the rules)
---
First paragraph: what happened, where, when, and [who reports it](https://address-of-the-report).

More paragraphs, with [links to the other sources](https://another-address).

## What it means

...

## What comes next

...`;
}
/** What a look at the news needs (the scheduled task takes one every three hours), and no more: the time, what stands on the site already, and what a piece of breaking news looks like. */
export function pulse(root, { now, tz, when }) {
  const H = 36e5, time = stamp(now, tz), ago = t => { const m = Math.round((now - t) / 6e4); return m < 90 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; }, list = d => posts(root, when, tz, d).filter(p => now - p.t < 48 * H).map(p => `- ${ago(p.t)} | ${p.label}${p.breaking ? `, breaking${now < hotUntil(p) ? '' : ' (over)'}` : ''} | ${p.title} | ${p.file}`).join('\n') || '- none';
  return `NOW: ${time} (New York and Haiti time)

ON THE SITE, LAST 48 HOURS
${list('news')}
About Haiti:
${list('haiti')}

A PIECE OF BREAKING NEWS
File: content/news/${time.slice(0, 7)}/short-name-in-english.md, checked and published with node tools/news.mjs
News from Haiti: content/haiti/${time.slice(0, 7)}/short-name-in-english.md, with node tools/haiti.mjs, and the line "label" (${Object.keys(LABELS).join(', ')}) in place of "section"
---
title: Twenty-five to 105 characters, without the word Breaking and without a period at the end
desc: One or two sentences of 60 to 220 characters that say what has happened.
section: ${Object.keys(NEWS).join(' or ')}
breaking: yes
date: ${time}
hashtags: two to four for Facebook, such as Japan, Earthquake
---
What has happened, where and when, and [who says so](https://address-of-the-first-report).

What else is certain, with [a second trusted source](https://address-of-another-newsroom).

${UNKNOWN}

One or two sentences.

(${BREAKING.min} to ${BREAKING.max} words. Without a photo it goes online, but not to Facebook.)`;
}

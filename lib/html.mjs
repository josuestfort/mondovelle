// Page shell and shared pieces.
import * as A from '../src/js/lib/almanac.js'; import { SECTIONS } from './edition.mjs'; import { gist } from './dates.mjs'; import { hotUntil } from './haiti.mjs';
/** The Google tag: a Tag Manager container (GTM-), which brings its own settings, or a single tag (G-, GT-, AW-). Visits are counted everywhere; in countries that ask for consent first its cookies are off by default. Both have to be said before the tag loads. */
/** Wikimedia Commons sends "Unknown author" twice, once for the eye and once hidden. */
export const once = by => by.replace(/^(.{6,}?)\1$/, '$1');
export const googleTag = text => {
  const id = String(text || '').match(/\b(?:GTM|GT|G|AW|DC)-[A-Z0-9]{4,}\b/)?.[0], own = id?.startsWith('GTM-'); if (!id) return '';
  return `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('consent','default',{analytics_storage:'granted'});gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500,region:['AT','BE','BG','CY','CZ','DE','DK','EE','ES','FI','FR','GR','HR','HU','IE','IS','IT','LI','LT','LU','LV','MT','NL','NO','PL','PT','RO','SE','SI','SK','GB','CH']});gtag('js',new Date())${own ? '' : `;gtag('config','${id}')`}</script><script async src="https://www.googletagmanager.com/${own ? 'gtm.js' : 'gtag/js'}?id=${id}"></script>`;
};
export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
export const TOOLS = [
  ['/convert/', 'Unit converter', 'Length, weight, temperature and nine other kinds of measurement', 'convert', 'Units'],
  ['/currency/', 'Currency converter', 'Thirty currencies at the European Central Bank reference rate', 'currency', 'Currency'],
  ['/time/', 'World clock and meeting planner', 'Find an hour that works in every city', 'time', 'World clock'],
  ['/dates/', 'Date calculator', 'Days between dates, add or subtract days, week numbers', 'dates', 'Dates'],
  ['/days-until/', 'Days until', 'Countdowns to Christmas, New Year, Easter and more', 'until', 'Days until'],
  ['/period/', 'Period and ovulation calculator', 'Next period, ovulation and fertile days, in private', 'cycle', 'Period'],
  ['/moon/', 'Moon phase today', 'Tonight’s moon, a month calendar and the next full moons', 'moon', 'Moon'],
  ['/sun/', 'Sunrise and sunset', 'Daylight for any day of the year in over 100 cities', 'sun', 'Sun times'],
  ['/percent/', 'Percentage calculator', 'Percent of, percent change, tips and discounts', 'percent', 'Percent'],
  ['/loan/', 'Loan calculator', 'Monthly payment, total interest and the effect of paying extra', 'loan', 'Loans'],
  ['/words/', 'Word counter', 'Words, characters, reading time and letter case', 'words', 'Word count'],
  ['/qr/', 'QR code maker', 'Codes for links, text and Wi-Fi that never expire', 'qr', 'QR codes'],
  ['/image/', 'Image resizer', 'Shrink and convert photos without uploading them', 'image', 'Images'],
  ['/timer/', 'Timer and stopwatch', 'Countdown, laps and focus sessions', 'timer', 'Timer']
].map(([path, name, desc, icon, short]) => ({ path, name, desc, icon, short }));
export const GAMES = [
  ['/games/gap/', 'The Gap', 'Five of the week’s headlines, each missing a word', 'gap', 'blue'],
  ['/games/order/', 'In Order', 'Put events from this day in history in order', 'order', 'orange'],
  ['/games/hunt/', 'Word Hunt', 'Eight words from the news, hidden in a grid', 'hunt', 'green'],
  ['/games/sunday/', 'Make It to Sunday', 'Merge matching days until the weekend arrives', 'sunday', 'gold'],
  ['/games/sudoku/', 'Sudoku', 'Three new grids every day, easy to hard', 'sudoku', 'violet']
].map(([path, name, desc, id, tone]) => ({ path, name, desc, id, tone }));
/** The board and card games. Their rules are in src/js/lib, what the page shows in src/js/m, their pictures in src/play. */
export const BOARD = [
  ['/games/dominoes/', 'Dominoes', 'Draw, block or All Fives, alone or in two teams', 'dominoes', 'gold', 'Draw, block or All Fives, with a friend far away too'],
  ['/games/chess/', 'Chess', 'Five levels, or two players on one device', 'chess', 'blue', 'Five levels, or a friend far away'],
  ['/games/checkers/', 'Checkers', 'With kings that fly, or by American rules', 'checkers', 'violet', 'Against the computer or a friend far away'],
  ['/games/ludo/', 'Ludo', 'For two to four, with family or the computer', 'ludo', 'green', 'With family, the computer or a friend far away'],
  ['/games/crazy-eights/', 'Crazy Eights', 'Match the color or the number, and get rid of your cards', 'eights', 'plum', 'Match color or number, with a friend far away too'],
  ['/games/mahjong/', 'Mahjong', 'Clear the tiles two by two. Every board can be won', 'mahjong', 'orange'],
  ['/games/solitaire/', 'Solitaire', 'The classic, and every deal can be won', 'solitaire', 'teal']
].map(([path, name, desc, id, tone, far]) => ({ path, name, desc, id, tone, far })); // far: said once online play is open (deploy/play.php)
/** Our racing game. Its source is in the folder game; the page loads src/gt/mondo-gt.js. */
export const RACE = { path: '/games/mondo-gt/', name: 'Mondo GT', text: 'Race five rivals along the coast, through a valley and up a mountain pass. A new road every day.' };
const ICON = {
  star: '<path d="M12 3.600l2.600 5.300 5.800.850-4.200 4.100 1 5.800-5.200-2.750-5.200 2.750 1-5.800-4.200-4.100 5.800-.850z"/>',
  bell: '<path d="M12 4.200V3M5.200 17.200h13.600c-1.300-1.300-1.900-3-1.900-5.400v-1.600a4.900 4.900 0 0 0-9.800 0v1.600c0 2.400-.6 4.100-1.900 5.400z"/><path d="M9.900 20.200a2.250 2.250 0 0 0 4.200 0"/>',
  eye: '<path d="M2 12s3.700-6.700 10-6.700S22 12 22 12s-3.700 6.700-10 6.700S2 12 2 12z"/><circle cx="12" cy="12" r="3.100"/>', talk: '<path d="M12 4c5.200 0 9.400 3.400 9.400 7.700s-4.200 7.700-9.400 7.700c-1.100 0-2.200-.150-3.200-.430l-4.700 1.830 1.300-3.500C3.700 15.900 2.600 13.900 2.600 11.700 2.600 7.400 6.800 4 12 4z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>', save: '<path d="M6 3.5h12v17l-6-4.4-6 4.4z"/>', share: '<path d="M12 15V3.5M7.5 7.5 12 3l4.5 4.500M5 12v8.500h14V12"/>', x: '<path d="M5.5 5.500l13 13M18.5 5.500l-13 13"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  sun: '<circle cx="12" cy="12" r="4.3"/><path d="M12 2.500v2.500M12 19v2.500M2.5 12H5M19 12h2.500M5.3 5.3 7 7M17 17l1.7 1.700M18.7 5.3 17 7M7 17l-1.7 1.7"/>', moon: '<path d="M20 14.200A8.3 8.3 0 0 1 9.8 4 8.3 8.3 0 1 0 20 14.200z"/>', play: '<path d="M4 9.500v5h3.500l5 4V5.500l-5 4zM16 9a4.3 4.3 0 0 1 0 6M18.5 6.500a8 8 0 0 1 0 11"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2.5"/>', out: '<path d="M9 5h10v10M19 5 6 18"/>', type: '<path d="M3 18 8 6l5 12M4.7 14h6.600M14.5 18l3-7.5 3 7.500M15.5 15.600h4"/>'
};
/** Your number at Google AdSense, however it was pasted: "pub-123" or "ca-pub-123". */
export const adsId = cfg => String(cfg.adsense?.publisherId || '').match(/pub-\d{8,20}/)?.[0] || '';
export const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;

export function site({ cfg, ed, preview = false, out }) {
  const S = { cfg, ed, preview, pages: [], used: new Map() };
  const base = (cfg.basePath || '').replace(/\/$/, ''), slug = p => p.split(/[?#]/)[0].replace(/^\/|\/$/g, '').replace(/\//g, '--') || 'front';
  S.u = p => preview ? '#' + slug(p) : base + p; S.file = p => preview ? p : base + '/' + p; S.abs = p => cfg.domain.replace(/\/$/, '') + base + p; S.slug = slug;
  S.longDate = t => { const p = A.un(t); return `${A.MONTHS[p.m - 1]} ${p.d}, ${p.y}`; };
  S.ago = t => { const m = Math.max(1, Math.round((ed.now - t) / 6e4)); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hour${Math.round(m / 60) === 1 ? '' : 's'} ago` : m < 2880 ? 'yesterday' : `${Math.round(m / 1440)} days ago`; };
  S.clock = (t, tz = cfg.timezone) => new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(t);
  S.icon = (n, px = 96, cls = 'i3') => `<img class="${cls}" src="${S.file(`assets/3d/${n}.webp`)}" width="${px}" height="${px}" alt="" loading="lazy" decoding="async">`;
  const say = { world: 'world', politics: 'politics', business: 'business', science: 'science', environment: 'environment', health: 'health', culture: 'culture' };
  // breaking news: until when a text counts as such, its red label, and the red line below the header of every other page. The browser takes them away when their time is over.
  S.until = s => { const t = hotUntil(s); return t > ed.now ? t : 0; };
  S.flash = s => S.until(s) ? `<b class="bk" data-until="${S.until(s)}">Breaking</b>` : '';
  S.hot = (ed.own || []).filter(S.until).sort((a, b) => (b.upd || b.t) - (a.upd || a.t));
  S.band = path => { const s = S.hot[0]; return !s || s.path === path ? '' : `<a class="brk" href="${S.u(s.path)}" data-until="${S.until(s)}"><span class="wrap"><b>Breaking</b><span>${esc(s.title)}</span><small>${s.upd ? 'Updated ' : ''}<time datetime="${new Date(s.upd || s.t).toISOString()}">${S.ago(s.upd || s.t)}</time></small></span></a>${preview ? '' : `<script>(e=>{+e.dataset.until<Date.now()&&e.remove()})(document.currentScript.previousElementSibling)</script>`}\n`; };
  S.kick = (sec, label, link = false, flash = '') => `<p class="kick">${flash}${link ? `<a href="${S.u(`/${sec}/`)}">` : ''}<i class="mb m-${say[sec]}"></i>${esc(label || SECTIONS[sec])}${link ? '</a>' : ''}</p>`;
  /** Responsive picture. Remembers which files the build has to copy. */
  S.img = (p, { sizes = '100vw', eager = false, cls = '' } = {}) => { S.used.set(p.id, p); const w = Object.keys(p.v).map(Number).sort((a, b) => a - b), mid = p.v[w.find(x => x >= 900)] || p.v[w.at(-1)]; return `<img${cls ? ` class="${cls}"` : ''} src="${S.file(mid)}"${w.length > 1 ? ` srcset="${w.map(x => `${S.file(p.v[x])} ${x}w`).join(', ')}" sizes="${sizes}"` : ''} width="${p.w}" height="${p.h}" alt="${esc(p.alt || '')}"${p.pos ? ` style="object-position:${p.pos}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`; };
  S.credit = p => !p.by ? '' : `Photo: ${p.page ? `<a href="${esc(p.page)}" target="_blank" rel="noopener">${esc(once(p.by))}</a>` : esc(once(p.by))}${p.lic ? ', ' : ''}${p.licUrl ? `<a href="${esc(p.licUrl)}" target="_blank" rel="noopener license">${esc(p.lic)}</a>` : esc(p.lic || '')}`;
  /** First photo of a story that the page has not shown yet. */
  S.photo = (s, seen) => { if (s.photo?.pic) { seen?.add(s.photo.pic.id); return s.photo.pic; } if (s.shot && seen) { const k = s.shot; delete s.shot; return k; } const p = (s.pics || []).find(p => !seen || !seen.has(p.id)); if (p && seen) seen.add(p.id); return p || null; };
  /** The eye and the number of views. It stays hidden until the web host has answered with a number. */
  S.eye = (id, word = false) => id && cfg.views ? `<span class="vw" data-v="${id}" hidden>${ic('eye')}<b></b><span${word ? '' : ' class="vh"'}></span></span>` : '';
  /** The bubble and the number of comments. Only our own articles take comments; both stay hidden until deploy/talk.php has answered. Under the title of an article it leads down to the comments. */
  S.cm = (id, link = false) => { const t = link ? 'a' : 'span'; return id && cfg.comments && !preview ? `<${t} class="cm" data-c="${id}"${link ? ' href="#comments"' : ''} hidden>${ic('talk')}<b></b><span${link ? '' : ' class="vh"'}></span></${t}>` : ''; };
  S.talk = (id, lang) => id && cfg.comments && !preview ? `<section class="talk" id="comments" data-mount="talk" data-props="${esc(JSON.stringify({ id, ...(lang === 'fr' ? { fr: 1 } : {}) }))}" hidden></section>` : '';
  S.by = (s, save = true) => `<div class="by"><span>${esc(s.srcName)}</span><time datetime="${new Date(s.t).toISOString()}">${S.ago(s.t)}</time>${S.eye(s.id)}${s.own ? S.cm(s.id) : ''}${save ? `<button class="save" type="button" aria-label="Save this story" aria-pressed="false">${ic('save')}</button>` : ''}</div>`;
  const pane = (s, p, sizes) => `<div class="ph${p ? '' : ' none'}">${p ? S.img(p, { sizes }) : `<i class="mb xl m-${s.section}"></i>`}</div>`;
  S.card = (s, { seen, cls = '', sizes = '(min-width:900px) 380px, 92vw', dek = true, h = 'h3' } = {}) => `<article class="card s-${s.section} ${cls}" data-id="${s.id}" data-t="${s.t}">${pane(s, S.photo(s, seen), sizes)}<div class="tx">${S.kick(s.section, s.own && s.label, false, S.flash(s))}<${h}><a href="${S.u(s.path)}" data-read>${esc(s.title)}</a></${h}>${dek && s.text ? `<p class="dek">${esc(s.text)}</p>` : ''}${S.by(s)}</div></article>`;
  S.row = (s, { seen, kick = false } = {}) => `<article class="rowc s-${s.section}" data-id="${s.id}" data-t="${s.t}">${pane(s, S.photo(s, seen), '120px')}<div class="tx">${kick ? S.kick(s.section, s.own && s.label, false, S.flash(s)) : S.until(s) ? `<p class="kick" data-until="${S.until(s)}"><b class="bk">Breaking</b></p>` : ''}<h3><a href="${S.u(s.path)}" data-read>${esc(s.title)}</a></h3>${S.by(s)}</div></article>`;
  S.brief = (b, { label = true, max = 0 } = {}) => { const t = max && b.text.length > max ? b.text.slice(0, max).replace(/\s+\S*$/, '…') : b.text; return `<li class="br s-${b.section}" data-id="${b.id}">${label ? S.kick(b.section, b.label) : ''}<p><a href="${S.u(b.path)}" data-read>${esc(t)}</a></p></li>`; };
  // Ads: only on pages with original content, always labelled, space reserved so nothing jumps.
  const ads = cfg.adsense, adId = adsId(cfg), adOn = !!adId && !preview;
  S.ad = kind => { if (kind === 'front' && !(ed.few || ads.frontPage === 'always' || (ads.frontPage === 'with-note' && S.note)) && !preview) return ''; if (preview) return `<aside class="ad" aria-label="Advertisement"><span>Advertisement</span><i>${kind === 'front' ? 'Google ad, on days when you publish an editor’s note' : 'Google ad space'}</i></aside>`; if (!adOn || !ads.slots[kind]) return ''; return `<aside class="ad" aria-label="Advertisement"><span>Advertisement</span><ins class="adsbygoogle" style="display:block" data-ad-client="ca-${adId}" data-ad-slot="${esc(ads.slots[kind])}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({})</script></aside>`; };
  S.mount = (name, props = {}, inner = '', tag = 'div', cls = '') => `<${tag} class="${cls || 'app app-' + name}" data-mount="${name}" data-props="${esc(JSON.stringify(props))}">${inner}</${tag}>`;
  S.tools = (list, cls = '') => `<div class="dock ${cls}">${list.map(t => `<a class="tool" href="${S.u(t.path)}">${S.icon('i-' + t.icon)}<b>${cls === 'mini' ? t.name : t.short}</b><span>${t.desc}</span></a>`).join('')}</div>`;
  S.cover = (sizes, eager) => `<img src="${S.file('assets/gt/cover-900.webp')}" srcset="${S.file('assets/gt/cover-900.webp')} 900w, ${S.file('assets/gt/cover.webp')} 1600w" sizes="${sizes}" width="1600" height="840" alt="A blue sports car jumps ahead of three rivals on a road between cypresses and lavender"${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
  S.race = () => `<section class="wrap"><a class="gtb" href="${S.u(RACE.path)}">${S.cover('(min-width:1260px) 1260px, 100vw')}<span class="gtx"><span><b>${RACE.name}</b>${RACE.text}</span><i class="gel">Play</i></span></a></section>`;
  S.games = (list, cls = '') => `<div class="plays ${cls}">${list.map(g => `<a class="gm t-${g.tone}" href="${S.u(g.path)}" data-game="${g.id}">${S.icon('i-' + g.id, 220)}<span><b>${g.name}</b>${cfg.play && g.far ? g.far : g.desc}</span></a>`).join('')}</div>`;
  /** The sections that have something in them. */
  const open = Object.entries(SECTIONS).filter(([k]) => !ed.few || [...ed.stories, ...ed.briefs].some(s => s.section === k));
  const nav = [...(ed.own?.some(s => s.topic === 'haiti') ? [['/haiti/', '<i class="mb m-mondo"></i>Haiti']] : []), ...(ed.own?.some(s => !s.auto) ? [['/articles/', '<i class="mb m-mondo"></i>Our articles']] : []), ...open.map(([k, n]) => [`/${k}/`, `<i class="mb m-${k}"></i>${n}`]), ['/tools/', 'Tools'], ['/games/', 'Games'], ['/explainers/', 'Explainers']];
  // who this is, once and in the same words everywhere: for the page About, the foot of every page, and for search engines, which otherwise guess from other sites
  S.host = URL.canParse(cfg.domain) ? new URL(cfg.domain).hostname : ''; S.since = cfg.founded ? new Date(cfg.founded + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
  /** Does the site show stories of other publishers, and the summaries of events by Wikipedia? ("others" in site.config.json) */
  S.theirs = !ed.few || (cfg.others.max ?? 10) > 0; S.wiki = !ed.few || cfg.others.events !== false;
  S.brings = 'It brings together world news, news from Haiti, clear explainers, free tools such as converters and calculators, daily puzzles, and classic games such as dominoes, chess and solitaire.'; S.what = `${cfg.name} is an independent news website at ${S.host}${S.since ? `, online since ${S.since}` : ''}.`;
  S.org = { '@type': 'NewsMediaOrganization', '@id': S.abs('/') + '#organization', name: cfg.name, url: S.abs('/'), logo: { '@type': 'ImageObject', url: S.abs('/assets/icon-512.png') } };
  // our pages on other websites, from "profiles" in site.config.json: [address, name of the website]
  S.profiles = (cfg.profiles || []).filter(p => URL.canParse(p)).map(p => { const h = new URL(p).hostname.replace(/^www\./, ''); return [p, { 'facebook.com': 'Facebook', 'instagram.com': 'Instagram', 'youtube.com': 'YouTube', 'tiktok.com': 'TikTok', 'threads.com': 'Threads', 'linkedin.com': 'LinkedIn', 'x.com': 'X', 'whatsapp.com': 'WhatsApp' }[h] || h]; });
  const { name: person, email } = cfg.publisher || {}; S.orgFull = { ...S.org, ...(cfg.profiles?.length ? { sameAs: cfg.profiles } : {}), description: `${S.what} ${S.brings}`, slogan: cfg.tagline, ...(cfg.founded ? { foundingDate: cfg.founded } : {}), ...(person ? { employee: { '@type': 'Person', name: person, jobTitle: 'Publisher' } } : {}), publishingPrinciples: S.abs('/about/'), correctionsPolicy: S.abs('/about/#mistakes'), contactPoint: { '@type': 'ContactPoint', contactType: 'Corrections and questions', url: S.abs('/contact/'), ...(email ? { email } : {}) } };
  S.crumbs = list => list.length ? `<nav class="crumbs wrap" aria-label="Breadcrumb">${[['/', 'Home'], ...list].map(([p, n], i, a) => i < a.length - 1 ? `<a href="${S.u(p)}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`).join('')}</nav>` : '';
  /** Buttons for passing a page on. WhatsApp and Facebook open with the link in place; the third one uses the phone's own share sheet, or copies the link. */
  S.pass = (title, path, say = 'Share this') => { if (S.preview) return ''; const url = S.abs(path); return `<div class="pass"><b>${esc(say)}</b><a class="gel sm wa" href="https://wa.me/?text=${encodeURIComponent(`${title} ${url}?utm_source=whatsapp`)}" target="_blank" rel="noopener nofollow">WhatsApp</a><a class="gel sm fb" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener nofollow">Facebook</a><button type="button" class="gel sm" data-pass="${esc(title)}" data-to="${esc(path)}">${ic('share')}<span>More</span></button></div>`; };
  /** Below an article: a notification when the next one is out. Only once deploy/push.php is on the web host. */
  S.next = lang => cfg.bell || cfg.favorites ? `<p class="bl-next">${cfg.bell ? `<button type="button" class="gel sm" data-bell="next">${ic('bell')}<span>${lang === 'fr' ? 'Prévenez-moi du prochain article' : 'Tell me when the next piece is out'}</span></button>` : ''}${S.favorite(lang)}</p>` : '';
  /** Google shows the sites that a reader has chosen as favorites first, among its top stories and in its AI answers. This opens Google's own page for that, with this site filled in. */
  S.favorite = lang => cfg.favorites && !preview ? `<a class="gel sm fav" href="https://www.google.com/preferences/favorites?q=${encodeURIComponent(S.host)}" target="_blank" rel="noopener">${ic('star')}<span>${lang === 'fr' ? 'Ajouter aux favoris sur Google' : 'Add to favorites on Google'}</span></a>` : '';
  S.head = (h1, lead = '', icon = '') => `<header class="head wrap${icon ? ' has' : ''}">${icon ? S.icon(icon, 132) : ''}<div><h1>${h1}</h1>${lead ? `<p>${lead}</p>` : ''}</div></header>`;
  const nm = cfg.name.toLowerCase(), o = nm.indexOf('o'), mark = k => `<span class="wm" aria-hidden="true">${esc(nm.slice(0, o))}<img src="${S.file('assets/3d/m-mondo.webp')}" width="${k}" height="${k}" alt="">${esc(nm.slice(o + 1))}</span>`;

  S.tag = preview ? '' : googleTag(cfg.analyticsId);
  // one address for every page: whoever comes by http://, by www. or by another address of ours goes on to the right one (the web host should do this too, see README)
  { const d = URL.canParse(cfg.domain) ? new URL(cfg.domain) : {}; S.lock = preview || d.protocol !== 'https:' || /example\.com$/.test(d.hostname) ? '' : `<script>{const l=location;if(l.hostname==='${d.hostname}'?l.protocol==='http:':${JSON.stringify([d.hostname, ...(cfg.otherAddresses || [])].flatMap(h => h === d.hostname ? ['www.' + h] : [h, 'www.' + h]))}.includes(l.hostname))l.replace('https://${d.hostname}'+l.pathname+l.search+l.hash)}</script>\n`; }
  S.page = ({ path, title, desc, body, crumbs = [], ld = [], type = 'website', noindex = false, ads: pageAds = false, front = false, mod = null, says = gist, image, imageSize, reader = '', quiet = false, also = '', css = '' }) => { // quiet: a page about something intimate, without visitor statistics; also: more words that find it in the site's own search; css: one more style sheet, for this page only; mod: when it last changed, if the page knows; says: what counts as a change, if it does not
    const url = S.abs(path), full = front || title.includes(cfg.name) ? title : `${title} | ${cfg.name}`;
    const graph = [front ? { '@type': 'WebSite', name: cfg.name, alternateName: [`${cfg.name} News`, S.host], url: S.abs('/'), description: cfg.description, inLanguage: 'en', publisher: S.orgFull } : null, crumbs.length ? { '@type': 'BreadcrumbList', itemListElement: [['/', cfg.name], ...crumbs].map(([p, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: S.abs(p) })) } : null, ...ld].filter(Boolean);
    const holder = /example\.com/.test(cfg.domain), main = `${crumbs.length ? S.crumbs(crumbs) : ''}${body}`;
    S.pages.push({ path, title: full, noindex, mod, gist: says(body), front, also });
    if (preview) { (S.bundle ||= []).push([slug(path), `<main id="main" data-title="${esc(full)}" data-nav="${crumbs[0] ? slug(crumbs[0][0]) : ''}"${reader}>${main}</main>`]); if (path !== '/') return; }
    const img = image || S.abs('/assets/og.jpg');
    out(path === '/' ? 'index.html' : path.endsWith('.html') ? path.slice(1) : path.slice(1) + 'index.html', `<!doctype html>
<html lang="en"${preview ? ' data-preview' : ` data-at="${ed.now}"${cfg.updater ? ` data-update="${esc(base + cfg.updater)}"` : ''}${cfg.views ? ` data-views="${esc(base + cfg.views)}"` : ''}${cfg.comments ? ` data-talk="${esc(base + cfg.comments)}"` : ''}${cfg.play ? ` data-play="${esc(base + cfg.online)}"` : ''}${cfg.bell ? ` data-push="${esc(base + cfg.push)}"${S.profiles.some(p => p[1] === 'Facebook') ? ` data-fb="${esc(S.profiles.find(p => p[1] === 'Facebook')[0])}"` : ''}` : ''}`} data-base="${esc(base)}">
<head>
<meta charset="utf-8">
${S.lock}<title>${esc(preview ? cfg.name : full)}</title>${preview ? `
<meta name="claude:search" content="${esc(cfg.name)} is a daily news website with converters, calculators and puzzles. Readers swipe through photo covers of the top stories, open each story on the site itself, type a question into the search bar to convert or calculate, and play five daily puzzles, chess, checkers, Ludo, cards and mahjong. White, glossy news portal with glass marbles for its sections and 3D icons for its tools.">` : ''}
<meta name="viewport" content="width=device-width,initial-scale=1">
${S.tag && !quiet ? S.tag + '\n' : ''}<meta name="theme-color" content="#ffffff">
<meta name="description" content="${esc(desc)}">
${holder && !preview ? '<meta name="robots" content="noindex">' : noindex ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">'}
${preview ? '<link rel="icon" href="assets/icon-192.png" type="image/png">' : `<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(cfg.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img)}">${imageSize ? `<meta property="og:image:width" content="${imageSize[0]}"><meta property="og:image:height" content="${imageSize[1]}">` : ''}<meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="${S.file('manifest.webmanifest')}"><link rel="icon" href="${S.file('assets/icon-192.png')}" type="image/png"><link rel="apple-touch-icon" href="${S.file('assets/icon-180.png')}">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.name)}" href="${S.file('feed.xml')}">
<link rel="preload" href="${S.file('assets/display.woff2')}" as="font" type="font/woff2" crossorigin><link rel="preload" href="${S.file('assets/text.woff2')}" as="font" type="font/woff2" crossorigin>
${cfg.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(cfg.googleSiteVerification)}">` : ''}`}
<link rel="stylesheet" href="${S.file('assets/site.css')}${S.q || ''}">${css ? `
<link rel="stylesheet" href="${S.file(`assets/${css}.css`)}${S.q || ''}">` : ''}
<script>try{if(localStorage.getItem('mv.theme')==='"dark"')document.documentElement.dataset.theme='dark'}catch(e){}</script>
${graph.length && !preview ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>` : ''}
${adOn ? `<meta name="google-adsense-account" content="ca-${adId}">\n` : ''}${adOn && pageAds ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${adId}" crossorigin="anonymous"></script>` : ''}
</head>
<body>
<svg width="0" height="0" class="sprite" aria-hidden="true"><defs>${Object.entries(ICON).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('')}</defs></svg>
<a class="skip" href="#main">Skip to the news</a>
<header class="hd"><div class="wrap hd1"><a class="logo" href="${S.u('/')}" aria-label="${esc(cfg.name)} front page">${mark(30)}</a>
<div class="askapp" data-mount="ask" data-props="{}"><form class="ask" role="search">${ic('search')}<input id="ask" name="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="Search, or type 5 ft 11 in to cm" aria-label="Search the news, convert or calculate"></form><div class="askpop" id="askpop" hidden><output for="ask" id="askout"></output><ul class="hits" id="hits"></ul><p class="try">Try one of these</p><div class="chips">${['5 ft 11 in to cm', '100 USD to EUR', '3pm New York in Paris', '18% tip on 64.20', 'next full moon'].map(c => `<button type="button">${c}</button>`).join('')}</div></div></div>
<div class="acts"><a class="ib" href="${S.u('/saved/')}" aria-label="Saved stories">${ic('save')}<b id="savedn"></b></a>${cfg.bell ? `<button class="ib" type="button" id="bell" data-bell aria-label="Notifications about new pieces" aria-pressed="false">${ic('bell')}</button>` : ''}<button class="ib" type="button" id="theme" aria-label="Dark mode" aria-pressed="false">${ic('moon')}${ic('sun')}</button></div></div>
<nav class="nav" aria-label="Sections"><div class="wrap">${nav.map(([p, n]) => `<a href="${S.u(p)}"${p === path ? ' aria-current="page"' : p === crumbs[0]?.[0] ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</div></nav></header>
<div id="page">${S.band(path)}<main id="main"${reader}>${main}</main></div>
<footer class="foot"><div class="wrap"><p class="fmark">${mark(64)}</p><p class="fline">${esc(cfg.tagline)}</p><div class="cols"><div><h2>News</h2>${open.map(([k, n]) => `<a href="${S.u(`/${k}/`)}">${n}</a>`).join('')}</div><div><h2>Tools</h2>${TOOLS.map(t => `<a href="${S.u(t.path)}">${t.name}</a>`).join('')}</div><div><h2>Games</h2><a href="${S.u(RACE.path)}">${RACE.name}</a>${[...BOARD, ...GAMES].map(t => `<a href="${S.u(t.path)}">${t.name}</a>`).join('')}<h2>Read</h2>${ed.own?.some(s => s.topic === 'haiti') ? `<a href="${S.u('/haiti/')}">Haiti news</a>` : ''}${ed.own?.some(s => s.desk === 'news') ? `<a href="${S.u('/news/')}">News by day</a>` : ''}${ed.gourde?.length ? `<a href="${S.u('/currency/usd-to-htg/')}">Dollar to gourde</a>` : ''}${ed.own?.some(s => !s.auto) ? `<a href="${S.u('/articles/')}">Our articles</a>` : ''}<a href="${S.u('/explainers/')}">Explainers</a><a href="${S.u('/saved/')}">Saved stories</a></div><div><h2>${esc(cfg.name)}</h2><a href="${S.u('/about/')}">About</a><a href="${S.u('/sources/')}">Sources and licenses</a><a href="${S.u('/credits/')}">Photo credits</a><a href="${S.u('/contact/')}">Contact</a>${S.profiles.map(([p, n]) => `<a href="${esc(p)}" target="_blank" rel="me noopener">Follow us on ${esc(n)}</a>`).join('')}<a href="${S.u('/privacy/')}">Privacy</a><a href="${S.u('/terms/')}">Terms</a></div></div>
<p class="fine">${esc(S.what)} Edition of ${S.longDate(ed.T)}, ${S.clock(ed.now)}. ${S.theirs ? 'Articles and photos' : 'Photos'} are used under the licenses named beside them.${S.wiki ? ' Event summaries come from Wikipedia contributors, CC BY-SA 4.0.' : ''} Weather from MET Norway.</p></div></footer>
<dialog id="reader" aria-label="Story"><div class="rbar"><button class="ib" type="button" data-r="close" aria-label="Close the story">${ic('x')}</button><span class="rprog"><i></i></span><button class="ib" type="button" data-r="type" aria-label="Text size">${ic('type')}</button><button class="ib" type="button" data-r="listen" aria-label="Listen to this story" hidden>${ic('play')}${ic('stop')}</button><button class="ib" type="button" data-r="share" aria-label="Share">${ic('share')}</button></div><div class="rbody" tabindex="-1"></div></dialog>
<div id="toast" role="status" aria-live="polite"></div>
<script type="module" src="${S.file('js/core.js')}${S.q || ''}"></script>
</body></html>`);
  };
  return S;
}

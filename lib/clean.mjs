// Prepares a licensed article for this site: keeps the words, links and structure, drops scripts, embeds and pictures.
import { decode, plain } from './parse.mjs';
const KEEP = new Set(['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'em', 'strong', 'a', 'br', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'sup', 'sub']), AS = { i: 'em', b: 'strong', h1: 'h2', h5: 'h4', h6: 'h4', cite: 'em' };
const BLOCK = new Set(['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'table', 'tr', 'td', 'th', 'thead', 'tbody']);
const DROP = /<(script|style|figure|figcaption|iframe|form|svg|video|audio|object|embed|noscript|button|aside|select|textarea|picture|nav)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const text = s => decode(s).replace(/[\u200b\u00ad]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const href = (attrs, base) => { const m = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i); if (!m) return ''; let h = decode(m[1] ?? m[2]).trim(); const mg = h.match(/^mongabay:\/\/article\/([\w-]+)/i); if (mg) h = 'https://news.mongabay.com/?name=' + mg[1]; try { const u = new URL(h, base); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };
/** Blocks that are not part of the text, known by their class: captions, cards for other stories, share buttons, sign-up boxes. */
const JUNK = /\bclass\s*=\s*["'][^"']*(?:wp-caption|caption-text|element-caption|article-hero|post-card|embedded-content|gallery|slider|splide|swiper|carousel|share(?!d)|social-|newsletter|sign-?up|promo|related|republish|donat|author-box|byline)/i;
function cut(h) {
  const ATT = `(?:"[^"]*"|'[^']*'|[^'">])*`, re = new RegExp(`<(div|section|article|aside|header|footer|ul|ol|dl|p|blockquote|span)\\b${ATT}>`, 'gi'); let out = '', at = 0, m;
  while ((m = re.exec(h))) {
    if (!JUNK.test(m[0])) continue; const t = new RegExp(`<(/?)${m[1]}\\b${ATT}>`, 'gi'); t.lastIndex = m.index; let n = 0, x, end = -1;
    while ((x = t.exec(h))) { n += x[1] ? -1 : 1; if (!n) { end = t.lastIndex; break; } }
    if (end > 0) { out += h.slice(at, m.index) + ' '; at = re.lastIndex = end; }
  }
  return out + h.slice(at);
}
const PIC = /(?:^|[.!?”"’)\]]\s+)((?:(?:featured?|banner|cover|header|personal|main)\s+)?(?:image|photo|photograph|picture|screenshot|collage|illustration|graphic|map|video)s?\b[^.!?]{0,40}?(?:\bby\b|\bvia\b|\bfrom\b|\bcourtesy\b|\bcredit\b|©|\bcreated\b|\btaken\b|\barchive\b|:)[^!?]{0,150})$/i, VERB = /\b(?:shows?|showed|shown|is|are|was|were|has|have|had|will|reveal\w*|depict\w*|suggest\w*|circulat\w*|went|appear\w*|captur\w*|document\w*)\b/i;
const RIGHTS = /(?:(?:^|[.!?”"’)]\s+)(?:fair use|public domain|cc[ -]by[-\w. ]{0,14})|(?:^|[,.!?”"’)]\s+)used with (?:\w+ )?permission)[.)]*$/i, AGENCY = /\([^()]{2,90}(?:\/|for |via )\s?[A-Z][^()]{1,60}\)$/;
/** The words under a picture, left behind when the picture is not shown. */
export const caption = t => words(t) <= 75 && (RIGHTS.test(t) || AGENCY.test(t) || (m => !!m && !VERB.test(m[1]))(t.match(PIC)));
const DATE = /^(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day,? )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.? \d{1,2},? \d{4}$/i, same = t => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/** The outermost pieces of cleaned HTML, each of them complete. */
function pieces(h) {
  const out = []; let deep = 0, at = 0;
  for (const m of h.matchAll(/<(\/?)([a-z][a-z0-9]*)[^>]*>/g)) {
    if (m[2] === 'br') continue; const end = m.index + m[0].length;
    if (m[1]) { if (!--deep) { out.push(h.slice(at, end)); at = end; } } else if (!deep++) { if (m.index > at) out.push(h.slice(at, m.index)); at = m.index; }
  }
  if (at < h.length) out.push(h.slice(at)); return out;
}
const WRAP = '(?:\\s|</?(?:p|em|strong)>)*', LINK = new RegExp(`^<blockquote>${WRAP}<a [^>]*>[^<]*</a>${WRAP}</blockquote>$`);
/** Takes out what repeats the page's own header and footer: the headline, byline, date, credit line, lone captions and lists of other stories. */
export function tidy(h, { title = '', captions = false } = {}) {
  const list = pieces(String(h || '')), txt = list.map(p => plain(p)), body = t => words(t) > 14 && !caption(t), first = txt.findIndex(body), last = txt.findLastIndex(body);
  return list.filter((p, i) => {
    const t = txt[i], n = words(t), edge = first < 0 || i < first || i > last; if (!t) return false;
    if (/^<h[234]/.test(p) && title && same(t) === same(title)) return false;
    if (/^originally published (?:on|by|in)\b/i.test(t) && n < 14) return false;
    if (/^(?:see (?:also|related)|related|read (?:more|also|next)|also read|more (?:from|on|stories))\b[^.]{0,60}:?$/i.test(t) && n < 9) return false;
    if (/^feedback\s*:/i.test(t) || (/\bpost a public comment\b/i.test(t) && n < 50)) return false;
    if (/^for (?:media|press) inquiries/i.test(t) || (/\[email\s*protected\]/i.test(t) && n < 30) || LINK.test(p)) return false;
    if (edge && (DATE.test(t) || (/^(?:by|written by|words by|text by) \p{Lu}/iu.test(t) && n < 16) || /^(?:disponible en|available in|leer en|read (?:this )?in) \p{L}+$/iu.test(t))) return false;
    if (captions && /^<[uo]l>/.test(p)) { const li = [...p.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(l => plain(l[1])); return !li.length || li.filter(caption).length / li.length <= .6; }
    return !(captions && !/^<(?:h|table|blockquote)/.test(p) && caption(t));
  }).join('').trim();
}
export function clean(html, base = 'https://example.org/') {
  let h = cut(String(html || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\r/g, '')); for (let i = 0; i < 4 && DROP.test(h); i++) { DROP.lastIndex = 0; h = h.replace(DROP, ' '); } DROP.lastIndex = 0;
  const open = []; let out = '', at = 0; const close = () => { out += `</${open.pop()}>`; }, para = t => { if (t.trim() && !open.some(o => o === 'p' || o === 'li' || /^h\d$/.test(o) || o === 'td' || o === 'th' || o === 'blockquote')) { out += '<p>'; open.push('p'); } out += text(t); };
  for (const m of h.matchAll(/<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g)) {
    para(h.slice(at, m.index)); at = m.index + m[0].length; let n = m[2].toLowerCase(); n = AS[n] || n; if (!KEEP.has(n)) { if (/^(div|section|article)$/.test(n) && open.at(-1) === 'p') close(); continue; }
    if (n === 'br') { if (!m[1]) out += '<br>'; continue; }
    if (m[1]) { if (open.includes(n)) while (open.length) { const t = open.at(-1); close(); if (t === n) break; } continue; }
    if (BLOCK.has(n) && open.includes('p')) while (open.includes('p')) close();
    if (n === 'li' && open.lastIndexOf('li') > Math.max(open.lastIndexOf('ul'), open.lastIndexOf('ol'))) while (open.length) { const t = open.at(-1); close(); if (t === 'li') break; }
    if (/^h\d$|^p$/.test(n)) while (open.length && !BLOCK.has(open.at(-1))) close();
    if (n === 'a') { if (open.includes('a')) while (open.includes('a')) close(); const u = href(m[3], base); if (!u) continue; out += `<a href="${u.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" target="_blank" rel="noopener">`; } else out += `<${n}>`;
    open.push(n);
  }
  para(h.slice(at)); while (open.length) close();
  for (let i = 0; i < 4; i++) out = out.replace(/<(p|em|strong|a|li|h[234]|blockquote|sup|sub|td|th)(?: [^>]*)?>(?:\s|&nbsp;|\u00a0|<br>)*<\/\1>/g, ' ');
  return out.replace(/(?:<br>\s*)+<\/p>/g, '</p>').replace(/<p>(?:\s*<br>)+/g, '<p>').replace(/<p>\s*(?:<(?:em|strong)>\s*)*(?:Banner image|FEEDBACK:|Republish this|Subscribe to|Sign up for)[\s\S]*?<\/p>/gi, '').replace(/[ \t\u00a0]*\n\s*/g, ' ').replace(/ {2,}/g, ' ').replace(/> <(p|h\d|ul|ol|blockquote|table)/g, '><$1').trim();
}
export const words = h => (String(h).replace(/<[^>]*>/g, ' ').match(/[\p{L}\p{N}][\p{L}\p{N}'’.,-]*/gu) || []).length;
/** The first few paragraphs, for publishers who allow an extract and a link. */
export const opening = (h, n = 3) => [...String(h).matchAll(/<p>[\s\S]*?<\/p>/g)].map(m => m[0]).filter(p => words(p) > 5).slice(0, n).join('');
/** Text of a Federal Reserve press release page. */
export const pageText = h => { const a = h.search(/id="article"/), b = h.search(/id="lastUpdate"/); if (a < 0) return ''; return [...h.slice(a, b > a ? b : undefined).matchAll(/<p(\s[^>]*)?>([\s\S]*?)<\/p>/gi)].filter(m => !/article__time|releaseTime|share/i.test(m[1] || '')).map(m => `<p>${m[2]}</p>`).join(''); };

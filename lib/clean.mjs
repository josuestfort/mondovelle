// Prepares a licensed article for this site: keeps the words, links and structure, drops scripts, embeds and pictures.
import { decode } from './parse.mjs';
const KEEP = new Set(['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'em', 'strong', 'a', 'br', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'sup', 'sub']), AS = { i: 'em', b: 'strong', h1: 'h2', h5: 'h4', h6: 'h4', cite: 'em' };
const BLOCK = new Set(['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'table', 'tr', 'td', 'th', 'thead', 'tbody']);
const DROP = /<(script|style|figure|figcaption|iframe|form|svg|video|audio|object|embed|noscript|button|aside|select|textarea|picture|nav)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const text = s => decode(s).replace(/[\u200b\u00ad]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const href = (attrs, base) => { const m = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i); if (!m) return ''; let h = decode(m[1] ?? m[2]).trim(); const mg = h.match(/^mongabay:\/\/article\/([\w-]+)/i); if (mg) h = 'https://news.mongabay.com/?name=' + mg[1]; try { const u = new URL(h, base); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };
export function clean(html, base = 'https://example.org/') {
  let h = String(html || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\r/g, ''); for (let i = 0; i < 4 && DROP.test(h); i++) { DROP.lastIndex = 0; h = h.replace(DROP, ' '); } DROP.lastIndex = 0;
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

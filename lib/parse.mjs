// Readers for the formats news sources publish: RSS, Atom, WordPress JSON, Wikipedia wikitext, USGS text.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ntilde: 'ñ', ouml: 'ö', uuml: 'ü', auml: 'ä', pound: '£', euro: '€', copy: '©', deg: '°', times: '×', middot: '·', bull: '•', minus: '−', thinsp: ' ', zwnj: '', shy: '' };
export const decode = s => String(s ?? '').replace(/&(#x[\da-f]+|#\d+|[a-z]+\d?);/gi, (m, e) => { if (e[0] === '#') { const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; } return ENT[e.toLowerCase()] ?? m; });
export const plain = s => decode(decode(String(s ?? '').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|figure|iframe)[\s\S]*?<\/\1>/gi, ' ').replace(/<sup[^>]*>\s*([23])\s*<\/sup>/gi, (m, d) => d === '2' ? '²' : '³')
  .replace(/<\/?(?:a|b|i|em|strong|span|small|abbr|cite|q|u|sup|sub|font|bdi|nowiki)\b[^>]*>/gi, '').replace(/<[^>]*>/g, ' '))).replace(/<[^>]*>/g, ' ').replace(/[\u200b\u00ad]/g, '').replace(/\s+/g, ' ').replace(/(\p{L}|\p{N}|[”’)]) ([,;)])/gu, '$1$2').replace(/\( (?=\S)/g, '(').trim();
const EN = new Set('the of and to in is that for on with as are was by at from it this be have has not they but or an how why what your who will can its their more about after over into than we you our'.split(' '));
/** Some publishers mix in articles in other languages. */
export const english = t => { const w = plain(t).toLowerCase().match(/[\p{L}’']+/gu) || []; return w.length < 12 || w.filter(x => EN.has(x)).length / w.length > .12; };
const unCdata = s => { const m = String(s ?? '').match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/); return m ? m[1] : decode(s ?? ''); };
const tag = (x, n) => { const m = x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i')); return m ? unCdata(m[1]).trim() : ''; };
const attr = (t, n) => { const m = t.match(new RegExp(`\\b${n}=(?:"([^"]*)"|'([^']*)')`, 'i')); return m ? decode(m[1] ?? m[2]) : ''; };

/** Cut a summary at a sentence or word end. Source excerpts that trail off lose their "[…]". */
export function trim(s, max = 230) {
  let t = plain(s).replace(/\s*\[(?:…|\.\.\.)\]\s*$/, ' …').replace(/\s*(Continue reading|Read more).{0,60}$/i, '').replace(/^[A-Z][A-ZÀ-Ý .,'’-]{3,40}(?:, [A-Z][a-zA-Z ]+)? [—–-] /, '').trim();
  if (t.length <= max && !/…$/.test(t)) return t;
  const cut = t.slice(0, max), stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '), cut.lastIndexOf('.” ') + 1);
  if (stop > 60) return cut.slice(0, stop + 1).trim();
  return cut.replace(/\s*…$/, '').replace(/[\s,;:–—-]+\S*$/, '') + '…';
}
export function rss(x) {
  const atom = /<feed[\s>]/i.test(x.slice(0, 2000)), out = [];
  for (const m of x.matchAll(atom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi)) {
    const e = m[0]; let link;
    if (atom) { const L = [...e.replace(/<content[\s\S]*?<\/content>/i, '').matchAll(/<link\b[^>]*>/gi)].map(l => l[0]); link = attr(L.find(l => /rel=["']alternate/.test(l)) || L.find(l => !/rel=/.test(l)) || L[0] || '', 'href'); } else link = tag(e, 'link') || tag(e, 'guid');
    const head = atom ? e.replace(/<content[\s\S]*?<\/content>/i, '') : e;
    out.push({ title: plain(tag(head, 'title')), link: link.trim(), date: tag(head, 'pubDate') || tag(head, 'published') || tag(head, 'dc:date') || tag(head, 'updated'), text: tag(head, atom ? 'summary' : 'description'), html: atom ? tag(e, 'content') : tag(e, 'content:encoded') || (/<p[\s>]/i.test(tag(e, 'description')) ? tag(e, 'description') : ''), by: plain(atom ? tag(tag(head, 'author') ? head.match(/<author>[\s\S]*?<\/author>/i)?.[0] ?? '' : '', 'name') : tag(e, 'dc:creator')) });
  }
  return out;
}
export const wp = j => JSON.parse(j).map(p => ({ title: plain(p.title?.rendered), link: p.link, date: p.date_gmt ? p.date_gmt + 'Z' : p.date, text: p.excerpt?.rendered || '', html: p.content?.rendered || '', by: plain(p.yoast_head_json?.author || '') || (p.class_list || []).filter(c => /^byline-/.test(c)).map(c => c.slice(7).split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ')).join(', ') }));

/* ---- Wikipedia ---- */
export function wiki(s) { // wikitext → plain text
  let t = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '');
  for (let i = 0; i < 5 && /\{\{/.test(t); i++) t = t.replace(/\{\{([^{}]*)\}\}/g, (m, b) => { const p = b.split('|').map(x => x.trim()), n = p[0].toLowerCase(), v = p.slice(1).filter(x => !/^\w+=/.test(x)); return /^(cvt|convert)$/.test(n) ? `${v[0]} ${v[1]}` : /^(nowrap|small|lang|transl|ill|visible anchor|usd|us\$)$/.test(n) ? v[n === 'lang' || n === 'transl' ? v.length - 1 : 0] ?? '' : /^(circa|c\.)$/.test(n) ? 'c. ' + (v[0] ?? '') : ''; });
  t = t.replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, '').replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2').replace(/\[\[([^\]]*)\]\]/g, '$1').replace(/'{2,}/g, '');
  return plain(t).replace(/\s*\((?:[^()]*\b)?(?:pictured|depicted[^()]*)\)/gi, '').replace(/ ([.,;:])/g, '$1').trim();
}
/** Portal:Current events day page → [{ cat, topic, text, refs:[{url,name}], page }] */
export function wikiEvents(w) {
  const out = []; let cat = '', trail = [];
  for (let line of w.replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    line = line.trim(); const h = line.match(/^(?:'''|;)\s*([^*'].*?)(?:''')?$/); if (h && !/^\*/.test(line)) { cat = wiki(h[1]); trail = []; continue; }
    const b = line.match(/^(\*+)\s*(.*)$/); if (!b) continue; const d = b[1].length, refs = [];
    const body = b[2].replace(/\[(https?:\/\/[^\s\]]+)\s+\(?([^\]]*?)\)?\]/g, (m, url, n) => { refs.push({ url, name: wiki(n.replace(/\{\{small\|[^}]*\}\}/g, '')).replace(/[()]/g, '').trim() }); return ''; });
    const link = b[2].match(/\[\[([^\]|#]+)/)?.[1];
    if (!refs.length) { trail = trail.slice(0, d - 1); trail[d - 1] = { text: wiki(body), page: link }; continue; }
    const topic = trail.slice(0, d - 1).filter(Boolean).at(-1); out.push({ cat, topic: topic?.text || '', page: topic?.page || link || '', text: wiki(body), refs, links: [...b[2].matchAll(/\[\[([^\]|#]+)/g)].map(m => m[1].trim()).filter(t => !/^(File|Image|Category):/i.test(t)) });
  }
  return out;
}
/** "On this day" page → [{ y, text }], the shown entries first, then the vetted "Eligible" pool. */
export function wikiDay(w) {
  const pool = w.match(/==\s*Eligible\s*==([\s\S]*?)(?:\n==|\{\{divhide\|end)/)?.[1] || '', shown = w.split('</noinclude>')[1] || w;
  const read = (s, main) => [...s.replace(/<!--[\s\S]*?-->/g, '').matchAll(/^\*\s*\[\[(?:AD )?(\d{1,4})(?:\|[^\]]*)?\]\]\s*[–-]\s*(.+)$/gm)].map(m => ({ y: +m[1], text: wiki(m[2]), main }));
  return [...read(shown, true), ...read(pool, false)];
}
export const quakes = t => t.trim().split('\n').slice(1).map(l => l.split('|')).filter(c => c.length > 12).map(c => ({ id: c[0], t: Date.parse(c[1] + 'Z'), lat: +(+c[2]).toFixed(2), lon: +(+c[3]).toFixed(2), depth: Math.round(+c[4]), mag: +(+c[10]).toFixed(1), place: c[12] }));

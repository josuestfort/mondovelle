// The small part of Markdown an article needs, plus {{name}} for charts drawn at build time and ![caption](picture) for photos.
import { esc } from './html.mjs';
const inline = s => esc(s).replace(/!\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)/g, '').replace(/\[([^\]]+)\]\(((?:[^\s()]|\([^\s()]*\))+)\)/g, (m, t, h) => `<a href="${h}"${/^https?:/.test(h) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(“‘])\*(.+?)\*/g, '$1<em>$2</em>').replace(/`(.+?)`/g, '<code>$1</code>');
export function front(raw) { const src = raw.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'), m = src.match(/^\s*---[ \t]*\n([\s\S]*?)\n?---[ \t]*(?:\n|$)([\s\S]*)$/); const meta = {}; if (m) for (const l of m[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } return { meta, body: m ? m[2] : src }; }
export function md(src, charts = {}, picture = () => '') {
  return src.trim().split(/\n{2,}/).map(b => {
    b = b.trim(); let m; if ((m = b.match(/^!\[([^\]]*)\]\((.+)\)$/))) return picture(m[1].trim(), m[2].trim()); if ((m = b.match(/^\{\{([\w-]+)\}\}$/))) return charts[m[1]]?.() ?? '';
    if ((m = b.match(/^(#{2,3}) (.+)$/))) return `<h${m[1].length} id="${m[2].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}">${inline(m[2])}</h${m[1].length}>`;
    const L = b.split('\n'); if (L.every(l => /^[-*] /.test(l))) return `<ul>${L.map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`; if (L.every(l => /^\d+\. /.test(l))) return `<ol>${L.map(l => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    if (L.every(l => /^> ?/.test(l))) return `<blockquote><p>${inline(L.map(l => l.replace(/^> ?/, '')).join(' '))}</p></blockquote>`;
    if (L.length > 2 && L.every(l => /^\|/.test(l))) { const R = L.filter(l => !/^\|[\s:|-]+$/.test(l)).map(l => l.replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim()))); return `<div class="scroll"><table><thead><tr>${R[0].map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${R.slice(1).map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
    return `<p>${inline(L.join(' '))}</p>`;
  }).join('\n');
}

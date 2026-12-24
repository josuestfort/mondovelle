// When each page last changed, for sitemap.xml. A new build is not a change: the date of a page moves only when its words or its links do.
// Google compares these dates with the pages and stops believing a site whose dates are not true.
import { createHash } from 'node:crypto';
/** What a page says: its words and links, without the row of other tools below it and without what changes by itself, such as "3 hours ago" and the results of a calculator. */
export const gist = html => html.replace(/<section class="wrap tools">[^]*$/, ' ').replace(/<(script|style|svg|time|output)\b[^]*?<\/\1>/g, ' ').replace(/<a\b[^>]*?\bhref="([^"]*)"[^>]*>/g, ' [$1] ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
/** What a list of stories says: which stories, in which order. */
export const listed = html => [...html.matchAll(/href="([^"#?]*\/(?:story|event|articles|explainers)\/[^"#?]+)"/g)].map(m => m[1]).filter((u, i, a) => a.indexOf(u) === i).join(' ');
const mark = s => createHash('sha1').update(s).digest('hex').slice(0, 16);
/** { path: [mark, time] } for this build. `was` is what the last build wrote down. A page without an entry counts as changed now. */
export const dates = (pages, was, now) => Object.fromEntries(pages.map(p => { const m = mark(p.gist), old = was?.[p.path]; return [p.path, [m, Array.isArray(old) && old[0] === m && old[1] <= now ? old[1] : now]]; }));

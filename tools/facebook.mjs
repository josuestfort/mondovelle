#!/usr/bin/env node
// For whoever puts our pieces on the page "Mondovelle" on Facebook (content/FACEBOOK.md).
//   node tools/facebook.mjs FILE     FILE is Buffer's list of the posts on that page (list_posts, saved to a file). Shows the posts that are missing there, each with
//                                    its time, its exact words, and the address of its photo.
//   --report REPORT                  reads the pieces from this file and not from the report of the latest edition on GitHub (for the tests)
//   --now 2026-12-30T13:42:00Z       for the tests
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { bare, fresh, plan, posted, purse, read } from '../lib/facebook.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), cfg = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8')), args = process.argv.slice(2), val = n => { const i = args.indexOf('--' + n); return i < 0 ? '' : args.splice(i, 2)[1] || ''; }, from = val('report'), now = Date.parse(val('now')) || Date.now(), [file] = args, links = cfg.facebook?.links || 0, tz = cfg.timezone;
const stop = say => { console.log(say); process.exit(1); };
if (!file || !fs.existsSync(file)) stop('node tools/facebook.mjs FILE   (FILE: the list of posts from Buffer. Without it nobody knows what is on the page already, so nothing is planned.)');
let posts; try { posts = posted(fs.readFileSync(file, 'utf8')); } catch (e) { stop(`The list from Buffer cannot be read: ${e.message}. Plan nothing.`); } if (!posts.length) stop('The list from Buffer is empty, although there are posts on the page. Plan nothing.');
const live = `https://github.com/josuestfort/mondovelle/releases/download/live/report.txt?${Date.now()}`, get = async () => { try { const r = await fetch(live, { signal: AbortSignal.timeout(20e3) }); if (r.ok) return await r.text(); } catch { /* some workspaces reach the web only through curl */ } return execFileSync('curl', ['-sSfL', '--max-time', '40', live], { encoding: 'utf8' }); };
let pieces; try { pieces = read(from ? fs.readFileSync(from, 'utf8') : await get()); } catch (e) { stop(`The list of our pieces cannot be read: ${e.message}. Plan nothing.`); }
const list = fresh(pieces, posts, now, tz, undefined, cfg.facebook?.first), out = plan(list, { posts, now, tz, links, site: cfg.domain.replace(/\/$/, '') }), waiting = posts.filter(x => x.status === 'scheduled').length;
console.log(out.length ? `${out.length} TO POST${out.length < list.length ? ` (${list.length - out.length} more have to wait for the next run)` : ''}\n${JSON.stringify(out, null, 1)}` : `NOTHING TO POST. ${posts.length - waiting} posts are on the page, ${waiting} are waiting.`);
const none = bare(pieces, posts, now, tz); if (none.length) console.log(`WITHOUT A PHOTO, so not for Facebook until it has one: ${none.map(p => `“${p.title}”`).join(', ')}`);
const lately = posts.filter(x => x.status === 'error' && !(now - x.t > 864e5)); if (lately.length) console.log(`REFUSED BY FACEBOOK in the last day: ${lately.map(x => `“${x.text.split('\n')[0].slice(0, 90)}” (${x.why})`).join(', ')}`);
if (links && purse(posts, links, tz).free) console.log(`NO LINK LIMIT: Facebook has taken more than ${links} posts with a link in one month, so its limit does not hold for this page.`);

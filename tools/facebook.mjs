#!/usr/bin/env node
// For whoever puts our pieces on the page "Mondovelle" on Facebook (content/FACEBOOK.md).
//   node tools/facebook.mjs FILE     FILE is Buffer's list of the posts on that page (list_posts, saved to a file). Shows the posts that are missing there, each with
//                                    its exact words, its address and its time.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { own } from '../lib/own.mjs'; import { SECTIONS, hash } from '../lib/edition.mjs'; import { explained, fresh, plan, posted } from '../lib/facebook.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), cfg = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8')), now = Date.now(), [file] = process.argv.slice(2);
if (!file || !fs.existsSync(file)) { console.log('node tools/facebook.mjs FILE   (FILE: the list of posts from Buffer. Without it nobody knows what is on the page already, so nothing is planned.)'); process.exit(1); }
let was; try { was = posted(fs.readFileSync(file, 'utf8')); } catch (e) { console.log(`The list from Buffer cannot be read: ${e.message}. Plan nothing.`); process.exit(1); }
if (!was.count) { console.log('The list from Buffer is empty, although there are posts on the page. Plan nothing.'); process.exit(1); }
const list = fresh([...own({ root, cfg, now, sections: SECTIONS, hash, log: () => {} }), ...explained(root, cfg.timezone)], was.seen, now, cfg.timezone), posts = plan(list, { ...was, now, tz: cfg.timezone, site: cfg.domain.replace(/\/$/, '') });
console.log(posts.length ? `${posts.length} TO POST${posts.length < list.length ? ` (${list.length - posts.length} more have to wait for the next run)` : ''}\n${JSON.stringify(posts, null, 1)}` : `NOTHING TO POST. On the page: ${was.seen.size} of our pieces, ${was.waiting} posts waiting.`);
const lately = was.failed.filter(f => !(now - f.t > 864e5)); if (lately.length) console.log(`REFUSED BY FACEBOOK in the last day: ${lately.map(f => `${f.path} (${f.why})`).join(', ')}`);

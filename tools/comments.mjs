// Comments of readers: takes one off the site, or adds a word that is refused. Then commit and push: a minute later it holds.
//   node tools/comments.mjs hide "Name" "The whole text of the comment"
//   node tools/comments.mjs refuse word [word ...]
//   node tools/comments.mjs words            shows the refused words
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site.config.json');
/** Letters and numbers only, so that line breaks and quotation marks do not matter. The same rule is in deploy/comments.php. */
export const mark = (name, text) => crypto.createHash('sha256').update((name + text).replace(/[^\p{L}\p{N}]+/gu, '')).digest('hex').slice(0, 16);
export const flat = s => s.toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '');

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [what, ...rest] = process.argv.slice(2), text = fs.readFileSync(file, 'utf8'), rules = JSON.parse(text).commentRules, words = Buffer.from(rules.refuse, 'base64').toString().split(',').filter(Boolean);
  const put = (key, value) => { const now = text.replace(new RegExp(`("${key}": )(\\[[^\\]]*\\]|"[^"]*")`), (_, a) => a + value); JSON.parse(now); fs.writeFileSync(file, now); };
  if (what === 'hide' && rest.length === 2) { const m = mark(...rest); put('hide', JSON.stringify([...new Set([...rules.hide, m])])); console.log(`${m} is on the list. Commit and push site.config.json.`); }
  else if (what === 'refuse' && rest.length) { put('refuse', JSON.stringify(Buffer.from([...new Set([...words, ...rest.map(flat)])].sort().join()).toString('base64'))); console.log('Added. Commit and push site.config.json.'); }
  else if (what === 'words') console.log(words.join(' '));
  else { console.error('hide "Name" "Text", refuse word ..., or words'); process.exit(1); }
}

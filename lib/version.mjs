// Styles and scripts carry the version of their content in the address: site.css?v=1a2b3c4d5e. Without it, a browser that was here
// before shows a new page with the old styles that it has saved, and new parts of the page then stand there without any design.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
/** All files below a folder, in a fixed order. */
export const walk = (dir, base = dir) => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).split(path.sep).join('/')]).sort() : [];
/** A short name for this very content. */
export const version = parts => { const h = createHash('sha256'); for (const p of parts) h.update(p).update('\0'); return h.digest('hex').slice(0, 10); };
/** A script asks for its neighbors with the same version, so that old and new scripts never meet either. */
export const stamp = (js, q) => q ? js.replace(/(\bfrom |\bimport\()(['`])(\.{1,2}\/[^'`]+?\.js)\2/g, (m, a, k, f) => a + k + f + q + k) : js;

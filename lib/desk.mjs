// What tools/haiti.mjs and tools/news.mjs do: brief, check, and publish after Josué's yes.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import * as H from './haiti.mjs'; import { when, own } from './own.mjs'; import { front } from './markdown.mjs'; import { SECTIONS, hash } from './edition.mjs'; import { library } from './photos.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), cfg = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8')), tz = cfg.timezone, sleep = s => new Promise(r => setTimeout(r, s * 1000));
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd(), tryGit = (...a) => { try { return git(...a); } catch { return null; } }, stop = (...say) => { console.log(say.join('\n')); process.exit(1); };
/** What the latest edition of the site knows about the day: the build writes it into its report, which anyone may read on GitHub. */
async function leads() { try { const t = await (await fetch('https://github.com/josuestfort/mondovelle/releases/download/live/report.txt', { signal: AbortSignal.timeout(20e3) })).text(); return t.match(/^LEADS[^\n]*\n([\s\S]*?)\nEND OF LEADS/m)?.[1] || ''; } catch { return ''; } }
export async function run(desk, argv) {
  const D = H.DESKS[desk], news = desk === 'news', yes = argv.includes('--approved'), [cmd, ...args] = argv.filter(a => !a.startsWith('--'));
  const files = args.map(a => path.relative(root, path.resolve(a)).split(path.sep).join('/')), live = f => { try { return execFileSync('git', ['show', `origin/main:${f}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } }, online = f => { const raw = live(f); return raw !== null && !H.waits(front(raw).meta); }; // a text that waits in the repository is not online yet
  /** After his yes: his name, the time of his yes, and the time that readers see. */
  function mark(f, all = 1) {
    const p = path.join(root, f), raw = fs.readFileSync(p, 'utf8'), m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/); if (!m) return; const now = H.stamp(Date.now(), tz), old = online(f), same = old && live(f) === raw; if (same && front(raw).meta.approved) { if (all > 1) return; stop('There is nothing new to publish.'); }
    const set = { ...(!old ? { date: now } : same ? {} : { updated: now }), author: H.APPROVAL.by, approved: now }; fs.writeFileSync(p, `---\n${[...m[1].split('\n').filter(l => !Object.keys(set).includes(l.split(':')[0])), ...Object.entries(set).map(([k, v]) => `${k}: ${v}`)].join('\n')}\n---\n${m[2]}`);
  }
  function wrong(f, must = false) {
    if (!f.startsWith(D.dir + '/') || !/^\/20\d\d-\d\d\/[a-z0-9]+(-[a-z0-9]+){1,11}\.md$/.test(f.slice(D.dir.length))) return [`the file must stand in ${D.dir}/YEAR-MONTH/ and have a short name of small letters, digits and hyphens, such as ${D.dir}/2026-12/coffee-harvest-north.md`]; if (!fs.existsSync(path.join(root, f))) return ['there is no such file'];
    const raw = fs.readFileSync(path.join(root, f), 'utf8'), k = front(raw).meta, now = Date.now(), fix = online(f), bad = H.check(raw, { now, t: when(k.date, tz), past: H.posts(root, when, tz, desk).filter(p => p.file !== f), photos: news ? library(root) : H.pictures(root), again: fix, must, desk });
    const name = path.basename(f, '.md'); if (own({ root, cfg, now: now + 36e5, sections: SECTIONS, hash, log: () => {} }).filter(a => a.slug === name).length > 1 || Object.keys(H.DESKS).flatMap(d => H.files(root, d)).filter(x => path.basename(x, '.md') === name).length > 1) bad.push('another article has the same address; choose another file name');
    return bad;
  }
  const report = (list, must) => { const l = list.map(f => [f, wrong(f, must)]); for (const [f, bad] of l) console.log(bad.length ? `NOT READY  ${f}\n${bad.map(b => '  - ' + b).join('\n')}` : `READY      ${f}${must ? '' : '\n           Now show Josué the whole text, and wait for his yes.'}`); return l.every(([, bad]) => !bad.length); };

  if (cmd === 'brief') console.log(news ? H.newsBrief(root, { now: Date.now(), tz, when, lib: library(root), leads: await leads() }) : H.brief(root, { now: Date.now(), tz, when }));
  else if (cmd === 'check' && files.length) process.exit(report(files) ? 0 : 1);
  else if (cmd === 'publish' && files.length) {
    if (files.length > 1 && !news) stop('Nothing was published. One post at a time: each one needs its own yes.'); if (!yes) stop(`Nothing was published. Josué has not approved ${files.length > 1 ? 'these texts' : 'this post'} yet.`, 'Show him the whole text in the chat and ask whether it may go online under his name. Only after his clear yes to this very text, run:', `  node tools/${desk}.mjs publish ${files.join(' ')} --approved`);
    const other = git('status', '--porcelain', '-uall').split('\n').filter(Boolean).map(l => l.slice(3).replace(/^"|"$/g, '')).filter(f => !files.includes(f)); if (other.length) stop('Nothing was published. These other files have changed, and a post may not touch them:', ...other.map(f => '  ' + f), 'Undo those changes (git checkout -- FILE, or delete a new file) and publish again.');
    if (tryGit('fetch', '-q', 'origin', 'main') === null) stop('Nothing was published: the repository cannot be reached.'); for (const f of files) if (fs.existsSync(path.join(root, f))) mark(f, files.length); if (!report(files, true)) stop('Nothing was published. Correct the post and publish again.');
    const who = tryGit('config', 'user.email') ? [] : ['-c', 'user.name=Mondovelle', '-c', 'user.email=mondovelle@users.noreply.github.com'], title = files.length > 1 ? `${files.length} pieces of ${H.stamp(Date.now(), tz).slice(0, 10)}` : front(fs.readFileSync(path.join(root, files[0]), 'utf8')).meta.title;
    git('add', '--', ...files); if (!git('diff', '--cached', '--name-only')) stop('There is nothing new to publish.'); git(...who, 'commit', '-q', '-m', `${news ? 'News' : 'Haiti'}: ${title}`);
    let sent = false; for (let i = 0; i < 4 && !sent; i++) { if (i) await sleep(5 * i); if (tryGit(...who, 'pull', '-q', '--rebase', 'origin', 'main') === null) { tryGit('rebase', '--abort'); continue; } sent = tryGit('push', '-q', 'origin', 'HEAD:main') !== null; }
    if (!sent) stop(`${files.length > 1 ? 'The texts are' : 'The post is'} ready but could not be sent to the repository. This run may have no permission to write there.`);
    const start = Date.now() - 6e4, sha = git('rev-parse', 'HEAD'), repo = 'josuestfort/mondovelle', page = files.map(f => `${cfg.domain}/articles/${path.basename(f, '.md')}/`).join('\n'); if (process.env.MONDOVELLE_NO_WAIT) { console.log('Sent.'); process.exit(0); } console.log('Sent. Waiting for the site to be built (about a minute).');
    for (let i = 0; i < 40; i++) {
      await sleep(12); let runs; try { const r = await fetch(`https://api.github.com/repos/${repo}/actions/runs?per_page=8`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'Mondovelle' } }); if (!r.ok) throw new Error(); runs = (await r.json()).workflow_runs; } catch { runs = null; }
      const done = runs?.find(r => r.status === 'completed' && r.conclusion !== 'cancelled' && (r.head_sha === sha || Date.parse(r.created_at) > start)); if (!done) continue;
      let text = ''; for (let k = 0; k < 4; k++) { try { text = await (await fetch(`https://github.com/${repo}/releases/download/live/report.txt?${Date.now()}`)).text(); } catch { /* try again */ } if (text.includes(`Run ${done.id}`)) break; await sleep(4); }
      const left = text.split('\n').filter(l => /is not shown/.test(l) && files.some(f => l.includes(path.basename(f)))); if (left.length) stop('The site was built without the post:', ...left);
      if (done.conclusion !== 'success') stop(`The build ended with "${done.conclusion}". The last lines of its report:`, ...text.trim().split('\n').slice(-8)); console.log(/web host has the new edition/i.test(text) ? `ONLINE\n${page}` : `BUILT, but the web host has not confirmed the new edition yet. It usually follows within half an hour.\n${page}`); process.exit(0);
    }
    console.log(`SENT, but the build could not be followed from here. It is usually online within ten minutes:\n${page}`);
  } else { console.log(`node tools/${desk}.mjs brief | check FILE | publish FILE --approved`); process.exit(1); }
}

// Asks the web host to tell the readers who turned on notifications (deploy/push.php). The host knows what it has told already, so
// asking when nothing is new does nothing. One call works for about twenty seconds; with many readers it takes several.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
/** What the host answered, as one line for the report. */
export function said(j) {
  if (!j.on) return `! Notifications do not work on the web host: ${j.why || 'no reason given'}`; if (j.busy) return 'Notifications: the web host is still busy with the last ones.'; if (j.first) return 'Notifications: ready. From now on new pieces are announced.';
  return `Notifications: ${j.title ? `“${j.title}” went to ${many(j.sent, 'reader')}${j.gone ? `, ${many(j.gone, 'mailbox', 'mailboxes')} no longer exist${j.gone === 1 ? 's' : ''}` : ''}${j.failed ? `, ${j.failed} did not go through` : ''}` : j.waiting ? `${many(j.waiting, 'piece')} will be announced later, so that there are not too many messages and none at night` : 'nothing new to announce'}. ${many(j.readers ?? 0, 'reader')} on the list.${j.trouble ? ` Last trouble: ${j.trouble}` : ''}`;
}
/** Calls until the host has reached everybody. */
export async function notify(url, { get = fetch, wait = ms => new Promise(r => setTimeout(r, ms)), agent = 'Mondovelle builder' } = {}) {
  let busy = 0; for (let i = 0; i < 90; i++) {
    const r = await get(`${url}?send=1&t=${Date.now()}`, { headers: { 'user-agent': agent }, signal: AbortSignal.timeout(100e3) }); if (r.status === 404) return 'Notifications: deploy/push.php is not on the web host yet.'; const t = await r.text(); let j; try { j = JSON.parse(t); } catch { return `! Notifications: the web host answered something else (${r.status}): ${t.slice(0, 120)}`; }
    if (j.more) continue; if (j.busy && busy++ < 6) { await wait(5000); continue; } return said(j);
  } return '! Notifications: not finished. The next edition goes on from here.';
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cfg = JSON.parse(fs.readFileSync(path.join(path.dirname(process.argv[1]), '../site.config.json'), 'utf8'));
  if (cfg.push && !cfg.pushRules?.off) try { console.log(await notify(cfg.domain.replace(/\/$/, '') + cfg.push, { agent: `Mondovelle builder (+https://github.com/${process.env.GITHUB_REPOSITORY || 'josuestfort/mondovelle'})` })); } catch (e) { console.log(`::warning::Notifications: the web host could not be reached: ${e.message}`); }
}

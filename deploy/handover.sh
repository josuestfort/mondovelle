#!/usr/bin/env bash
# Puts the packed site where the web host can collect it: the "live" release of this repository.
# New parts go up first, then version.json, which names them. Parts that only older builds used are removed last.
set -euo pipefail
cd "$(dirname "$0")/../package"
# GitHub itself stumbles now and then (HTTP 500), so an upload gets three tries.
send() { local n; for n in 1 2 3; do gh release upload live "$1" --clobber && return 0; [ "$n" = 3 ] || sleep "${PAUSE:-10}"; done; return 1; }
gh release view live >/dev/null 2>&1 || gh release create live --latest=false --title "Live site" --notes "The newest build of the site, packed for the web host, which collects it from here. Please do not delete it."
curl -fsSL --retry 2 "https://github.com/$GITHUB_REPOSITORY/releases/download/live/version.json" -o before.json || echo '{"parts":[]}' > before.json
have=$(gh release view live --json assets --jq '.assets[].name')
for f in *.zip; do if grep -qxF "$f" <<<"$have"; then echo "same  $f"; else send "$f"; echo "sent  $f"; fi; done
send version.json; echo "sent  version.json"
keep=$(node -p '["version.json","before.json"].flatMap(f=>JSON.parse(fs.readFileSync(f)).parts.map(p=>p.file)).join("\n")')
for f in $have; do if [[ $f == *.zip ]] && ! grep -qxF "$f" <<<"$keep"; then if gh release delete-asset live "$f" --yes; then echo "gone  $f"; else echo "left  $f, the next build removes it"; fi; fi; done # tidying up must never stop a new edition

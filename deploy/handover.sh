#!/usr/bin/env bash
# Puts the packed site where the web host can collect it: the "live" release of this repository.
# New parts go up first, then version.json, which names them. Parts that only older builds used are removed last.
set -euo pipefail
cd "$(dirname "$0")/../package"
gh release view live >/dev/null 2>&1 || gh release create live --latest=false --title "Live site" --notes "The newest build of the site, packed for the web host, which collects it from here. Please do not delete it."
curl -fsSL --retry 2 "https://github.com/$GITHUB_REPOSITORY/releases/download/live/version.json" -o before.json || echo '{"parts":[]}' > before.json
have=$(gh release view live --json assets --jq '.assets[].name')
for f in *.zip; do if grep -qxF "$f" <<<"$have"; then echo "same  $f"; else gh release upload live "$f" --clobber; echo "sent  $f"; fi; done
gh release upload live version.json --clobber; echo "sent  version.json"
keep=$(node -p '["version.json","before.json"].flatMap(f=>JSON.parse(fs.readFileSync(f)).parts.map(p=>p.file)).join("\n")')
for f in $have; do if [[ $f == *.zip ]] && ! grep -qxF "$f" <<<"$keep"; then gh release delete-asset live "$f" --yes; echo "gone  $f"; fi; done

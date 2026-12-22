#!/usr/bin/env bash
# Tells the web host that a new build is ready and waits until it has collected it.
set -uo pipefail
cd "$(dirname "$0")/.."
url=$(node -p 'const c=JSON.parse(fs.readFileSync("site.config.json"));c.updater?c.domain.replace(/\/$/,"")+c.updater:""')
want=$(node -p 'JSON.parse(fs.readFileSync("package/version.json")).id')
[ -z "$url" ] && { echo "No updater in site.config.json, so nobody was called."; exit 0; }
odd=0
for i in $(seq 1 15); do
  r=$(curl -sS -m 100 -A "Mondovelle builder (+https://github.com/$GITHUB_REPOSITORY)" -w '\n%{http_code}' "$url?q=1&t=$RANDOM" 2>&1)
  code=$(tail -n1 <<<"$r"); body=$(sed '$d' <<<"$r" | tr '\n' ' ' | head -c 300); echo "$code $body"
  case "$body" in
    *'"done":true'*"\"id\":$want"*) echo "The web host has the new edition."; exit 0;;
    *'"rested":true'*) sleep 20;; # it looked less than 45 seconds ago
    *'"done":'*) sleep 4;;
    *) odd=$((odd + 1)); [ "$odd" -ge 3 ] && break; sleep 5;;
  esac
done
echo "::warning::The web host did not confirm the new edition. A reader's browser will ask it again. You can also open $url yourself."

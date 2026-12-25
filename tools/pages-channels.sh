#!/usr/bin/env bash
set -euo pipefail
# Persistent deployment snapshots live on a dedicated branch, never in main.
root=$(pwd); work=$(mktemp -d); trap 'git worktree remove --force "$work/site" 2>/dev/null || true; rm -rf "$work"' EXIT
if git ls-remote --exit-code --heads origin pages-snapshots >/dev/null; then
 git fetch origin pages-snapshots
 git worktree add --detach "$work/site" FETCH_HEAD >/dev/null
else
 mkdir -p "$work/site"
fi
site="$work/site"
if [[ ${1:-beta} == promote ]]; then
 test -f "$site/beta/index.html"
 rsync -a --delete --exclude=.git --exclude=/beta/ "$site/beta/" "$site/"
else
 mkdir -p "$site/beta"
 rsync -a --delete "$root/app/src/main/assets/www/" "$site/beta/"
 if [[ ! -f "$site/index.html" ]]; then
   printf '%s\n' '<!doctype html><title>MIDI-Beat Stable</title><p>Stable has not been promoted yet. <a href="beta/">Play Beta</a>.</p>' > "$site/index.html"
 fi
fi
# Root service worker must never intercept Beta before its own worker takes control.
if [[ -f "$site/sw.js" ]] && ! grep -Fq 'scope.pathname+"beta/"' "$site/sw.js"; then
 sed -i '/const r=e.request,url=new URL(r.url),scope=new URL(self.registration.scope);/a\  if(url.pathname.startsWith(scope.pathname+"beta/"))return;' "$site/sw.js"
fi
mkdir -p "$root/.pages-output"
rsync -a --delete --exclude=.git "$site/" "$root/.pages-output/"
# Commit only after deployment succeeds, via the separate persist step.

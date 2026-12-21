#!/usr/bin/env bash
# Real Python server + actual playback and deliberately broken PWA audio cache.
set -euo pipefail
cd "$(dirname "$0")/.."
port=8766
log="$(mktemp)"
python3 -u -m http.server "$port" --bind 127.0.0.1 --directory app/src/main/assets/www >"$log" 2>&1 &
pid=$!
cleanup(){ kill "$pid" 2>/dev/null || true; rm -f "$log"; }
trap cleanup EXIT
for i in {1..30}; do
  if curl -fsS "http://127.0.0.1:$port/" -o /dev/null; then break; fi
  sleep .2
done
export BB_TEST_URL="http://localhost:$port/" BB_TEST_PUBLIC=1 BB_TEST_POISON=1
export NODE_PATH="$PWD/tools/startup-test/node_modules${NODE_PATH:+:$NODE_PATH}"
node tools/test-local-audio.cjs

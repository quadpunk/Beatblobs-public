#!/usr/bin/env bash
# Builds share the Gradle dependency cache. Do not refresh dependencies,
# switch mirrors, or loop aggressively after a Maven Central rate limit.
set -euo pipefail
case "${1:-}" in
  release) args=(assembleRelease -PbbRequireSigning=true) ;;
  debug) args=(assembleDebug) ;;
  *) echo 'Usage: bash tools/build-android-ci.sh release|debug' >&2; exit 2 ;;
esac
python3 tools/bump-cache.py
log="$(mktemp "${RUNNER_TEMP:-/tmp}/beatblobs-gradle.XXXXXX")"
trap 'rm -f "$log"' EXIT
for attempt in 1 2; do
  if ./gradlew "${args[@]}" --no-daemon --no-configuration-cache --console=plain 2>&1 | tee "$log"; then
    exit 0
  fi
  if grep -Eq 'repo\.maven\.apache\.org|repo1\.maven\.org' "$log" && grep -Eiq 'status code 429|HTTP[^[:space:]]* 429|Too Many Requests' "$log"; then
    if [[ "$attempt" -eq 1 ]]; then
      echo "::warning::Maven Central is rate limiting downloads. Waiting 120 seconds before one final attempt; reusing already downloaded dependencies."
      sleep 120
      continue
    fi
    echo "::error::Maven Central is still rate limiting dependencies (HTTP 429). Let the rate limit expire before rerunning this workflow. No APK was published."
  fi
  exit 1
done

#!/usr/bin/env bash
# Called only by the manually dispatched documentation job.
set -euo pipefail
: "${TARGET_BRANCH:?Missing target branch}"
: "${CAPTURE_SHA:?Missing capture revision}"
: "${CAPTURE_DIR:?Missing screenshot artifact directory}"
target="refs/heads/$TARGET_BRANCH"
git check-ref-format "$target"
if [ "$(git rev-parse HEAD)" != "$CAPTURE_SHA" ]; then
  echo "The checkout differs from the captured revision. No commit was made." >&2
  exit 1
fi
# Do not overwrite a newer README/game revision, even if a screenshot took minutes.
remote_sha="$(git ls-remote --heads origin "$target" | awk 'NR==1 {print $1}')"
if [ "$remote_sha" != "$CAPTURE_SHA" ]; then
  echo "Branch changed during the capture. Run again for the newest version; the screenshot artifact is available." >&2
  exit 1
fi
# A fresh checkout should not contain unrelated tracked changes.
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Unexpected changes in the checkout. Refusing to stage files." >&2
  exit 1
fi
python3 tools/apply-readme-capture.py "$CAPTURE_DIR"
git add -- README.md
while IFS= read -r -d '' name; do
  git add -- "docs/images/$name"
done < <(find "$CAPTURE_DIR/docs/images" -maxdepth 1 -type f -name '*.png' -printf '%f\0')
# Check the actual staged paths. No workflows, application code or settings can be committed.
while IFS= read -r -d '' name; do
  case "$name" in
    README.md|docs/images/*.png) ;;
    *) echo "Unexpected staged path: $name" >&2; exit 1 ;;
  esac
done < <(git diff --cached --name-only -z)
if git diff --cached --quiet; then
  echo "README and screenshots are already current."
  exit 0
fi
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git commit -m "docs: refresh MIDI-beat screenshots"
# A normal, non-force push rejects a competing commit that arrived since the check above.
git push origin "HEAD:$target"

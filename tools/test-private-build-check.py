"""Regression test: private paths allowed only in private test; never relax public guard."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
common_env = dict(os.environ)
for name in ("GITHUB_ACTIONS", "GITHUB_REPOSITORY", "GITHUB_EVENT_PATH"):
    common_env.pop(name, None)
with tempfile.TemporaryDirectory(prefix="bb-private-check-") as tmp:
    tmp = Path(tmp)
    # Copy only what the validator reads, not private DB contents or Git history.
    web = tmp / "app/src/main/assets/www"
    shutil.copytree(root / "app/src/main/assets/www", web,
                    ignore=shutil.ignore_patterns("mididb", "charts-db.json"))
    (tmp / "tools").mkdir()
    for name in ("check_public.py", "sync-studio.py"):
        shutil.copy2(root / "tools" / name, tmp / "tools" / name)
    checker = tmp / "tools/check_public.py"
    def run(*flags, env=None, ok=True, contains=None):
        proc = subprocess.run([sys.executable, str(checker), *flags],
                              cwd=tmp, env=env or common_env,
                              text=True, capture_output=True)
        output = proc.stdout + proc.stderr
        assert (proc.returncode == 0) == ok, output
        if contains:
            assert contains in output, output
    run()
    (web / "mididb").mkdir()
    (web / "mididb" / "m00.json").write_text("{}", encoding="utf-8")
    (web / "charts-db.json").write_text("{}", encoding="utf-8")
    run(ok=False, contains="charts-db.json")
    run("--private-test")
    event = tmp / "event.json"
    event.write_text(json.dumps({"repository": {
        "full_name": "quadpunk/Beatblobs", "private": True}}))
    private_env = dict(common_env, GITHUB_ACTIONS="true",
                       GITHUB_REPOSITORY="quadpunk/Beatblobs", GITHUB_EVENT_PATH=str(event))
    run("--private-test", env=private_env)
    # Public repository, even if a workflow tries the wrong mode.
    event.write_text(json.dumps({"repository": {
        "full_name": "quadpunk/Midibeat", "private": False}}))
    run("--private-test", env=dict(private_env, GITHUB_REPOSITORY="quadpunk/Midibeat"),
        ok=False, contains="only permitted")
    # Private mode does not bypass all other checks.
    (web / "mididb" / "secret.p12").write_text("dummy", encoding="utf-8")
    run("--private-test", ok=False, contains="secret.p12")
    (web / "mididb" / "secret.p12").unlink()
    (tmp / "mididb").mkdir()
    run("--private-test", ok=False, contains="mididb")
    (tmp / "mididb").rmdir()
    # Existing shared Studio check and required asset checks remain active.
    (web / "crowd-audio.js").unlink()
    run("--private-test", ok=False, contains="Missing offline asset: crowd-audio.js")
# The public signing/deployment gate must follow the renamed repository and
# still require its public default branch. The private test exception stays exact.
public_gate = "github.repository == 'quadpunk/Midibeat' && github.event.repository.private == false && github.ref == format('refs/heads/{0}', github.event.repository.default_branch)"
debug_gate = "github.repository != 'quadpunk/Midibeat' || github.event.repository.private != false || github.ref != format('refs/heads/{0}', github.event.repository.default_branch)"
for workflow in ("build-apk.yml", "static.yml"):
    assert public_gate in (root / ".github/workflows" / workflow).read_text()
apk_workflow = (root / ".github/workflows/build-apk.yml").read_text()
assert debug_gate in apk_workflow
assert "github.repository == 'quadpunk/Beatblobs' && github.event.repository.private == true" in apk_workflow
assert "quadpunk/Beatblobs-public" not in apk_workflow
print("PASS: strict public validation, exact private test exception, CI repo/visibility gate, key and asset checks")

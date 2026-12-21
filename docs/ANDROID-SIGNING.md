# Android release signing / Android-signerade uppdateringar

## Engångsinställning (Windows)

This is the publisher's one-time setup for **quadpunk/Beatblobs-public**, not a
requirement for players, the web version, or local development/debug builds.

Android only installs an APK as an update when the application ID and signing
identity match the installed app and its version code is accepted. The old
GitHub workflow built debug APKs on temporary runners. A newly generated debug
key cannot update an older APK signed by a different key.

The new workflow builds the **signed release APK** on the original project's
default branch, with a persistent owner-controlled PKCS#12 key. Other branches
and forks build debug APKs for testing only. The original public application ID
`se.beatblobs.app.community` is unchanged.

### 1. Create your private key and store GitHub Secrets

Run this script **on your own Windows computer**, in PowerShell, from the
repository folder (after extracting the update into it). It requires JDK 17
(`keytool`; Android Studio's bundled Java is also supported) and the GitHub CLI.

If GitHub CLI is not installed, you can install it with:

```powershell
winget install --id GitHub.cli
```

Open a new PowerShell window if necessary, navigate to the project, and run:

```powershell
powershell -NoProfile -File .\tools\setup-signing.ps1
```

If PowerShell blocks the downloaded script, review its contents first, then
unblock **that specific file** (do not change the system execution policy):

```powershell
Unblock-File .\tools\setup-signing.ps1
powershell -NoProfile -File .\tools\setup-signing.ps1
```

The script checks your GitHub login and signs in via your own browser if
needed. It checks for existing secrets before generating a new key. Choose
a password of at least 16 printable ASCII characters without spaces, and
store it in your password manager. It creates a key **outside the repository**:

```
%USERPROFILE%\.beatblobs-signing\beatblobs-release.p12
```

The script shows the certificate SHA-256 fingerprint (public information),
asks for confirmation, then sends three secrets directly to GitHub using the
authenticated CLI. Private values are sent through standard input, not
command arguments or files containing plaintext passwords.

- `BB_KEYSTORE_BASE64`: Base64-encoded password-protected PKCS#12 keystore.
- `BB_SIGNING_PASSWORD`: the keystore and key password.
- `BB_SIGNING_CERT_SHA256`: the 64-character SHA-256 signing certificate
  fingerprint (public information, kept with the other settings for simplicity).

**Keep an encrypted backup of the actual .p12 file and the password (stored
separately), in your own safe storage.** Never add the .p12, the encoded key or
password to the repository, a release, a build artifact, a chat, or a log.
Base64 encoding alone is not encryption. A lost or replaced private key can
prevent Android users from updating.

If the signing secrets already exist, the script deliberately does not
replace them. To repair an incomplete setup, use the *original* key and
`-RepairSecrets`. Never generate a new key just to repair a build.

#### Alternative: browser-only GitHub setup

If you don't want to install the GitHub CLI, use:

```powershell
powershell -NoProfile -File .\tools\setup-signing.ps1 -Manual
```

In [repository Actions secrets](https://github.com/quadpunk/Beatblobs-public/settings/secrets/actions),
choose **New repository secret** and create the three names listed above. The
script copies the encoded key once without displaying it, provides your
public certificate fingerprint, and prompts you to paste and save the key.
Clear clipboard history afterwards if it is enabled. Enter your chosen
password directly into GitHub's secret dialog. If those secrets already
exist, stop unless you are deliberately repairing the original key.

### 2. Run the signed build

Commit the prepared changes to the default branch. The first run may fail
with a clear configuration error until all three secrets are configured.
From the [Actions page](https://github.com/quadpunk/Beatblobs-public/actions),
choose **Build Android APK → Run workflow**, select the default branch, and
start the build. It validates public assets, uses `assembleRelease` with
mandatory release signing, checks the APK with Android's `apksigner`, compares
the SHA-256 fingerprint to the pinned certificate, and deletes the temporary
keystore. The workflow never falls back to debug signing on the publisher's
default branch when secrets are missing or wrong.

Download the artifact **MIDI-beat-Public-release**. Extract it and use
`MIDI-beat-Public-release.apk`. Upload only this verified APK to the existing
[Beatblobs Releases page](https://github.com/quadpunk/Beatblobs-public/releases/tag/Beatblobs).
No signing secrets are included in the artifact. The workflow does not modify
the GitHub release automatically. Do not publish the
`BeatBlobs-Public-debug-test-only` artifact as an app update.

### If a build fails with Maven Central HTTP 429

The CI workflow restores Gradle dependencies from its GitHub cache, avoids
overlapping builds of the same branch and makes just one delayed retry
(after two minutes) if Maven Central returns HTTP 429 / Too Many Requests.
It does not change dependencies or use alternative mirrors. If the second
attempt still fails, allow the temporary rate limit to expire before rerunning
the job. A rate limit is not an APK-signing failure. Do not repeatedly restart
the workflow or regenerate your signing key.

See [Maven Central consumption limits](https://central.sonatype.org/faq/429-error/).

### 3. Migrate once, then update normally

Before uninstalling the old debug APK, create an in-game backup and verify that
the backup file is saved somewhere outside the app (include audio where needed).
Uninstall the old debug version if Android refuses the first signed release,
install the signed release, and restore the backup. The old debug private key
cannot be reconstructed from its APK. If the original debug private key exists,
it can be used to sign updates, but a dedicated release key is recommended for
a public distribution.

Future release builds use the same application ID and private signing key;
increment Android's `versionCode` for every published application update
(`39` / `1.1.37-public` is the prepared starting version). Install over the
previous signed release rather than uninstalling. Existing app data should
remain intact. Local debug/private-edition builds may have different signing
identities or application IDs and should not be used as release updates.

For local development: `gradlew.bat assembleDebug`. No release secrets
required. Do not copy a debug build over a published signed release.

Official references:
- [Android app signing](https://developer.android.com/studio/publish/app-signing)
- [GitHub Actions secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)
- [GitHub CLI secret set](https://cli.github.com/manual/gh_secret_set)

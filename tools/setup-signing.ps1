# Run locally on the publisher's Windows PC, NEVER inside GitHub Actions.
# No private key or password is printed, included in a commit, or sent to ChatGPT.
[CmdletBinding()]
param(
    [ValidatePattern('^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$')]
    [string]$Repo = 'quadpunk/Beatblobs-public',
    [string]$Keystore = (Join-Path $HOME '.beatblobs-signing\beatblobs-release.p12'),
    [switch]$Manual,
    [switch]$RepairSecrets
)
$ErrorActionPreference = 'Stop'
if ($Repo -ine 'quadpunk/Beatblobs-public') {
    throw 'This script is for the original Beat Blobs public project. Forks must use their own signing configuration and app ID.'
}
$Keystore = [IO.Path]::GetFullPath($Keystore)
$repoRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd([char[]]'\/') + [IO.Path]::DirectorySeparatorChar
if ($Keystore.StartsWith($repoRoot, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Store your keystore OUTSIDE the Git working tree.'
}
$keytool = Get-Command keytool.exe -ErrorAction SilentlyContinue
if (-not $keytool) {
    $candidate = Join-Path $env:ProgramFiles 'Android\Android Studio\jbr\bin\keytool.exe'
    if (Test-Path -LiteralPath $candidate) { $keytoolPath = $candidate }
    else { throw 'Install JDK 17 (or Android Studio) and make keytool available on PATH.' }
} else { $keytoolPath = $keytool.Source }
$names = @('BB_KEYSTORE_BASE64', 'BB_SIGNING_PASSWORD', 'BB_SIGNING_CERT_SHA256')
$ghCommand = Get-Command gh.exe -ErrorAction SilentlyContinue
if (-not $Manual -and -not $ghCommand) {
    throw 'GitHub CLI is not installed. Install it (winget install --id GitHub.cli) or run with -Manual.'
}
if (-not $Manual) {
    $ghPath = $ghCommand.Source
    & $ghPath auth status --hostname github.com
    if ($LASTEXITCODE -ne 0) {
        Write-Host 'Sign in to GitHub in your own browser when prompted.'
        & $ghPath auth login --hostname github.com --web
        if ($LASTEXITCODE -ne 0) { throw 'GitHub sign-in did not finish.' }
    }
    $existingJson = & $ghPath secret list --app actions --repo $Repo --json name
    if ($LASTEXITCODE -ne 0) { throw 'Cannot list Actions secrets. Check that your GitHub account has repo admin access.' }
    $existing = @($existingJson | ConvertFrom-Json | Where-Object { $_.name -in $names })
    if ($existing.Count -gt 0) {
        if (-not (Test-Path -LiteralPath $Keystore)) {
            throw 'Signing secrets already exist. Restore the ORIGINAL private keystore from your own backup. Do not generate a replacement key.'
        }
        if (-not $RepairSecrets) {
            throw 'Signing secrets already exist. They were not changed. For a deliberate repair using the SAME original key, rerun with -RepairSecrets.'
        }
        Write-Warning 'Repair must use the exact same original keystore. A different signing certificate breaks Android updates.'
        if ((Read-Host 'Type SAME KEY to proceed') -cne 'SAME KEY') { throw 'Cancelled.' }
    }
} else {
    Write-Host "Open https://github.com/$Repo/settings/secrets/actions and check the three secret names before continuing."
    Write-Warning 'If a release key is already configured, do not generate or upload a different key.'
    if ((Read-Host 'Type CONTINUE after checking the signing settings') -cne 'CONTINUE') { throw 'Cancelled.' }
}
function Read-PrivatePassword([string]$Prompt) {
    $secure = Read-Host $Prompt -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secure.Dispose() }
}
function Set-ActionSecret([string]$Name,[string]$Value) {
    # Send the value through standard input (not a command-line argument,
    # temporary plaintext file, shell history, or console output).
    $si = New-Object System.Diagnostics.ProcessStartInfo
    $si.FileName = $ghPath
    $si.Arguments = "secret set $Name --app actions --repo $Repo"
    $si.UseShellExecute = $false
    $si.RedirectStandardInput = $true
    $proc = [Diagnostics.Process]::Start($si)
    try {
        $proc.StandardInput.Write($Value)
        $proc.StandardInput.Close()
        $proc.WaitForExit()
        if ($proc.ExitCode -ne 0) { throw "GitHub could not store $Name. Keep the original key; rerun with -RepairSecrets." }
    } finally { $proc.Dispose() }
}
$newKey = -not (Test-Path -LiteralPath $Keystore)
$password = Read-PrivatePassword 'Keystore password (at least 16 printable ASCII characters; store safely in your password manager)'
if ($password -cnotmatch '^[!-~]{16,}$') { throw 'Choose a password with at least 16 printable ASCII characters and no spaces.' }
$certPath = Join-Path ([IO.Path]::GetTempPath()) ('beatblobs-cert-' + [guid]::NewGuid().ToString() + '.der')
try {
    if ($newKey) {
        $confirmation = Read-PrivatePassword 'Repeat password'
        if ($password -cne $confirmation) { throw 'Passwords do not match.' }
        $confirmation = $null
    }
    $env:BB_SIGNING_SETUP_PASSWORD = $password
    if ($newKey) {
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $Keystore) | Out-Null
        & $keytoolPath -genkeypair -alias beatblobs -keyalg RSA -keysize 3072 -validity 12000 -storetype PKCS12 -keystore $Keystore -dname 'CN=Beat Blobs' -storepass:env BB_SIGNING_SETUP_PASSWORD -keypass:env BB_SIGNING_SETUP_PASSWORD
        if ($LASTEXITCODE -ne 0) { throw 'Key generation failed.' }
    } else {
        Write-Host 'Reusing the existing keystore. No new key is created.'
    }
    & $keytoolPath -exportcert -alias beatblobs -storetype PKCS12 -keystore $Keystore -storepass:env BB_SIGNING_SETUP_PASSWORD -file $certPath
    if ($LASTEXITCODE -ne 0) { throw 'Cannot read the beatblobs certificate. Check the original file and password.' }
    $fingerprint = (Get-FileHash -LiteralPath $certPath -Algorithm SHA256).Hash.ToLowerInvariant()
    $base64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($Keystore))
    Write-Host "Certificate SHA-256 (public): $fingerprint"
    Write-Host "Private keystore location: $Keystore"
    Write-Warning 'Make an encrypted backup of this file and keep its password separately. Losing the key prevents future app updates.'
    if ($Manual) {
        Write-Host "In GitHub, create the Actions secrets BB_KEYSTORE_BASE64, BB_SIGNING_PASSWORD and BB_SIGNING_CERT_SHA256."
        Write-Host 'The script can copy the encoded key once without printing it.'
        if ((Read-Host 'Type COPY to copy the encoded key to your clipboard') -ceq 'COPY') {
            Set-Clipboard -Value $base64
            Read-Host 'Paste into the BB_KEYSTORE_BASE64 secret, save it, then press Enter here' | Out-Null
            Set-Clipboard -Value ' '
        } else { throw 'No secrets were uploaded. Your local keystore has been kept.' }
        Write-Host 'Set BB_SIGNING_PASSWORD to your keystore password and BB_SIGNING_CERT_SHA256 to the public fingerprint shown above.'
        Write-Host 'If your OS keeps clipboard history, clear it as well.'
    } else {
        if ((Read-Host "Upload these three encrypted Actions secrets to $Repo ? Type UPLOAD") -cne 'UPLOAD') { throw 'Cancelled. Your local keystore has been kept.' }
        Set-ActionSecret 'BB_KEYSTORE_BASE64' $base64
        Set-ActionSecret 'BB_SIGNING_PASSWORD' $password
        Set-ActionSecret 'BB_SIGNING_CERT_SHA256' $fingerprint
        Write-Host 'Signing secrets configured. Run Build Android APK on the default branch in GitHub Actions.'
    }
} finally {
    Remove-Item Env:BB_SIGNING_SETUP_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $certPath -Force -ErrorAction SilentlyContinue
    $password = $null; $confirmation = $null; $base64 = $null
}

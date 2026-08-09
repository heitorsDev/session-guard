# session-guard — installer shim (Windows / PowerShell).
#
# Thin wrapper around bin/install.js. No npm registry publish, no npx —
# the curl-pipe path downloads the repo itself into a temp dir, runs the
# installer once (which copies what it needs into
# %USERPROFILE%\.claude\session-guard\), then discards the temp dir.
#
# One-line install:
#   irm https://raw.githubusercontent.com/heitorsDev/session-guard/main/install.ps1 | iex
#
# Local clone:
#   pwsh install.ps1 [--uninstall]

[CmdletBinding()]
param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$Args
)

$ErrorActionPreference = "Stop"
$Repo = "heitorsDev/session-guard"

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  Write-Error "session-guard: Node.js (>=18) required. Install: https://nodejs.org"
  exit 1
}

$nodeMajor = [int](& node -p "process.versions.node.split('.')[0]")
if ($nodeMajor -lt 18) {
  Write-Error "session-guard: Node $nodeMajor too old. Need Node >=18."
  exit 1
}

# Local-clone path: run the installer directly, no network fetch.
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$local = Join-Path $here "bin/install.js"
if (Test-Path $local) {
  & node $local @Args
  exit $LASTEXITCODE
}

# Curl-pipe path: download the repo into a temp dir ourselves, run the
# installer, then clean up.
$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ([System.Guid]::NewGuid())
New-Item -ItemType Directory -Path $tmp | Out-Null
try {
  $zip = Join-Path $tmp "repo.zip"
  Invoke-WebRequest -Uri "https://github.com/$Repo/archive/refs/heads/main.zip" -OutFile $zip
  Expand-Archive -Path $zip -DestinationPath $tmp
  $src = Get-ChildItem -Path $tmp -Directory | Select-Object -First 1
  & node (Join-Path $src.FullName "bin/install.js") @Args
  exit $LASTEXITCODE
}
finally {
  Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}

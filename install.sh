#!/usr/bin/env bash
# session-guard — installer shim.
#
# Thin wrapper around bin/install.js. No npm registry publish, no npx —
# the curl-pipe path fetches the repo itself into a temp dir, runs the
# installer once (which copies what it needs into ~/.claude/session-guard/),
# then discards the temp dir.
#
# One-line install:
#   curl -fsSL https://raw.githubusercontent.com/heitorsDev/session-guard/main/install.sh | bash
#
# Local clone:
#   bash install.sh [--uninstall]

set -euo pipefail

REPO="heitorsDev/session-guard"

if ! command -v node >/dev/null 2>&1; then
  echo "session-guard: Node.js (>=18) required. Install: https://nodejs.org" >&2
  exit 1
fi

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "session-guard: Node $NODE_MAJOR too old. Need Node >=18." >&2
  exit 1
fi

# Local-clone path: run the installer directly, no network fetch.
here="$(cd "$(dirname "${BASH_SOURCE[0]:-}")" 2>/dev/null && pwd)" || here=""
if [ -n "$here" ] && [ -f "$here/bin/install.js" ]; then
  exec node "$here/bin/install.js" "$@"
fi

# Curl-pipe path: fetch the repo into a temp dir ourselves, run the
# installer, then clean up — the installer copies its own persistent
# runtime files into ~/.claude/session-guard/, so this temp dir is only
# ever a staging area.
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

curl -fsSL "https://github.com/$REPO/archive/refs/heads/main.tar.gz" | tar -xz -C "$tmp"
src="$(find "$tmp" -mindepth 1 -maxdepth 1 -type d)"

node "$src/bin/install.js" "$@"

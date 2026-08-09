# 0004 — Stack, dual distribution, global install scope

## Status

Accepted

## Context

The user's original ask was explicit: an install experience "like `caveman`"
— installable on any machine, not just through the Claude Code plugin
marketplace. `~/.claude/plugins/marketplaces/caveman/` was read in this
session as the concrete reference: `.claude-plugin/plugin.json` +
`marketplace.json` for the plugin path, `bin/install.js` +
`bin/lib/settings.js` for the standalone path, Node.js with zero runtime
dependencies throughout.

**Amendment**: the first pass of this ADR specified the standalone path as
`npm`/`npx` (`npx <package>`, requiring an npm registry publish). On review,
re-reading `caveman`'s actual `install.sh`/`install.ps1` showed they are thin
shell/PowerShell shims — Node-version-checking, then either running a local
`bin/install.js` (inside a clone) or, on the curl-pipe path, delegating to
`npx -y "github:<owner>/<repo>"`. That still round-trips through `npx` and
implicitly through npm's tooling. This project drops that dependency
entirely: the curl-pipe path fetches the repo directly (tarball via `curl`,
or `git clone --depth 1`) into a temp directory and execs `node
bin/install.js` from there — no npm registry publish, no `npx`, ever.

Other installed Claude Code plugins were checked for stack convention:
`expo` also uses Node (`.cjs` hook scripts); `superpowers` uses a bash
dispatcher. There's no Claude Code–enforced standard (a hook is just
`type: "command"`, any executable qualifies) — Node was chosen to match
`caveman` and because it has built-in `fetch`/`https` and JSON handling,
which is exactly what the embedded usage-fetch (see
[0003](./0003-anthropic-usage-fetch-embedded-read-only.md)) needs with zero
added dependencies.

Install scope (global vs. per-repo `.claude/settings.json`) followed
directly from [0001](./0001-metric-is-plan-usage-not-context-window.md): the
metric is account-wide, so scoping the install to one repo would mean
reinstalling per-project for no reason tied to the data itself.

`caveman`'s own installer was also the source for a load-bearing convention:
`settings.json`'s `hooks.*` entries are arrays (safe to append to without
touching anyone else's hooks), but `statusLine` is a singleton field — and
`caveman`'s installer resolves a conflict there by detect-and-skip, not by
wrapping/chaining another command. That convention became moot for this
project once [0001](./0001-metric-is-plan-usage-not-context-window.md) ruled
`statusLine` out entirely as a data source, but it's recorded here because it
was the reason `statusLine`-as-bridge was explored and then abandoned.

## Decision

- **Stack**: Node.js, pure stdlib, no build step.
- **Distribution**: both a Claude Code plugin
  (`.claude-plugin/plugin.json` + `marketplace.json`) and a standalone
  curl-pipe installer (root `install.sh` + `install.ps1`), mirroring
  `caveman`'s dual path — **without** the npm/npx leg.
  - One-line install: `curl -fsSL
    https://raw.githubusercontent.com/heitorsDev/session-guard/main/install.sh
    | bash` (`irm .../install.ps1 | iex` on Windows).
  - Both scripts are thin shims: check for Node ≥18, then either run a local
    `bin/install.js` directly (when executed inside a clone) or, on the
    curl-pipe path, fetch the repo into a temp directory themselves — `curl`
    + `tar` (or `git clone --depth 1`) on `install.sh`, `Invoke-WebRequest` +
    `Expand-Archive` on `install.ps1` — then exec `node bin/install.js` from
    that temp directory. No npm registry package, no `npx`, at any point.
  - `package.json` carries no `bin` field; it exists only for `engines` and
    project metadata, same as today.
- **Install scope**: global (`~/.claude/settings.json`, or plugin-level hooks
  which apply globally once the plugin is enabled) — not per-repo.
- Hook installation follows `caveman`'s idempotent-append pattern for
  `hooks.*` (JSONC-tolerant read, marker-substring idempotency check, atomic
  write) — no need for the statusLine-conflict handling `caveman` has, since
  this project never touches `statusLine`.

## Consequences

- One installer codebase (`bin/install.js`), two entry points (plugin
  marketplace, curl-pipe shim) — matches an already-familiar install
  experience for this user, with one less moving part than `caveman`'s own
  installer (no npm registry publish step ever needed, not even as a
  fallback).
- The curl-pipe shim owns its own repo-fetch logic (tarball/clone into a
  temp dir) instead of delegating that to `npx`/npm's package resolution —
  slightly more code in `install.sh`/`install.ps1`, but zero dependency on
  the npm registry or a `npx`-capable environment.
- No per-project reinstall step; the plugin "just works" in every repo once
  installed once, consistent with the account-wide nature of the metric.

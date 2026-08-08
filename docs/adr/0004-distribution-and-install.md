# 0004 — Stack, dual distribution, global install scope

## Status

Accepted

## Context

The user's original ask was explicit: an install experience "like `caveman`"
— installable via `npx` on any machine, not just through the Claude Code
plugin marketplace. `~/.claude/plugins/marketplaces/caveman/` was read in
this session as the concrete reference: `.claude-plugin/plugin.json` +
`marketplace.json` for the plugin path, `bin/install.js` +
`bin/lib/settings.js` for the standalone npx path, Node.js with zero runtime
dependencies throughout.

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
  npm/npx installer (`bin/install.js`), mirroring `caveman`'s dual path.
- **Install scope**: global (`~/.claude/settings.json`, or plugin-level hooks
  which apply globally once the plugin is enabled) — not per-repo.
- Hook installation follows `caveman`'s idempotent-append pattern for
  `hooks.*` (JSONC-tolerant read, marker-substring idempotency check, atomic
  write) — no need for the statusLine-conflict handling `caveman` has, since
  this project never touches `statusLine`.

## Consequences

- One installer codebase, two entry points (plugin marketplace, npx) —
  matches an already-familiar install experience for this user.
- No per-project reinstall step; the plugin "just works" in every repo once
  installed once, consistent with the account-wide nature of the metric.

# 0007 — Feature module layout: `vendors/` + per-feature `controller.js`/`service.js`

## Status

Accepted

## Context

Issue #2's implementation (`src/usage/`) started as one file and was split,
iteratively, in review:

1. Raw inline strings (endpoint URL, headers, credential-file path parts)
   were pulled into a `constants.js` sitting next to the feature code.
2. The feature file itself was split into `controller.js` (the public seam —
   orchestration, control flow, early returns) and `service.js` (the
   low-level operations it orchestrates — file reads, the network call,
   response-shape parsing).
3. The constants were then moved out of the feature folder into a
   sibling top-level `src/vendors/anthropic.js` — because they weren't
   generic project constants, they were **Anthropic's** specific format
   (its endpoint, its header names/values, its credentials-file key, its
   response field names). A second pass over the code, done specifically
   to check whether anything else skipped this same standard, caught two
   more spots that still read Anthropic's raw shape inline
   (`.claudeAiOauth`, `body.five_hour`/`body.seven_day`) — both were pulled
   into the same vendor file.

This produced a repeatable shape, not a one-off for issue #2. Since this
project ships as a Claude Code plugin that other coding agents (not just
this session) will read, extend, and wire hooks against later, the shape is
worth recording now rather than re-deriving per feature.

## Decision

- **`src/vendors/<vendor>.js`** — one file per external vendor/provider.
  Holds every raw literal specific to that vendor's format: URLs, header
  names *and* values, on-disk file/credential keys, response/request field
  names. Nothing here is project-specific — if the vendor changed its API
  shape, only this file (and any inline literal that skipped it) would
  need to change.
- **`src/<feature>/service.js`** — the feature's low-level operations:
  side effects (file I/O, network calls) and pure parsing/decision
  functions, built out of the vendor file's constants. No orchestration —
  each exported function does one thing.
- **`src/<feature>/controller.js`** — the feature's public seam. Imports
  from its own `service.js` (and directly from a vendor file when a
  feature-level field mapping, like `USAGE_FIELD_SESSION`/`WEEKLY`, belongs
  at the orchestration level rather than inside a single service function).
  This is the function tests are written against (per the `tdd` skill's
  seam rule) and the one other code imports.
- Constants never sit inline in `service.js`/`controller.js` bodies. A raw
  string belonging to a vendor's format is a "foul" against this standard
  wherever it appears, not just in the file it was first noticed in — the
  fix is always to add/reuse a named export in the vendor file.

## Consequences

- Adding a second vendor (a different usage-tracking API, a different
  coding-agent host) means a new `src/vendors/<name>.js`, not touching the
  existing one — vendor formats don't mix.
- `controller.js` stays small enough to read as the feature's spec; the
  TDD seam for a feature is always "the controller's exported function(s)",
  never `service.js` internals.
- This layout is now the expected shape for future features
  (hook wiring in #3/#4, the installer in #5) — a coding agent picking up
  any of those tickets should follow it rather than re-deciding structure
  per ticket.
- No enforcement mechanism (lint rule, codemod) added yet — this ADR is the
  standard; catching drift from it is still a manual review step for now.

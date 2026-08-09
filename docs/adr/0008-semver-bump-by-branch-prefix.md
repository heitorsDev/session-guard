# 0008 — Semver bump derived from branch prefix + latest git tag

## Status

Accepted. **Amends [0006](./0006-branching-and-release-strategy.md)**: the
clause "version numbers are exactly the `release/x.y.z` branch names in
use" is superseded by this ADR. Everything else in 0006 (the `feat/*` →
`release/*` → `main` branching shape, CI-as-gate) is unaffected.

## Context

0006/issue #7 shipped a release-automation workflow that read the target
version literally out of the `release/x.y.z` branch's own name. That
worked for the very first release (`release/0.0.0` → `main` created
`v0.0.0`), but it means whoever names the next `release/*` branch has to
manually decide and spell out the next version number by hand every time,
and get it right relative to whatever's already tagged.

The user wanted this replaced with automatic bumping: merging a `fix/*`
branch should bump the patch segment, `feat/*` the minor segment, and
`release/*` the major segment — each relative to the latest existing git
tag, not to anything encoded in a branch name.

A design conversation (via `AskUserQuestion`) settled two things that
weren't obvious from the one-line ask:

1. **Bump signal**: branch-name prefix, not conventional-commit messages —
   this repo already names branches `feat/*`/`fix/*` by convention, and
   adding commit-message discipline on top would be new process for no
   extra benefit at this scale.
2. **When the bump fires**: only at the point something merges into
   `main`. A `fix/*` or `feat/*` PR merging into an intermediate
   `release/*` integration branch (the ADR 0006 staging step) does *not*
   bump anything by itself — only the eventual `release/* → main` merge
   does, and that always counts as a major bump. `feat/*` and `fix/*` are
   also now allowed to merge directly into `main` (skipping the `release/*`
   staging step entirely) for smaller independent changes, each bumping
   their own segment immediately.

## Decision

- **Trigger**: unchanged from 0006/#7 — `pull_request: closed`, guarded by
  `merged == true` and base branch `main`.
- **Bump size**, derived from the merging PR's head branch prefix:
  - `fix/*` → patch (`z += 1`)
  - `feat/*` → minor (`y += 1`, `z` resets to `0`)
  - `release/*` → major (`x += 1`, `y` and `z` reset to `0`)
  - any other prefix → no-op, no tag or release created
- **Base version**: the latest existing `vX.Y.Z` git tag, selected by
  semver sort (`git tag --list 'v*' --sort=-v:refname`), not by tag
  creation date — never read from any branch name.
- `release/*` branches keep their role as an optional integration branch
  for staging multiple `feat/*`/`fix/*` PRs before they reach `main`
  (ADR 0006, unchanged) — but no longer need a real target version baked
  into their name, since the number is now computed at merge-to-main time.
  A label like `release/next` is just as valid as `release/0.1.0`.
- `src/release/parse-version.js` (branch-name → literal version string) is
  removed; replaced by `src/release/next-version.js`:
  `bumpTypeFromBranch(branchName)` (branch prefix → `"major"`/`"minor"`/
  `"patch"`/`null`) and `bumpVersion(currentVersion, bumpType)` (latest tag
  + bump type → next version string).
- `package.json`'s `version` field is still not kept in sync — git tags
  remain the sole source of truth, same posture as 0006/#7.

## Consequences

- No more manually deciding and typing the next version number anywhere —
  the workflow computes it from history + what kind of branch just merged.
- `feat/*`/`fix/*` branches merging straight to `main` (not staged through
  a `release/*` branch first) is now a fully supported, bump-triggering
  path — the `release/*` staging step is optional, not mandatory.
- A `release/*` branch merge is always a major bump, regardless of what it
  contains — if a `release/*` integration branch only accumulated `fix/*`
  work, merging it to `main` still bumps major. This is an intentional
  simplification (the alternative — computing the bump as the max severity
  of everything staged inside the release branch — was considered and
  explicitly rejected in favor of this simpler, branch-prefix-only rule).
- Any branch prefix outside `fix/*`/`feat/*`/`release/*` merging to `main`
  (e.g. a direct `docs/*` push-then-PR) creates no tag/release at all —
  matches this project's existing pattern of docs-only changes landing on
  `main` outside the versioned-release flow.

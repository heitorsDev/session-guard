# 0006 — Branching model and automated version creation on merge to main

## Status

Accepted. Amends [0005](./0005-os-scope-ci-and-publishing-posture.md)'s
"no release automation for v1" clause — everything else in 0005 (OS scope,
CI test content) is unaffected. **Amended by
[0008](./0008-semver-bump-by-branch-prefix.md)**: the version is no longer
read from the `release/x.y.z` branch name — it's computed from the latest
git tag + the merging branch's prefix. The branching shape and CI-as-gate
description below are otherwise unaffected.

## Context

The five implementation tickets from the spec (issues #2–#6) ship
independently rather than as one big change. The user specified the exact
shape of that flow:

- Each ticket gets its own `feat/*` branch, with granular commits (one small
  change per commit, not a single squashed blob per ticket).
- `feat/*` branches merge (via PR) into a per-release integration branch,
  `release/x.y.z` (starting with `release/0.0.0`).
- `release/x.y.z` is where the test/lint CI from
  [0005](./0005-os-scope-ci-and-publishing-posture.md) actually gates
  changes — every `feat/*` → `release/x.y.z` PR runs it, same as any PR.
- Once `release/x.y.z` is ready, it merges (via PR) into `main`.
- **That merge is the trigger**: closing (merging) a PR from a
  `release/x.y.z` branch into `main` should automatically create the
  corresponding version — a git tag and GitHub Release named `x.y.z`.

This is release automation, which 0005 explicitly ruled out for v1. It's
narrowly scoped, though: one workflow, triggered on one specific event
(`pull_request` `closed` + `merged == true` + base `main` + head matching
`release/*`), that parses the version straight from the branch name and
creates a tag/release. No changelog generation, no npm publish step, no
marketplace submission — those remain out of scope.

## Decision

- **Branching model**: `feat/*` (one per ticket, granular commits) →
  `release/x.y.z` (integration branch, gated by the existing test/lint CI)
  → `main`.
- **Release trigger**: a GitHub Actions workflow on
  `pull_request: closed`, guarded by `github.event.pull_request.merged ==
  true`, the PR's base branch being `main`, and the head branch matching
  `release/*`. On match, it parses the version from the branch name
  (`release/0.0.0` → `0.0.0`) and creates a git tag (`v0.0.0`) and a GitHub
  Release.
- **Existing test/lint CI** ([0005](./0005-os-scope-ci-and-publishing-posture.md),
  tracked in issue #6) triggers on `pull_request` generally (covers both
  `feat/*` → `release/*` and `release/*` → `main`) and on `push` to
  `release/**` — it is the gate; the release-creation workflow is not.
- Tracked as its own ticket (issue #7), blocked by #6 — the test gate should
  exist before a workflow automates what happens after a merge it's
  supposed to guard.

## Consequences

- `main` only ever receives fully-tested, integrated changes — it's never a
  target for a raw `feat/*` branch.
- Version numbers are exactly the `release/x.y.z` branch names in use — no
  separate version-bump commit or config file to keep in sync.
- The two workflows have non-overlapping triggers (`pull_request` open/push
  vs. `pull_request` closed-and-merged-to-main) — no risk of the release
  workflow firing on an ordinary test run, or vice versa.
- Still no changelog generation, no publish step (npm/marketplace) — those
  remain explicitly out of scope, consistent with 0005's personal-first
  posture on everything *except* the version-creation trigger itself.

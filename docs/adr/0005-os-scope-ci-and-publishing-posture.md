# 0005 — Linux + Windows only for v1, mocked-only CI, personal-first posture

## Status

Accepted. **Amended by [0006](./0006-branching-and-release-strategy.md)**: the
"no release automation" clause below is superseded — version creation on
merge to `main` is now in scope. OS scope and CI-content decisions in this
ADR are unaffected and still stand.

## Context

Three scope questions came up together: which OSes v1 supports, what CI
actually validates, and how much "product" polish (release automation,
changelog, contribution templates) the project needs at this stage.

macOS specifically was walked back after Windows+macOS+Linux was initially
accepted: writing out the usage-fetch mechanism explicitly (see
[0003](./0003-anthropic-usage-fetch-embedded-read-only.md)) surfaced that
recent Claude Code builds on macOS often store OAuth state in the login
Keychain instead of `~/.claude/.credentials.json`, and a file-only reader
would find nothing there in that case. Rather than add a `security`-CLI
Keychain-read code path to compensate, macOS was dropped from v1 outright.

CI scope followed the project's already-decided read-only, no-refresh
posture ([0003](./0003-anthropic-usage-fetch-embedded-read-only.md)): tests
should validate the fetch's parsing and credential-path logic with fixtures/
mocks, not hit Anthropic's real endpoint from CI (no credential secret in CI,
no flakiness from a live undocumented endpoint, no rate-limit risk).

Publishing posture was scoped down explicitly: this is a personal tool first,
public repo but not yet a "product" — matching the minimum-viable
instruction that shaped every other decision in this session.

## Decision

- **OS support (v1)**: Linux and Windows only. macOS is deferred, not
  half-supported.
- **CI**: GitHub Actions, matrix `ubuntu` + `windows`. Lint + unit tests only,
  fixture/mock-based (credential-file parsing, response-shape parsing,
  settings-merge idempotency). No live calls to Anthropic's endpoint from CI.
- **Publishing posture**: personal-first, minimum viable. No release
  automation, no CHANGELOG, no CONTRIBUTING.md, no issue templates for v1.

## Consequences

- Smaller CI matrix and no macOS-specific code path to write or test in v1.
- Tests can't catch drift in Anthropic's actual undocumented endpoint shape
  (accepted trade-off, consistent with `ai-usagebar`'s own separate
  live-smoke-test approach being explicitly not adopted here).
- Revisit macOS support if/when Keychain-reading is worth the added
  `security`-CLI code path — no work has been done toward it, this is a
  clean deferral, not a partial implementation.

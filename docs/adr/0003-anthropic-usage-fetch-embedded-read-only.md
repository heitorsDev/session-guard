# 0003 — Embedded, read-only fetch of Anthropic's usage endpoint

## Status

Accepted

## Context

The user already retrieves 5h/weekly usage % with a separate tool
(`ai-usagebar`, a Rust/Waybar utility). Its source was read in this session
(`src/anthropic/{fetch,creds,types}.rs`) to establish the exact mechanism:
reads `~/.claude/.credentials.json`
(`%USERPROFILE%\.claude\.credentials.json` on Windows), refreshes an expired
OAuth token via Anthropic's token endpoint under a flock (to avoid racing the
`claude` CLI, which owns the same file), then calls
`GET https://api.anthropic.com/api/oauth/usage` with
`Authorization: Bearer <accessToken>`, `anthropic-beta: oauth-2025-04-20`,
and a `claude-code/<version>`-shaped `User-Agent` (load-bearing — the
endpoint hard-429s without it). The response carries `five_hour.utilization`
and `seven_day.utilization` (each `0..=100`, plus an RFC 3339 `resets_at`),
among other fields (`seven_day_sonnet`, `extra_usage`, `limits[]`) not needed
here.

Three options were weighed for how session-guard obtains this number:
shell out to the `ai-usagebar` binary at runtime, embed a minimal
reimplementation, or a hybrid (use it if present, embedded fallback
otherwise). Shelling out would mean every session-guard user needs a second
tool installed — in tension with the one-command-install goal (see
[0004](./0004-distribution-and-install.md)). A hybrid doubles the code paths
to test for marginal benefit at this scope.

Token refresh specifically was its own fork: replicate `ai-usagebar`'s
refresh+flock logic (fresher data, but writes to a file the `claude` CLI
itself owns and refreshes — real risk of a race or corruption if the lock
isn't implemented correctly), or stay strictly read-only (simpler, safer,
costs some staleness after long idle periods).

## Decision

- session-guard embeds its own minimal, Anthropic-only version of this fetch
  — no runtime dependency on `ai-usagebar` or any other external binary.
- **Read-only.** If `expiresAt` has already passed, session-guard skips the
  live fetch for that tick and injects nothing — it never POSTs to the token
  endpoint, never writes to the credentials file. The `claude` CLI's own next
  real request refreshes the token; session-guard's next tick picks up the
  refreshed value on its own.

## Consequences

- Zero external runtime dependency; matches the one-command-install goal.
- No flock/refresh state machine to build or get wrong — smaller surface,
  matches the project's "minimum viable" posture.
- Trade-off accepted: after a long idle period (expired token, no refresh
  attempted), the injected percentage may be briefly stale or absent until a
  real `claude` request refreshes the token elsewhere.
- Only `five_hour.utilization` / `seven_day.utilization` (+ `resets_at`) are
  parsed. `seven_day_sonnet`, per-model `limits[]`, and pay-as-you-go
  `extra_usage` are explicitly out of scope for v1.

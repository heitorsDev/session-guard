# 0001 — Track account plan-usage %, not per-chat context-window fill

## Status

Accepted

## Context

The project started from a framing of "the agent doesn't know when to stop a
long task" and was initially designed around Claude Code's per-chat
context-window fill (tokens used out of the model's context limit). That
design got fairly far — hooking `statusLine` (the only place Claude Code
exposes `context_window.used_percentage`), reimplementing token math, model
context-size tables — before the actual requirement was restated: the user
tracks account-level plan usage (the 5-hour rolling window and the 7-day/
weekly window) with a separate tool (`ai-usagebar`), and wants *that* number,
not context-window fill, visible to the agent.

Confirmed empirically in this session:
- `context_window.used_percentage` / `remaining_percentage` and
  `rate_limits.five_hour.used_percentage` / `seven_day.used_percentage` are
  both real, computed by Claude Code, but only ever handed to the
  `statusLine` command's stdin — never to `UserPromptSubmit`, `PreToolUse`,
  `SubagentStart`, `SubagentStop`, or `Stop` hook payloads (checked all of
  them live).
- The true context-window size varies per session/plan (observed 1,000,000
  tokens in this session, not the 200k commonly assumed) — a reimplemented
  token-math approach would need to track that correctly, which the
  account-usage approach avoids entirely by not touching token counts.

## Decision

session-guard tracks and injects **account plan-usage %** — the 5-hour and
7-day/weekly windows Anthropic tracks per account — not per-chat
context-window fill.

## Consequences

- `statusLine` is irrelevant to this project. No dependency on it, no
  conflict with other plugins that already occupy that config slot (e.g.
  `caveman`'s badge).
- No need to reimplement or track per-model context-window sizes.
- The metric is account-wide, not per-repo or per-chat-session — see
  [0004](./0004-distribution-and-install.md) for how that shapes install
  scope.

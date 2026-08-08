# 0002 — Injection via hooks, soft-only enforcement, no config

## Status

Accepted

## Context

Two separate questions came up: *how* does the percentage reach the model's
context, and *what* does the plugin do once a percentage is known. Both were
tempting to over-build — e.g. a `/budget set 80` command, multi-tier
thresholds, or a hard-block mechanism that denies tool calls past some
cutoff.

The user's actual request, restated mid-session: they want to state the rule
in their own prompt, in plain language ("don't go past 90% of the 5h
window"), and have the model apply it itself against a live number — not
configure a threshold the plugin enforces.

Subagent coverage needed a feasibility check before committing to it: does a
spawned subagent (plain `Agent`/Task-tool, or a `Workflow`-tool `agent()`
call) even get hooks fired for it? Verified empirically in this session with
two live probe workflows:
- `SubagentStart` fires for both plain Task subagents and Workflow-tool
  subagents (`agent_type: "workflow-subagent"` on the latter).
- `PreToolUse` fires *inside* a subagent's own tool calls too, tagged with
  that subagent's `agent_id` — for both subagent kinds.
- Neither hook payload carries the subagent's own transcript path directly;
  it only carries `agent_id`. On-disk transcript conventions differ between
  the two subagent kinds (`subagents/agent-<id>.jsonl` vs.
  `subagents/workflows/wf_<run>/agent-<id>.jsonl`) — noted for whichever
  future code needs to correlate by transcript rather than by the fetched %
  alone.

## Decision

- **Injection points**: `UserPromptSubmit` (main session, every turn),
  `SubagentStart` (every subagent, once at spawn), and `PreToolUse`
  (throttled — every N tool calls, default ~5) inside a subagent's own
  execution, to keep the number reasonably fresh in long-running subagents
  without paying fetch cost on every tool call.
- **Enforcement is soft-only.** The plugin injects the percentage as
  `additionalContext` and does nothing else — no blocking, no denying tool
  calls, no auto-stop. It never parses or interprets the user's stated rule.
- **No threshold configuration of any kind.** No slash command, no config
  file value, no plugin-side default threshold. The rule lives entirely in
  whatever the user writes in their own prompt that turn.

## Consequences

- The plugin's surface area is small: fetch a number, inject it as text, at
  three hook points. No enforcement logic to get wrong, no config schema to
  maintain or migrate.
- Behavior is opt-in per prompt: if a user prompt says nothing about a
  budget, the percentage sits in context inert and changes nothing.
- Subagent coverage (including Workflow-tool orchestration) is in scope for
  v1, not deferred, since both hook types were confirmed to fire for both
  subagent kinds.

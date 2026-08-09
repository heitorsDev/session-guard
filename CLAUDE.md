## Agent skills

### Issue tracker

GitHub Issues (`gh` CLI), repo `heitorsDev/session-guard`. See `docs/agents/issue-tracker.md`.

### Triage labels

Standard 5 labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context — `CONTEXT.md` + `docs/adr/` at repo root. See `docs/agents/domain.md`.

## Code quality

- Never duplicate code. If the same logic (or near-identical logic) is
  needed in two places, extract it into a shared module and have both
  call sites use it — don't copy/adapt it a second time.

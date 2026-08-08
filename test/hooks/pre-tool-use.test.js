import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { handlePreToolUse } from "../../src/hooks/pre-tool-use/service.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const validCredentialsPath = join(__dirname, "..", "fixtures", "credentials-valid.json");

function freshStatePath() {
  const dir = fs.mkdtempSync(join(tmpdir(), "sg-throttle-"));
  return join(dir, "state.json");
}

function mockGoodUsageResponse(t) {
  const fetchMock = t.mock.fn(async () => ({
    ok: true,
    json: async () => ({
      five_hour: { utilization: 43, resets_at: "2026-05-23T17:30:00Z" },
      seven_day: { utilization: 27, resets_at: "2026-05-30T12:00:00Z" },
    }),
  }));
  t.mock.method(globalThis, "fetch", fetchMock);
  return fetchMock;
}

test("4 calls (N-1) for the same agent_id -> zero fetch calls, no additionalContext", async (t) => {
  const fetchMock = mockGoodUsageResponse(t);
  const statePath = freshStatePath();
  const stdin = { hook_event_name: "PreToolUse", agent_id: "agent-1" };

  for (let i = 0; i < 4; i++) {
    const result = await handlePreToolUse(stdin, { credentialsPath: validCredentialsPath, statePath });
    assert.deepEqual(result, {});
  }

  assert.equal(fetchMock.mock.callCount(), 0);
});

test("5th call for the same agent_id crosses the threshold -> exactly one fetch call, fresh additionalContext", async (t) => {
  const fetchMock = mockGoodUsageResponse(t);
  const statePath = freshStatePath();
  fs.writeFileSync(statePath, JSON.stringify({ "agent-1": 4 }));
  const stdin = { hook_event_name: "PreToolUse", agent_id: "agent-1" };

  const result = await handlePreToolUse(stdin, { credentialsPath: validCredentialsPath, statePath });

  assert.equal(fetchMock.mock.callCount(), 1);
  assert.deepEqual(result, {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      additionalContext:
        "Session usage: 43% (5h window, resets 2026-05-23T17:30:00Z). Weekly usage: 27% (resets 2026-05-30T12:00:00Z).",
    },
  });

  const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
  assert.equal(state["agent-1"], 0);
});

test("5th call with an expired token -> threshold still crossed, but no additionalContext and no error", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error("must not be called");
  });
  const statePath = freshStatePath();
  fs.writeFileSync(statePath, JSON.stringify({ "agent-1": 4 }));
  const expiredCredentialsPath = join(__dirname, "..", "fixtures", "credentials-expired.json");
  const stdin = { hook_event_name: "PreToolUse", agent_id: "agent-1" };

  const result = await handlePreToolUse(stdin, { credentialsPath: expiredCredentialsPath, statePath });

  assert.deepEqual(result, {});
  const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
  assert.equal(state["agent-1"], 0);
});

test("two interleaved agent_ids, each under threshold, combined crossing N -> neither refreshes", async (t) => {
  const fetchMock = mockGoodUsageResponse(t);
  const statePath = freshStatePath();

  for (let i = 0; i < 3; i++) {
    const resultA = await handlePreToolUse(
      { hook_event_name: "PreToolUse", agent_id: "agent-A" },
      { credentialsPath: validCredentialsPath, statePath },
    );
    const resultB = await handlePreToolUse(
      { hook_event_name: "PreToolUse", agent_id: "agent-B" },
      { credentialsPath: validCredentialsPath, statePath },
    );
    assert.deepEqual(resultA, {});
    assert.deepEqual(resultB, {});
  }

  assert.equal(fetchMock.mock.callCount(), 0);
});

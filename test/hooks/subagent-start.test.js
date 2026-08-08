import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { handleSubagentStart } from "../../src/hooks/subagent-start/service.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const validCredentialsPath = join(__dirname, "..", "fixtures", "credentials-valid.json");
const expiredCredentialsPath = join(__dirname, "..", "fixtures", "credentials-expired.json");

const EXPECTED_OUTPUT = {
  hookSpecificOutput: {
    hookEventName: "SubagentStart",
    additionalContext:
      "Session usage: 43% (5h window, resets 2026-05-23T17:30:00Z). Weekly usage: 27% (resets 2026-05-30T12:00:00Z).",
  },
};

function mockGoodUsageResponse(t) {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({
      five_hour: { utilization: 43, resets_at: "2026-05-23T17:30:00Z" },
      seven_day: { utilization: 27, resets_at: "2026-05-30T12:00:00Z" },
    }),
  }));
}

test("plain-subagent SubagentStart stdin -> additionalContext with both percentages", async (t) => {
  mockGoodUsageResponse(t);

  const result = await handleSubagentStart(
    { hook_event_name: "SubagentStart", agent_id: "agent-1" },
    validCredentialsPath,
  );

  assert.deepEqual(result, EXPECTED_OUTPUT);
});

test("expired token -> no additionalContext, no error", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error("must not be called");
  });

  const result = await handleSubagentStart(
    { hook_event_name: "SubagentStart", agent_id: "agent-1" },
    expiredCredentialsPath,
  );

  assert.deepEqual(result, {});
});

test("workflow-subagent SubagentStart stdin -> additionalContext with both percentages", async (t) => {
  mockGoodUsageResponse(t);

  const result = await handleSubagentStart(
    { hook_event_name: "SubagentStart", agent_id: "wf-agent-1", agent_type: "workflow-subagent" },
    validCredentialsPath,
  );

  assert.deepEqual(result, EXPECTED_OUTPUT);
});

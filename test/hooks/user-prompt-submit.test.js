import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { handleUserPromptSubmit } from "../../src/hooks/user-prompt-submit/service.js";
import { resolveCredentialsPath } from "../../src/usage/service.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const validCredentialsPath = join(__dirname, "..", "fixtures", "credentials-valid.json");
const expiredCredentialsPath = join(__dirname, "..", "fixtures", "credentials-expired.json");

const STDIN_FIXTURE = {
  hook_event_name: "UserPromptSubmit",
  session_id: "fixture-session",
  prompt: "hello",
};

test("known-good usage response -> stdout carries both percentages in additionalContext", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({
      five_hour: { utilization: 43, resets_at: "2026-05-23T17:30:00Z" },
      seven_day: { utilization: 27, resets_at: "2026-05-30T12:00:00Z" },
    }),
  }));

  const result = await handleUserPromptSubmit(STDIN_FIXTURE, validCredentialsPath);

  assert.deepEqual(result, {
    hookSpecificOutput: {
      hookEventName: "UserPromptSubmit",
      additionalContext:
        "Session usage: 43% (5h window, resets 2026-05-23T17:30:00Z). Weekly usage: 27% (resets 2026-05-30T12:00:00Z).",
    },
  });
});

test("expired token -> stdout carries no additionalContext, no error", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error("must not be called");
  });

  const result = await handleUserPromptSubmit(STDIN_FIXTURE, expiredCredentialsPath);

  assert.deepEqual(result, {});
});

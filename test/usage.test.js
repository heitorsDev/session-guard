import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { getUsage } from "../src/usage.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const validCredentialsPath = join(__dirname, "fixtures", "credentials-valid.json");

test("valid unexpired credentials + 200 response -> exact expected {session, weekly}", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      five_hour: { utilization: 42.7, resets_at: "2026-05-23T17:30:00Z" },
      seven_day: { utilization: 27.0, resets_at: "2026-05-30T12:00:00Z" },
    }),
  }));

  const result = await getUsage(validCredentialsPath);

  assert.deepEqual(result, {
    session: { pct: 43, resetsAt: "2026-05-23T17:30:00Z" },
    weekly: { pct: 27, resetsAt: "2026-05-30T12:00:00Z" },
  });
});

test("missing credentials file -> null", async () => {
  const result = await getUsage(join(__dirname, "fixtures", "credentials-does-not-exist.json"));
  assert.equal(result, null);
});

test("malformed credentials JSON -> null", async () => {
  const result = await getUsage(join(__dirname, "fixtures", "credentials-malformed.json"));
  assert.equal(result, null);
});

test("expired token -> null, and no network call is made", async (t) => {
  const fetchMock = t.mock.fn(async () => {
    throw new Error("must not be called");
  });
  t.mock.method(globalThis, "fetch", fetchMock);

  const expiredCredentialsPath = join(__dirname, "fixtures", "credentials-expired.json");
  const result = await getUsage(expiredCredentialsPath);

  assert.equal(result, null);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("non-2xx response from usage endpoint -> null", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: false,
    status: 429,
    json: async () => ({}),
  }));

  const result = await getUsage(validCredentialsPath);
  assert.equal(result, null);
});

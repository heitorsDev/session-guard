import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import fs from "node:fs";
import { getUsage } from "../src/usage/controller.js";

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

test("Windows credentials path (%USERPROFILE%) resolves and reads correctly", async (t) => {
  const originalPlatform = process.platform;
  const originalUserProfile = process.env.USERPROFILE;
  Object.defineProperty(process, "platform", { value: "win32" });
  process.env.USERPROFILE = "C:\\Users\\fixture";
  t.after(() => {
    Object.defineProperty(process, "platform", { value: originalPlatform });
    process.env.USERPROFILE = originalUserProfile;
  });

  t.mock.method(fs, "readFileSync", (path) => {
    assert.equal(path, "C:\\Users\\fixture\\.claude\\.credentials.json");
    return JSON.stringify({
      claudeAiOauth: { accessToken: "tok", expiresAt: Date.now() + 100000 },
    });
  });
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({
      five_hour: { utilization: 10, resets_at: "r1" },
      seven_day: { utilization: 20, resets_at: "r2" },
    }),
  }));

  const result = await getUsage();

  assert.deepEqual(result, {
    session: { pct: 10, resetsAt: "r1" },
    weekly: { pct: 20, resetsAt: "r2" },
  });
});

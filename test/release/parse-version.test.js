import test from "node:test";
import assert from "node:assert/strict";
import { parseVersion } from "../../src/release/parse-version.js";

test("parseVersion(\"release/0.0.0\") -> \"0.0.0\"", () => {
  assert.equal(parseVersion("release/0.0.0"), "0.0.0");
});

test("parseVersion(\"release/1.2.3-beta.1\") -> \"1.2.3-beta.1\" (pre-release suffix passes through)", () => {
  assert.equal(parseVersion("release/1.2.3-beta.1"), "1.2.3-beta.1");
});

test("parseVersion(\"feat/something\") -> null (not a release branch)", () => {
  assert.equal(parseVersion("feat/something"), null);
});

import test from "node:test";
import assert from "node:assert/strict";
import { bumpTypeFromBranch, bumpVersion } from "../../src/release/next-version.js";

test('bumpTypeFromBranch("fix/thing") -> "patch"', () => {
  assert.equal(bumpTypeFromBranch("fix/thing"), "patch");
});

test('bumpTypeFromBranch("feat/thing") -> "minor"', () => {
  assert.equal(bumpTypeFromBranch("feat/thing"), "minor");
});

test('bumpTypeFromBranch("release/thing") -> "major"', () => {
  assert.equal(bumpTypeFromBranch("release/thing"), "major");
});

test('bumpTypeFromBranch("docs/thing") -> null (unrecognized prefix)', () => {
  assert.equal(bumpTypeFromBranch("docs/thing"), null);
});

test('bumpVersion("0.0.0", "patch") -> "0.0.1"', () => {
  assert.equal(bumpVersion("0.0.0", "patch"), "0.0.1");
});

test('bumpVersion("0.0.1", "minor") -> "0.1.0" (patch resets to 0)', () => {
  assert.equal(bumpVersion("0.0.1", "minor"), "0.1.0");
});

test('bumpVersion("0.1.0", "major") -> "1.0.0" (minor+patch reset to 0)', () => {
  assert.equal(bumpVersion("0.1.0", "major"), "1.0.0");
});

test('bumpVersion("1.2.3", null) -> null (unrecognized bump type guards safely)', () => {
  assert.equal(bumpVersion("1.2.3", null), null);
});

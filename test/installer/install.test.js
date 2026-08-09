import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import assert from "node:assert/strict";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const installScript = path.join(repoRoot, "bin", "install.js");

function runInstaller(configDir, args = []) {
  execFileSync(process.execPath, [installScript, ...args], {
    env: { ...process.env, CLAUDE_CONFIG_DIR: configDir },
  });
}

function makeTempConfigDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "session-guard-installer-"));
}

test("installing into a directory with no settings.json creates one with session-guard's hooks", () => {
  const configDir = makeTempConfigDir();

  runInstaller(configDir);

  const settings = JSON.parse(fs.readFileSync(path.join(configDir, "settings.json"), "utf8"));
  assert.equal(settings.hooks.UserPromptSubmit.length, 1);
  assert.equal(settings.hooks.SubagentStart.length, 1);
  assert.equal(settings.hooks.PreToolUse.length, 1);
  assert.match(settings.hooks.UserPromptSubmit[0].hooks[0].command, /session-guard.*user-prompt-submit.*hook\.js/);
});

test("installing alongside an unrelated existing hook entry leaves it untouched", () => {
  const configDir = makeTempConfigDir();
  const existing = {
    hooks: {
      PreToolUse: [{ hooks: [{ type: "command", command: "node /opt/rtk/pretooluse.js" }] }],
    },
  };
  fs.writeFileSync(path.join(configDir, "settings.json"), JSON.stringify(existing, null, 2));

  runInstaller(configDir);

  const settings = JSON.parse(fs.readFileSync(path.join(configDir, "settings.json"), "utf8"));
  assert.equal(settings.hooks.PreToolUse.length, 2);
  assert.ok(settings.hooks.PreToolUse.some((entry) => entry.hooks[0].command === "node /opt/rtk/pretooluse.js"));
  assert.ok(settings.hooks.PreToolUse.some((entry) => entry.hooks[0].command.includes("session-guard")));
});

test("running the installer twice produces byte-for-byte the same settings.json", () => {
  const configDir = makeTempConfigDir();

  runInstaller(configDir);
  const first = fs.readFileSync(path.join(configDir, "settings.json"), "utf8");
  runInstaller(configDir);
  const second = fs.readFileSync(path.join(configDir, "settings.json"), "utf8");

  assert.equal(second, first);
});

test("--uninstall removes only session-guard's hook entries", () => {
  const configDir = makeTempConfigDir();
  const existing = {
    hooks: {
      PreToolUse: [{ hooks: [{ type: "command", command: "node /opt/rtk/pretooluse.js" }] }],
    },
  };
  fs.writeFileSync(path.join(configDir, "settings.json"), JSON.stringify(existing, null, 2));
  runInstaller(configDir);

  runInstaller(configDir, ["--uninstall"]);

  const settings = JSON.parse(fs.readFileSync(path.join(configDir, "settings.json"), "utf8"));
  assert.equal(settings.hooks.UserPromptSubmit, undefined);
  assert.equal(settings.hooks.SubagentStart, undefined);
  assert.equal(settings.hooks.PreToolUse.length, 1);
  assert.equal(settings.hooks.PreToolUse[0].hooks[0].command, "node /opt/rtk/pretooluse.js");
  assert.equal(fs.existsSync(path.join(configDir, "session-guard")), false);
});

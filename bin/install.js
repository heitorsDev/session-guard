#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { addHook, readSettings, removeHooks, validateHookFields, writeSettings } from "../src/installer/settings.js";
import { copyTree } from "../src/installer/copy.js";

const MARKER = "session-guard";

const HOOK_ENTRIES = [
  { event: "UserPromptSubmit", relPath: "hooks/user-prompt-submit/hook.js" },
  { event: "SubagentStart", relPath: "hooks/subagent-start/hook.js" },
  { event: "PreToolUse", relPath: "hooks/pre-tool-use/hook.js" },
];

function resolveConfigDir() {
  return process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
}

function install({ repoRoot, configDir }) {
  const installDir = path.join(configDir, MARKER);
  copyTree(fs, path, path.join(repoRoot, "src"), path.join(installDir, "src"));

  const settingsPath = path.join(configDir, "settings.json");
  const settings = readSettings(fs, settingsPath);
  validateHookFields(settings);
  for (const { event, relPath } of HOOK_ENTRIES) {
    const command = `"${process.execPath}" "${path.join(installDir, "src", relPath)}"`;
    addHook(settings, event, { command, marker: MARKER });
  }
  writeSettings(fs, settingsPath, settings);
}

function uninstall({ configDir }) {
  const installDir = path.join(configDir, MARKER);
  const settingsPath = path.join(configDir, "settings.json");
  const settings = readSettings(fs, settingsPath);
  removeHooks(settings, MARKER);
  writeSettings(fs, settingsPath, settings);
  fs.rmSync(installDir, { recursive: true, force: true });
}

function main() {
  const configDir = resolveConfigDir();
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  if (process.argv.includes("--uninstall")) {
    uninstall({ configDir });
  } else {
    install({ repoRoot, configDir });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}

export { install, uninstall };

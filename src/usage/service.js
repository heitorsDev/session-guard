import fs from "node:fs";
import { homedir } from "node:os";
import { win32 as pathWin32, posix as pathPosix } from "node:path";
import {
  CREDENTIALS_DIR,
  CREDENTIALS_FILENAME,
  USAGE_ENDPOINT_URL,
  ANTHROPIC_BETA_HEADER,
  CLAUDE_CODE_USER_AGENT,
} from "./constants.js";

export function resolveCredentialsPath() {
  if (process.platform === "win32") {
    return pathWin32.join(process.env.USERPROFILE, CREDENTIALS_DIR, CREDENTIALS_FILENAME);
  }
  return pathPosix.join(homedir(), CREDENTIALS_DIR, CREDENTIALS_FILENAME);
}

export function readCredentials(credentialsPath) {
  let raw;
  try {
    raw = fs.readFileSync(credentialsPath, "utf8");
  } catch {
    return null;
  }
  try {
    return JSON.parse(raw).claudeAiOauth ?? null;
  } catch {
    return null;
  }
}

export function isExpired(oauth) {
  return typeof oauth?.expiresAt !== "number" || oauth.expiresAt <= Date.now();
}

export async function fetchUsage(accessToken) {
  const response = await fetch(USAGE_ENDPOINT_URL, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "anthropic-beta": ANTHROPIC_BETA_HEADER,
      "User-Agent": CLAUDE_CODE_USER_AGENT,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) return null;
  return response.json();
}

export function parseWindow(window) {
  if (!window || typeof window.utilization !== "number") return null;
  const pct = Math.min(100, Math.max(0, Math.round(window.utilization)));
  return { pct, resetsAt: window.resets_at ?? null };
}

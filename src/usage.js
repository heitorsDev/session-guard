import fs from "node:fs";
import { homedir } from "node:os";
import { win32 as pathWin32, posix as pathPosix } from "node:path";

export function resolveCredentialsPath() {
  if (process.platform === "win32") {
    return pathWin32.join(process.env.USERPROFILE, ".claude", ".credentials.json");
  }
  return pathPosix.join(homedir(), ".claude", ".credentials.json");
}

function parseWindow(window) {
  if (!window || typeof window.utilization !== "number") return null;
  const pct = Math.min(100, Math.max(0, Math.round(window.utilization)));
  return { pct, resetsAt: window.resets_at ?? null };
}

export async function getUsage(credentialsPath = resolveCredentialsPath()) {
  let raw;
  try {
    raw = fs.readFileSync(credentialsPath, "utf8");
  } catch {
    return null;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const oauth = parsed.claudeAiOauth;
  if (typeof oauth?.expiresAt !== "number" || oauth.expiresAt <= Date.now()) {
    return null;
  }

  const response = await fetch("https://api.anthropic.com/api/oauth/usage", {
    headers: {
      Authorization: `Bearer ${oauth.accessToken}`,
      "anthropic-beta": "oauth-2025-04-20",
      "User-Agent": "claude-code/2.1.183",
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) return null;

  const body = await response.json();

  return {
    session: parseWindow(body.five_hour),
    weekly: parseWindow(body.seven_day),
  };
}

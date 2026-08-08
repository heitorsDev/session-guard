import { tmpdir } from "node:os";
import { join } from "node:path";
import { getUsage } from "../../usage/service.js";
import { formatAdditionalContext } from "../format-usage.js";
import { shouldRefresh } from "./throttle.js";

const DEFAULT_THROTTLE_EVERY = 5;
const DEFAULT_STATE_PATH = join(tmpdir(), "session-guard-pretooluse-throttle.json");

export async function handlePreToolUse(stdinPayload, options = {}) {
  const {
    credentialsPath,
    statePath = DEFAULT_STATE_PATH,
    throttleEvery = DEFAULT_THROTTLE_EVERY,
  } = options;

  if (!shouldRefresh(stdinPayload.agent_id, throttleEvery, statePath)) {
    return {};
  }

  const usage = await getUsage(credentialsPath);
  if (!usage) return {};

  return {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      additionalContext: formatAdditionalContext(usage),
    },
  };
}

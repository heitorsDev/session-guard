import { getUsage } from "../../usage/service.js";

export function formatAdditionalContext(usage) {
  const parts = [];
  if (usage.session) {
    parts.push(
      `Session usage: ${usage.session.pct}% (5h window, resets ${usage.session.resetsAt}).`,
    );
  }
  if (usage.weekly) {
    parts.push(`Weekly usage: ${usage.weekly.pct}% (resets ${usage.weekly.resetsAt}).`);
  }
  return parts.join(" ");
}

export async function handleUserPromptSubmit(_stdinPayload, credentialsPath) {
  const usage = await getUsage(credentialsPath);
  if (!usage) return {};

  return {
    hookSpecificOutput: {
      hookEventName: "UserPromptSubmit",
      additionalContext: formatAdditionalContext(usage),
    },
  };
}

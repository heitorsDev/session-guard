import { getUsage } from "../../usage/service.js";
import { formatAdditionalContext } from "../format-usage.js";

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

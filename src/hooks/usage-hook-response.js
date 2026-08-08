import { formatAdditionalContext } from "./format-usage.js";

export class UsageHookResponse {
  constructor(hookEventName) {
    this.hookEventName = hookEventName;
  }

  build(usage) {
    if (!usage) return {};

    return {
      hookSpecificOutput: {
        hookEventName: this.hookEventName,
        additionalContext: formatAdditionalContext(usage),
      },
    };
  }
}

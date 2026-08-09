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

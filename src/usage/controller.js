import {
  USAGE_ENDPOINT_URL,
  ANTHROPIC_BETA_HEADER_NAME,
  ANTHROPIC_BETA_HEADER_VALUE,
  CLAUDE_CODE_USER_AGENT,
} from "../vendors/anthropic.js";

export async function fetchUsage(accessToken) {
  const response = await fetch(USAGE_ENDPOINT_URL, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      [ANTHROPIC_BETA_HEADER_NAME]: ANTHROPIC_BETA_HEADER_VALUE,
      "User-Agent": CLAUDE_CODE_USER_AGENT,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) return null;
  return response.json();
}

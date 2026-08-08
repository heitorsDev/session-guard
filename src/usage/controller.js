import {
  resolveCredentialsPath,
  readCredentials,
  isExpired,
  fetchUsage,
  parseWindow,
} from "./service.js";
import { USAGE_FIELD_SESSION, USAGE_FIELD_WEEKLY } from "../vendors/anthropic.js";

export { resolveCredentialsPath };

export async function getUsage(credentialsPath = resolveCredentialsPath()) {
  const oauth = readCredentials(credentialsPath);
  if (!oauth || isExpired(oauth)) return null;

  const body = await fetchUsage(oauth.accessToken);
  if (!body) return null;

  return {
    session: parseWindow(body[USAGE_FIELD_SESSION]),
    weekly: parseWindow(body[USAGE_FIELD_WEEKLY]),
  };
}

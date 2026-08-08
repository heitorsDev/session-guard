import {
  resolveCredentialsPath,
  readCredentials,
  isExpired,
  fetchUsage,
  parseWindow,
} from "./service.js";

export { resolveCredentialsPath };

export async function getUsage(credentialsPath = resolveCredentialsPath()) {
  const oauth = readCredentials(credentialsPath);
  if (!oauth || isExpired(oauth)) return null;

  const body = await fetchUsage(oauth.accessToken);
  if (!body) return null;

  return {
    session: parseWindow(body.five_hour),
    weekly: parseWindow(body.seven_day),
  };
}

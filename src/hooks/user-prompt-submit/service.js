import { getUsage } from "../../usage/service.js";
import { UsageHookResponse } from "../usage-hook-response.js";

const response = new UsageHookResponse("UserPromptSubmit");

export async function handleUserPromptSubmit(_stdinPayload, credentialsPath) {
  const usage = await getUsage(credentialsPath);
  return response.build(usage);
}

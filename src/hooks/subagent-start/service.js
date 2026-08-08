import { getUsage } from "../../usage/service.js";
import { UsageHookResponse } from "../usage-hook-response.js";

const response = new UsageHookResponse("SubagentStart");

export async function handleSubagentStart(_stdinPayload, credentialsPath) {
  const usage = await getUsage(credentialsPath);
  return response.build(usage);
}

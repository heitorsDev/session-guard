import fs from "node:fs";

export function shouldRefresh(agentId, throttleEvery, statePath) {
  let state;
  try {
    state = JSON.parse(fs.readFileSync(statePath, "utf8"));
  } catch {
    state = {};
  }

  const count = (state[agentId] ?? 0) + 1;

  if (count >= throttleEvery) {
    state[agentId] = 0;
    fs.writeFileSync(statePath, JSON.stringify(state));
    return true;
  }

  state[agentId] = count;
  fs.writeFileSync(statePath, JSON.stringify(state));
  return false;
}

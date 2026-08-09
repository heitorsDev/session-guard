export function stripJsonComments(src) {
  let out = "";
  let i = 0;
  const n = src.length;
  let inString = false;
  let stringChar = "";
  let inLine = false;
  let inBlock = false;
  while (i < n) {
    const c = src[i];
    const next = i + 1 < n ? src[i + 1] : "";
    if (inLine) {
      if (c === "\n") {
        inLine = false;
        out += c;
      }
      i++;
      continue;
    }
    if (inBlock) {
      if (c === "*" && next === "/") {
        inBlock = false;
        i += 2;
        continue;
      }
      i++;
      continue;
    }
    if (inString) {
      out += c;
      if (c === "\\" && i + 1 < n) {
        out += src[i + 1];
        i += 2;
        continue;
      }
      if (c === stringChar) inString = false;
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      inString = true;
      stringChar = c;
      out += c;
      i++;
      continue;
    }
    if (c === "/" && next === "/") {
      inLine = true;
      i += 2;
      continue;
    }
    if (c === "/" && next === "*") {
      inBlock = true;
      i += 2;
      continue;
    }
    out += c;
    i++;
  }
  return out.replace(/,(\s*[}\]])/g, "$1");
}

export function readSettings(fs, settingsPath) {
  if (!fs.existsSync(settingsPath)) return {};
  const raw = fs.readFileSync(settingsPath, "utf8");
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return JSON.parse(stripJsonComments(raw));
  }
}

export function writeSettings(fs, settingsPath, settings) {
  fs.writeFileSync(settingsPath, `${JSON.stringify(settings, null, 2)}\n`);
}

export function validateHookFields(settings) {
  if (!settings.hooks) return settings;
  for (const event of Object.keys(settings.hooks)) {
    const entries = settings.hooks[event];
    if (!Array.isArray(entries)) {
      delete settings.hooks[event];
      continue;
    }
    settings.hooks[event] = entries.filter((entry) => {
      if (!entry || !Array.isArray(entry.hooks)) return false;
      entry.hooks = entry.hooks.filter(
        (hook) => hook && hook.type === "command" && typeof hook.command === "string" && hook.command.length > 0,
      );
      return entry.hooks.length > 0;
    });
    if (settings.hooks[event].length === 0) delete settings.hooks[event];
  }
  if (Object.keys(settings.hooks).length === 0) delete settings.hooks;
  return settings;
}

export function hasHook(settings, event, marker) {
  const entries = settings.hooks?.[event];
  if (!Array.isArray(entries)) return false;
  return entries.some(
    (entry) => Array.isArray(entry.hooks) && entry.hooks.some((hook) => hook.command?.includes(marker)),
  );
}

export function addHook(settings, event, { command, marker }) {
  settings.hooks ??= {};
  settings.hooks[event] ??= [];
  if (hasHook(settings, event, marker)) return false;
  settings.hooks[event].push({ hooks: [{ type: "command", command }] });
  return true;
}

export function removeHooks(settings, marker) {
  if (!settings.hooks) return 0;
  let removed = 0;
  for (const event of Object.keys(settings.hooks)) {
    const entries = settings.hooks[event];
    if (!Array.isArray(entries)) continue;
    const before = entries.length;
    settings.hooks[event] = entries.filter(
      (entry) => !(Array.isArray(entry.hooks) && entry.hooks.some((hook) => hook.command?.includes(marker))),
    );
    removed += before - settings.hooks[event].length;
    if (settings.hooks[event].length === 0) delete settings.hooks[event];
  }
  if (Object.keys(settings.hooks).length === 0) delete settings.hooks;
  return removed;
}

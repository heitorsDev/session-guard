#!/usr/bin/env node
import { pathToFileURL } from "node:url";

import { parseVersion } from "../src/release/parse-version.js";

function main() {
  const branchName = process.argv[2];
  const version = parseVersion(branchName);
  if (!version) {
    process.stderr.write(`parse-version: "${branchName}" is not a release/* branch\n`);
    process.exit(1);
  }
  process.stdout.write(version);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}

export { main };

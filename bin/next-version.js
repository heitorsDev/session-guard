#!/usr/bin/env node
import { pathToFileURL } from "node:url";

import { bumpTypeFromBranch, bumpVersion } from "../src/release/next-version.js";

function main() {
  const [currentVersion, branchName] = process.argv.slice(2);
  const bumpType = bumpTypeFromBranch(branchName);
  const nextVersion = bumpVersion(currentVersion, bumpType);
  if (!nextVersion) {
    process.stderr.write(`next-version: "${branchName}" is not a fix/feat/release branch, or "${currentVersion}" isn't a valid X.Y.Z version\n`);
    process.exit(1);
  }
  process.stdout.write(nextVersion);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}

export { main };

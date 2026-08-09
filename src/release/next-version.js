export function bumpTypeFromBranch(branchName) {
  if (branchName.startsWith("release/")) return "major";
  if (branchName.startsWith("feat/")) return "minor";
  if (branchName.startsWith("fix/")) return "patch";
  return null;
}

export function bumpVersion(currentVersion, bumpType) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(currentVersion);
  if (!match) return null;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);

  if (bumpType === "major") return `${major + 1}.0.0`;
  if (bumpType === "minor") return `${major}.${minor + 1}.0`;
  if (bumpType === "patch") return `${major}.${minor}.${patch + 1}`;
  return null;
}

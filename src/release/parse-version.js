export function parseVersion(branchName) {
  const match = /^release\/(.+)$/.exec(branchName);
  return match ? match[1] : null;
}

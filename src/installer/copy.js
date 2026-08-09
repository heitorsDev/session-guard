export function copyTree(fs, path, srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyTree(fs, path, srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

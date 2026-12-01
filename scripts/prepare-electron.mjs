import fs from "fs";
import path from "path";

const root = process.cwd();
const standaloneDir = path.join(root, ".next", "standalone");
const staticSrc = path.join(root, ".next", "static");
const publicSrc = path.join(root, "public");
const stagingDir = path.join(root, "electron-staging", "standalone");

if (!fs.existsSync(standaloneDir)) {
  console.error("Missing .next/standalone. Run `npm run build` first.");
  process.exit(1);
}

// Clean & copy standalone into a clean non-dot staging folder for electron-builder
fs.rmSync(stagingDir, { recursive: true, force: true });
fs.mkdirSync(stagingDir, { recursive: true });
fs.cpSync(standaloneDir, stagingDir, { recursive: true, force: true });

// Never leak local dev database, encryption key, or .env into distributable bundles
fs.rmSync(path.join(stagingDir, "data"), { recursive: true, force: true });
for (const entry of fs.readdirSync(stagingDir)) {
  if (entry.startsWith(".env") && entry !== ".env.example") {
    fs.rmSync(path.join(stagingDir, entry), { force: true });
  }
}

// Next.js standalone expects .next/static and public/ alongside server.js
if (fs.existsSync(staticSrc)) {
  fs.cpSync(staticSrc, path.join(stagingDir, ".next", "static"), {
    recursive: true,
    force: true,
  });
}

if (fs.existsSync(publicSrc)) {
  fs.cpSync(publicSrc, path.join(stagingDir, "public"), {
    recursive: true,
    force: true,
  });
}

// Ensure all platform N-API prebuilds for better-sqlite3 are bundled
const sqlitePrebuildsSrc = path.join(
  root,
  "node_modules",
  "better-sqlite3",
  "prebuilds"
);
const sqlitePrebuildsDest = path.join(
  stagingDir,
  "node_modules",
  "better-sqlite3",
  "prebuilds"
);
if (fs.existsSync(sqlitePrebuildsSrc)) {
  fs.cpSync(sqlitePrebuildsSrc, sqlitePrebuildsDest, {
    recursive: true,
    force: true,
  });
}

console.log("Prepared Electron standalone staging at electron-staging/standalone");

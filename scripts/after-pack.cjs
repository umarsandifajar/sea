/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");

exports.default = async function afterPack(context) {
  const stagingDir = path.join(process.cwd(), "electron-staging", "standalone");
  if (!fs.existsSync(stagingDir)) {
    throw new Error(`Missing staged standalone directory: ${stagingDir}`);
  }

  let resourcesDir;
  if (context.electronPlatformName === "darwin") {
    const appName = `${context.packager.appInfo.productFilename}.app`;
    resourcesDir = path.join(context.appOutDir, appName, "Contents", "Resources");
  } else {
    resourcesDir = path.join(context.appOutDir, "resources");
  }

  const dest = path.join(resourcesDir, "standalone");
  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(stagingDir, dest, { recursive: true, force: true });
  console.log(`[afterPack] Copied standalone bundle (with node_modules) -> ${dest}`);
};

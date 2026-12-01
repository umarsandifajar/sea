/* eslint-disable @typescript-eslint/no-require-imports */
const { app, BrowserWindow, shell, dialog } = require("electron");
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const net = require("net");
const path = require("path");

const PREFERRED_PORT = 3000;
let mainWindow = null;
let serverProcess = null;
let activeAppUrl = null;

function isHostPortBusy(host, port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    socket.setTimeout(350);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function isPortAvailable(port) {
  const [v4Busy, v6Busy] = await Promise.all([
    isHostPortBusy("127.0.0.1", port),
    isHostPortBusy("::1", port),
  ]);
  return !v4Busy && !v6Busy;
}

function findAvailablePort(preferred) {
  return isPortAvailable(preferred).then((free) => {
    if (free) return { port: preferred, host: "localhost" };
    return new Promise((resolve, reject) => {
      const srv = net.createServer();
      srv.listen(0, "127.0.0.1", () => {
        const addr = srv.address();
        const port = typeof addr === "object" && addr ? addr.port : 3456;
        srv.close(() => resolve({ port, host: "127.0.0.1" }));
      });
      srv.on("error", reject);
    });
  });
}

function waitForServer(url, timeoutMs = 20000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (Date.now() - started > timeoutMs) {
          reject(new Error("Timed out waiting for SEA local server"));
          return;
        }
        setTimeout(attempt, 200);
      });
    };
    attempt();
  });
}

function openInSystemBrowser(targetUrl) {
  let finalUrl = targetUrl;
  if (targetUrl.includes("/api/auth/connect/")) {
    const parsed = new URL(targetUrl);
    parsed.searchParams.set("desktop", "1");
    finalUrl = parsed.toString();
  }
  void shell.openExternal(finalUrl);
}

function handleOAuthMarkerLine(line) {
  const prefix = "[SEA_OAUTH_DONE] ";
  const idx = line.indexOf(prefix);
  if (idx === -1) return;
  try {
    const payload = JSON.parse(line.slice(idx + prefix.length).trim());
    if (mainWindow && activeAppUrl) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      app.focus({ steal: true });
      mainWindow.focus();
      const qs = new URLSearchParams();
      if (payload.connected) qs.set("connected", payload.connected);
      if (payload.error) qs.set("error", payload.error);
      if (payload.provider) qs.set("provider", payload.provider);
      mainWindow.loadURL(`${activeAppUrl}/?${qs.toString()}`);
    }
  } catch {
    // ignore malformed marker
  }
}

function shouldOpenExternally(targetUrl, appOrigin) {
  if (!targetUrl.startsWith(appOrigin)) return true;
  if (targetUrl.includes("/api/auth/connect/")) return true;
  return false;
}

function resolveStandaloneRoot() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "standalone");
  }
  const staged = path.join(__dirname, "..", "electron-staging", "standalone");
  if (fs.existsSync(staged)) return staged;
  return path.join(__dirname, "..", ".next", "standalone");
}

async function startEmbeddedServer() {
  const standaloneDir = resolveStandaloneRoot();
  const serverScript = path.join(standaloneDir, "server.js");

  if (!fs.existsSync(serverScript)) {
    throw new Error(
      `Standalone server not found at ${serverScript}. Run "npm run desktop:prepare" first.`
    );
  }

  const { port, host } = await findAvailablePort(PREFERRED_PORT);
  const dataDir = path.join(app.getPath("userData"), "data");
  fs.mkdirSync(dataDir, { recursive: true });

  serverProcess = spawn(process.execPath, [serverScript], {
    cwd: standaloneDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      NODE_OPTIONS: [process.env.NODE_OPTIONS, "--dns-result-order=ipv4first"]
        .filter(Boolean)
        .join(" "),
      PORT: String(port),
      HOSTNAME: host,
      SEA_DATA_DIR: dataDir,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  serverProcess.stdout.on("data", (d) => {
    const text = d.toString();
    process.stdout.write(`[sea-server] ${text}`);
    for (const line of text.split(/\r?\n/)) {
      if (line.includes("[SEA_OAUTH_DONE] ")) {
        handleOAuthMarkerLine(line);
      }
    }
  });
  serverProcess.stderr.on("data", (d) => {
    process.stderr.write(`[sea-server] ${d}`);
  });

  const appUrl = `http://${host}:${port}`;
  await waitForServer(appUrl);
  return appUrl;
}

function createWindow(appUrl) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    title: "SEA — Cloud Ocean Gateway",
    backgroundColor: "#050A12",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(appUrl);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (shouldOpenExternally(url, appUrl)) {
      openInSystemBrowser(url);
      return { action: "deny" };
    }
    return { action: "allow" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (shouldOpenExternally(url, appUrl)) {
      event.preventDefault();
      openInSystemBrowser(url);
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      activeAppUrl = await startEmbeddedServer();
      createWindow(activeAppUrl);
    } catch (err) {
      dialog.showErrorBox(
        "SEA Startup Error",
        err instanceof Error ? err.message : String(err)
      );
      app.quit();
    }
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0 && activeAppUrl) {
      createWindow(activeAppUrl);
    }
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });

  app.on("before-quit", () => {
    if (serverProcess && !serverProcess.killed) {
      serverProcess.kill();
    }
  });
}

const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const os = require("os");
const inst = require("./installer");

// Real see-through glass: Mica/Acrylic on Windows 11 (build 22621+), vibrancy on macOS.
function glassSupport() {
  if (process.platform === "darwin") return "vibrancy";
  if (process.platform === "win32") {
    const build = Number(os.release().split(".")[2] || 0);
    return build >= 22621 ? "acrylic" : "none";
  }
  return "none";
}
const GLASS = glassSupport();

let win;
function createWindow() {
  const opts = {
    width: 1080, height: 720, minWidth: 880, minHeight: 600,
    title: "R9inycord 2 Installer",
    show: false,
    backgroundColor: GLASS === "none" ? "#0b0b0c" : "#00000000",
    icon: path.join(__dirname, "ui", "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true, nodeIntegration: false }
  };
  if (process.platform === "darwin") {
    Object.assign(opts, { titleBarStyle: "hiddenInset", trafficLightPosition: { x: 18, y: 18 }, vibrancy: "hud", visualEffectState: "active" });
  } else {
    Object.assign(opts, { titleBarStyle: "hidden", titleBarOverlay: { color: "#00000000", symbolColor: "#e4e4e7", height: 56 } });
    if (GLASS === "acrylic") opts.backgroundMaterial = "acrylic";
  }
  win = new BrowserWindow(opts);
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, "ui", "index.html"), { query: { platform: process.platform, glass: GLASS } });
  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", e => e.preventDefault());
}

function state() {
  const installs = inst.findInstalls();
  return {
    version: app.getVersion(), os: process.platform, glass: GLASS,
    local: inst.localVersion(), latest: inst.payloadVersion(),
    dataDir: inst.dataDir(),
    installs: installs.map(({ exe, ...rest }) => rest)
  };
}

function target(body) {
  const installs = inst.findInstalls();
  if (!installs.length) throw new Error("Discord Phoenix isn't installed. Open Discord, turn Phoenix on in Settings, open Phoenix once, then try again.");
  if (body && body.path) {
    const picked = installs.find(i => i.resources === body.path);
    if (!picked) throw new Error("That Phoenix install wasn't found. Click Rescan.");
    return picked;
  }
  return installs[0];
}

const api = {
  state: () => state(),
  ping: () => ({ ok: true }),
  install: async (body) => { await inst.install(target(body)); return { ok: true }; },
  uninstall: async (body) => { await inst.uninstall(target(body)); return { ok: true }; },
  repair: async (body) => { await inst.repair(target(body)); return { ok: true }; },
  opendir: async () => { require("fs").mkdirSync(inst.dataDir(), { recursive: true }); await shell.openPath(inst.dataDir()); return { ok: true }; },
  openurl: (b) => {
    const urls = {
      issues: "https://github.com/darkwinterr/r9inycord-phoenix/issues",
      releases: "https://github.com/darkwinterr/r9inycord-phoenix/releases",
      repo: "https://github.com/darkwinterr/r9inycord-phoenix"
    };
    const u = urls[b && b.url];
    if (!u) return { ok: false, error: "Unknown link." };
    shell.openExternal(u);
    return { ok: true };
  },
  quit: () => { setTimeout(() => app.quit(), 50); return { ok: true }; }
};

ipcMain.handle("api", async (_e, name, body) => {
  const fn = api[name];
  if (!fn) return { ok: false, error: "Unknown action." };
  try { return await fn(body || {}); }
  catch (e) { return { ok: false, error: String(e && e.message || e) }; }
});

app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());

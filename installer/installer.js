// R9inycord 2 for Discord Phoenix: GUI wrapper around the Rust injector.
// Finds Discord Phoenix, runs the bundled r9inycord-inject.exe with the right flags.
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFile } = require("child_process");

const PLATFORM = (process.env.R9INYCORD_TEST && process.env.R9INYCORD_TEST_PLATFORM) || process.platform;
const HOME = (process.env.R9INYCORD_TEST && process.env.R9INYCORD_TEST_HOME) || os.homedir();
const PAYLOAD_DIR = path.join(__dirname, "payload");
const INJECTOR_NAMES = { win32: "r9inycord-inject.exe", linux: "r9inycord-inject", darwin: "r9inycord-inject" };
const LOADER_NAMES = { win32: "r9inycord.dll", linux: "libr9inycord.so", darwin: "libr9inycord.dylib" };

const exists = p => { try { fs.statSync(p); return true; } catch { return false; } };
const run = (cmd, args) => new Promise(res => execFile(cmd, args, { windowsHide: true, timeout: 90_000 }, (err, stdout, stderr) => res({ err, stdout, stderr })));

function payloadVersion() {
  try { return JSON.parse(fs.readFileSync(path.join(PAYLOAD_DIR, "update.json"), "utf8")).version; } catch { return "unknown"; }
}

function dataDir() {
  if (process.env.R9INYCORD_USER_DATA_DIR) return process.env.R9INYCORD_USER_DATA_DIR;
  if (PLATFORM === "win32") return path.join(process.env.LOCALAPPDATA || path.join(HOME, "AppData", "Local"), "R9inycord 2");
  if (PLATFORM === "darwin") return path.join(HOME, "Library", "Application Support", "R9inycord 2");
  return path.join(process.env.XDG_DATA_HOME || path.join(HOME, ".local", "share"), "r9inycord");
}

// Where Discord Phoenix puts itself. On Windows, Phoenix installs to %LOCALAPPDATA%\DiscordPhoenix\app.
function phoenixAppDir() {
  if (PLATFORM === "win32") {
    const local = process.env.LOCALAPPDATA || path.join(HOME, "AppData", "Local");
    return path.join(local, "DiscordPhoenix", "app");
  }
  if (PLATFORM === "darwin") {
    return "/Applications/Discord Phoenix.app";
  }
  return null;
}

function phoenixExe(appDir) {
  if (PLATFORM === "win32") return path.join(appDir, "Discord.exe");
  if (PLATFORM === "darwin") return path.join(appDir, "Contents", "MacOS", "Discord");
  return null;
}

function findInstalls() {
  const appDir = phoenixAppDir();
  if (!appDir) return [];
  const exe = phoenixExe(appDir);
  if (!exists(exe)) return [];
  const loader = path.join(appDir, LOADER_NAMES[PLATFORM] || "");
  const status = exists(loader) ? "r9inycord" : "clean";
  return [{
    name: "Discord Phoenix",
    data: "discordphoenix",
    resources: appDir,
    exe,
    status,
  }];
}

// Build-time dev check: payload exists?
function checkPayload() {
  const inj = path.join(PAYLOAD_DIR, INJECTOR_NAMES[PLATFORM] || "");
  const ld = path.join(PAYLOAD_DIR, LOADER_NAMES[PLATFORM] || "");
  const missing = [];
  if (!exists(inj)) missing.push(INJECTOR_NAMES[PLATFORM]);
  if (!exists(ld)) missing.push(LOADER_NAMES[PLATFORM]);
  return missing;
}

async function closeDiscord() {
  if (PLATFORM === "win32") {
    await run("taskkill", ["/F", "/IM", "Discord.exe"]);
  } else if (PLATFORM === "darwin") {
    await run("osascript", ["-e", 'tell application "Discord" to quit']);
  } else {
    await run("pkill", ["-f", "Discord"]);
  }
  // Give the OS a moment to release the files
  await new Promise(r => setTimeout(r, 1200));
}

function reopenDiscord(entry) {
  if (PLATFORM === "win32") {
    execFile(entry.exe, [], { detached: true, stdio: "ignore" }).unref?.();
  } else if (PLATFORM === "darwin") {
    execFile("open", [entry.resources], { detached: true });
  }
}

function injector() {
  return path.join(PAYLOAD_DIR, INJECTOR_NAMES[PLATFORM]);
}

async function install(entry) {
  const missing = checkPayload();
  if (missing.length) throw new Error(`The installer is missing: ${missing.join(", ")}. Please download a fresh copy.`);
  await closeDiscord();
  const res = await run(injector(), ["--install"]);
  if (res.err) {
    const detail = (res.stderr || res.stdout || res.err.message || "").trim();
    throw new Error(`Install failed. ${detail}`);
  }
  reopenDiscord(entry);
  return (res.stdout || "").trim();
}

async function uninstall(entry) {
  await closeDiscord();
  const res = await run(injector(), ["--uninstall"]);
  if (res.err) {
    const detail = (res.stderr || res.stdout || res.err.message || "").trim();
    throw new Error(`Uninstall failed. ${detail}`);
  }
  reopenDiscord(entry);
  return (res.stdout || "").trim();
}

async function repair(entry) {
  // For Phoenix, repair is just running install again.
  return install(entry);
}

function localVersion() {
  try {
    return fs.readFileSync(path.join(dataDir(), "version.txt"), "utf8").trim() || null;
  } catch { return null; }
}

module.exports = {
  PLATFORM,
  dataDir,
  localVersion,
  payloadVersion,
  findInstalls,
  install,
  uninstall,
  repair,
};

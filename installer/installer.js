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
// `input` answers the injector's prompts (like "apply R9inycord 2 branding? [Y/n]") so it never waits on stdin.
const run = (cmd, args, input = "") => new Promise(res => {
  const child = execFile(cmd, args, { windowsHide: true, timeout: 90_000 }, (err, stdout, stderr) => res({ err, stdout, stderr }));
  child.stdin?.end(input);
});

function payloadVersion() {
  try { return JSON.parse(fs.readFileSync(path.join(PAYLOAD_DIR, "update.json"), "utf8")).version; } catch { return "unknown"; }
}

function dataDir() {
  if (process.env.R9INYCORD_USER_DATA_DIR) return process.env.R9INYCORD_USER_DATA_DIR;
  if (PLATFORM === "win32") return path.join(process.env.LOCALAPPDATA || path.join(HOME, "AppData", "Local"), "R9inycord 2");
  if (PLATFORM === "darwin") return path.join(HOME, "Library", "Application Support", "R9inycord 2");
  return path.join(process.env.XDG_DATA_HOME || path.join(HOME, ".local", "share"), "r9inycord");
}

// Natural version compare for strings like "phoenix-2.0.101321"
function cmpVersion(a, b) {
  const parts = s => String(s).replace(/^phoenix-/, "").split(".").map(x => parseInt(x, 10) || 0);
  const pa = parts(a), pb = parts(b);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x - y;
  }
  return 0;
}

// Discord Phoenix lives either in a standalone %LOCALAPPDATA%\DiscordPhoenix\app folder (rare),
// or as a phoenix-X.Y.Z subfolder inside the normal Discord/PTB/Canary install (when the user
// flips the Phoenix switch inside Discord). We try both.
function phoenixInstalls() {
  const found = [];
  if (PLATFORM === "win32") {
    const local = process.env.LOCALAPPDATA || path.join(HOME, "AppData", "Local");
    const standalone = path.join(local, "DiscordPhoenix", "app");
    if (exists(path.join(standalone, "Discord.exe"))) {
      found.push({ branch: "Discord Phoenix", resources: standalone, exe: path.join(standalone, "Discord.exe"), version: "standalone" });
    }
    const branches = [
      { root: "Discord", name: "Discord", exes: ["Discord.exe"] },
      { root: "DiscordPTB", name: "Discord PTB", exes: ["DiscordPTB.exe", "Discord.exe"] },
      { root: "DiscordCanary", name: "Discord Canary", exes: ["DiscordCanary.exe", "Discord.exe"] },
      { root: "DiscordDevelopment", name: "Discord Development", exes: ["DiscordDevelopment.exe", "Discord.exe"] }
    ];
    for (const b of branches) {
      const root = path.join(local, b.root);
      let kids = [];
      try { kids = fs.readdirSync(root).filter(n => n.startsWith("phoenix-")); } catch { continue; }
      // newest Phoenix in each branch
      kids.sort((a, c) => cmpVersion(c, a));
      for (const k of kids) {
        const dir = path.join(root, k);
        const exe = b.exes.map(n => path.join(dir, n)).find(exists);
        if (exe) {
          found.push({ branch: b.name, resources: dir, exe, version: k.replace("phoenix-", "") });
          break;
        }
      }
    }
  } else if (PLATFORM === "darwin") {
    const app = "/Applications/Discord Phoenix.app";
    const exe = path.join(app, "Contents", "MacOS", "Discord");
    if (exists(exe)) found.push({ branch: "Discord Phoenix", resources: app, exe, version: "standalone" });
  }
  return found;
}

function findInstalls() {
  return phoenixInstalls().map(p => {
    const loader = path.join(p.resources, LOADER_NAMES[PLATFORM] || "");
    return {
      name: p.branch,
      data: p.branch.toLowerCase().replace(/\s+/g, ""),
      resources: p.resources,
      exe: p.exe,
      version: p.version,
      status: exists(loader) ? "r9inycord" : "clean"
    };
  });
}

function checkPayload() {
  const inj = path.join(PAYLOAD_DIR, INJECTOR_NAMES[PLATFORM] || "");
  const ld = path.join(PAYLOAD_DIR, LOADER_NAMES[PLATFORM] || "");
  const missing = [];
  if (!exists(inj)) missing.push(INJECTOR_NAMES[PLATFORM]);
  if (!exists(ld)) missing.push(LOADER_NAMES[PLATFORM]);
  return missing;
}

async function closeDiscord(entry) {
  const exe = path.basename(entry.exe);
  if (PLATFORM === "win32") {
    await run("taskkill", ["/F", "/IM", exe]);
  } else if (PLATFORM === "darwin") {
    await run("osascript", ["-e", 'tell application "Discord" to quit']);
  }
  await new Promise(r => setTimeout(r, 1500));
}

function reopenDiscord(entry) {
  try {
    const child = require("child_process").spawn(entry.exe, [], { detached: true, stdio: "ignore" });
    child.unref?.();
  } catch {}
}

function injector() {
  return path.join(PAYLOAD_DIR, INJECTOR_NAMES[PLATFORM]);
}

async function install(entry) {
  const missing = checkPayload();
  if (missing.length) throw new Error(`The installer is missing: ${missing.join(", ")}. Please download a fresh copy.`);
  await closeDiscord(entry);
  const res = await run(injector(), ["--install", entry.resources], "y\n");
  if (res.err || /^(error|fail)/i.test((res.stdout || "").trim())) {
    const detail = (res.stderr || res.stdout || res.err?.message || "").trim();
    throw new Error(`Install failed. ${detail}`);
  }
  reopenDiscord(entry);
  return (res.stdout || "").trim();
}

async function uninstall(entry) {
  await closeDiscord(entry);
  const res = await run(injector(), ["--uninstall", entry.resources]);
  if (res.err) {
    const detail = (res.stderr || res.stdout || res.err.message || "").trim();
    throw new Error(`Uninstall failed. ${detail}`);
  }
  reopenDiscord(entry);
  return (res.stdout || "").trim();
}

async function repair(entry) {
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

// R9inycord 2 for Discord Phoenix: GUI wrapper around the Rust injector.
// Finds Discord Phoenix, runs the bundled r9inycord-inject.exe with the right flags.
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFile, spawn } = require("child_process");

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
    const add = (branch, app, version) => {
      const bin = path.join(app, "Contents", "MacOS");
      let names = [];
      try { names = fs.readdirSync(bin); } catch { return false; }
      const exe = path.join(bin, names.includes("Discord") ? "Discord" : names[0] || "Discord");
      if (!exists(exe)) return false;
      found.push({ branch, resources: app, exe, version });
      return true;
    };
    add("Discord Phoenix", "/Applications/Discord Phoenix.app", "standalone");
    // The Phoenix switch inside Discord puts it in ~/Library/Application Support/discord*/phoenix-X.Y.Z/
    const support = path.join(HOME, "Library", "Application Support");
    for (const [dir, name] of [["discord", "Discord"], ["discordptb", "Discord PTB"], ["discordcanary", "Discord Canary"], ["discorddevelopment", "Discord Development"]]) {
      let kids = [];
      try { kids = fs.readdirSync(path.join(support, dir)).filter(n => n.startsWith("phoenix-")); } catch { continue; }
      kids.sort((a, c) => cmpVersion(c, a));
      for (const k of kids) {
        let apps = [];
        try { apps = fs.readdirSync(path.join(support, dir, k)).filter(n => n.endsWith(".app")); } catch { continue; }
        if (apps.some(n => add(name, path.join(support, dir, k, n), k.replace("phoenix-", "")))) break;
      }
    }
  }
  return found;
}

// macOS: the injector never touches the original app. It makes a patched copy in ~/Applications
// that loads the dylib from a fixed path, so the payload has to live somewhere permanent.
const macCopy = () => path.join(HOME, "Applications", "R9inycord 2 Phoenix.app");
const macPayload = () => path.join(dataDir(), "bin");

async function macInstall(entry) {
  const dir = macPayload();
  fs.mkdirSync(dir, { recursive: true });
  for (const name of [INJECTOR_NAMES.darwin, LOADER_NAMES.darwin]) {
    const dest = path.join(dir, name);
    fs.rmSync(dest, { force: true });
    fs.writeFileSync(dest, fs.readFileSync(path.join(PAYLOAD_DIR, name)), { mode: 0o755 });
    await run("/usr/bin/xattr", ["-c", dest]);
  }
  // Force a fresh copy, so Repair really repairs.
  fs.rmSync(macCopy(), { recursive: true, force: true });

  const logFile = path.join(dir, "install.log");
  const log = fs.openSync(logFile, "w");
  const child = spawn(path.join(dir, INJECTOR_NAMES.darwin), [entry.resources], { detached: true, stdio: ["ignore", log, log] });
  fs.closeSync(log);
  let failed = false;
  child.on("error", () => { failed = true; });
  child.on("exit", () => { failed = true; });

  // The injector turns into Discord once the copy is ready, so wait for that.
  const deadline = Date.now() + 180_000;
  while (!failed && Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 1000));
    const ps = await run("/bin/ps", ["-p", String(child.pid), "-o", "command="]);
    if ((ps.stdout || "").startsWith(macCopy())) {
      child.unref();
      fs.writeFileSync(path.join(dataDir(), "version.txt"), payloadVersion());
      return "installed";
    }
  }
  if (!failed) child.kill();
  let detail = "";
  try { detail = fs.readFileSync(logFile, "utf8").trim(); } catch {}
  throw new Error(`Install failed. ${detail}`);
}

function findInstalls() {
  return phoenixInstalls().map(p => {
    const loader = path.join(p.resources, PLATFORM === "win32" ? "version.dll" : LOADER_NAMES[PLATFORM] || "");
    return {
      name: p.branch,
      data: p.branch.toLowerCase().replace(/\s+/g, ""),
      resources: p.resources,
      path: p.resources,
      exe: p.exe,
      version: p.version,
      status: exists(PLATFORM === "darwin" ? macCopy() : loader) ? "r9inycord" : "clean"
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
    for (const app of [entry.resources, macCopy()]) {
      await run("/usr/bin/pkill", ["-f", `^${app}/Contents/MacOS/`]);
    }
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
  if (PLATFORM === "darwin") return macInstall(entry);
  const res = await run(injector(), ["--install", entry.resources], "y\n");
  if (res.err || /^(error|fail)/i.test((res.stdout || "").trim())) {
    const detail = (res.stderr || res.stdout || res.err?.message || "").trim();
    throw new Error(`Install failed. ${detail}`);
  }
  fs.mkdirSync(dataDir(), { recursive: true });
  fs.writeFileSync(path.join(dataDir(), "version.txt"), payloadVersion());
  reopenDiscord(entry);
  return (res.stdout || "").trim();
}

async function uninstall(entry) {
  await closeDiscord(entry);
  if (PLATFORM === "darwin") {
    fs.rmSync(macCopy(), { recursive: true, force: true });
    fs.rmSync(macPayload(), { recursive: true, force: true });
    fs.rmSync(path.join(dataDir(), "version.txt"), { force: true });
    reopenDiscord(entry);
    return "uninstalled";
  }
  const res = await run(injector(), ["--uninstall", entry.resources]);
  if (res.err) {
    const detail = (res.stderr || res.stdout || res.err.message || "").trim();
    throw new Error(`Uninstall failed. ${detail}`);
  }
  fs.rmSync(path.join(dataDir(), "version.txt"), { force: true });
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

<div align="center">

<img src="https://raw.githubusercontent.com/r9inly/r9inycord-2/main/assets/logo.png" width="128" alt="R9inycord 2 logo">

# R9inycord 2 for Discord Phoenix

**R9inycord 2, rebuilt for Discord Phoenix, the new desktop app Discord is writing in Rust.**

[![Status](https://img.shields.io/badge/status-coming%20soon-886bbf?style=flat-square)](#coming-soon)
[![Status](https://img.shields.io/badge/status-in%20testing-c3a0eb?style=flat-square)](https://r9inly.github.io/r9inycord/phoenix.html)
[![License](https://img.shields.io/badge/license-GPL--3.0-886bbf?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/Windows-2e2e30?style=flat-square)](#platforms)

[**Website**](https://r9inly.github.io/r9inycord/phoenix.html) · [**Download the tester build**](#install) · [**Coming soon**](#coming-soon) · [**Plugin status**](https://r9inly.github.io/r9inycord/phoenix.html) · [**Support server**](https://discord.gg/uW4RAu6JWV) · [**Regular Discord version**](https://github.com/r9inly/r9inycord-2)

</div>

---

> [!WARNING]
> **R9inycord 2 for Phoenix is in testing.** You can download the tester build now, but it's early: expect bugs and plugins that don't work yet. If you want something that just works today, use [R9inycord 2 for the regular Discord app](https://github.com/r9inly/r9inycord-2).

## Which version do I need?

| Your Discord | Use | Status |
| --- | --- | --- |
| The regular Discord app (most people) | [**R9inycord 2**](https://github.com/r9inly/r9inycord-2) | ✅ Stable, download the installer |
| Discord Phoenix, the new app | **R9inycord 2 for Phoenix** (this repo) | 🧪 Tester build, download below |

To check, open Discord's **User Settings** and look at the version at the bottom of the list on the left. If it starts with `2.0.` and says `x64`, you're on Phoenix.

## About the tester build

Discord Phoenix is a brand new desktop app that Discord is writing from scratch in Rust. It isn't a website wrapped in Electron like the regular app, so none of the old ways of modding Discord work on it. R9inycord 2 for Phoenix is rebuilt from the ground up to load inside it.

**What the tester build is**

- An early, unfinished version for people who want to try R9inycord 2 on Phoenix before it's ready.
- Ready to download for Windows, plus a test build for Macs with Apple Silicon. You can also build it yourself from the code.
- Updated often. Every change becomes a new tester build, and R9inycord 2 Settings → Updater installs it for you.

**What to expect**

- **The settings work.** R9inycord 2 Settings shows up in Discord's settings, with the same layout and purple theme as R9inycord 2: Plugins, Themes, Updater, Changelog, Backup & Restore and Startup Timings.
- **Many plugins are still placeholders.** A plugin marked **Coming soon** shows up in the list and can be turned on, but nothing happens yet.
- **Things can break when Discord updates.** Phoenix changes often. When a Discord update moves something a feature depends on, that feature turns itself off and writes a line in the log instead of crashing Discord.
- **Windows first.** Every feature lands on Windows first, then Linux, then macOS.

**Found a bug?** Open an [issue](https://github.com/r9inly/r9inycord-phoenix/issues). Include your Discord version (bottom of the settings list), what you did, and your log file (see [Troubleshooting](#troubleshooting)).

## Coming soon

What's left before R9inycord 2 for Phoenix is finished:

| | Planned | Now |
| --- | --- | --- |
| 🧩 | **Every plugin working.** All of the R9inycord 2 plugins rebuilt for Phoenix. | About 80 work, 160 partly work and 120 are still placeholders. |
| 💜 | **The R9inycord 2 plugins.** Raincord, CopyUserId, DeletedMessageLogger, HideGiftButton and KeywordHighlight. | Not ported yet. |
| 📦 | **A one-click installer.** The same purple installer as R9inycord 2, downloaded from the website. | ✅ Out now for Windows, as a tester build. |
| 🔄 | **Automatic updates.** New versions installed from R9inycord 2 Settings → Updater. | ✅ Works. |
| 🐧 | **Full Linux support.** Message hooks, toasts and devtools. | Plugins and settings pages work. |
| 🍎 | **macOS support.** Plugins and settings pages on Mac. | Apple Silicon test build is out. It needs testing on real Macs. |
| 🌐 | **Full release.** Out of testing, on the website's main download button. | When the list above is mostly done. |

Follow along on the [**Phoenix page**](https://r9inly.github.io/r9inycord/phoenix.html). The plugin list there updates itself every day as plugins are finished.

## Platforms

| | State |
| --- | --- |
| **Windows** | ✅ Works. Every feature lands here first. |
| **Linux** | 🟡 Partly. Plugins, settings pages and gateway events work. Message hooks, toasts and devtools aren't there yet. |
| **macOS** | 🧪 Test build for Apple Silicon (M1 or newer): `r9inycord-phoenix-macos-arm64.zip`, with steps in its README. Many plugins haven't been tested on Mac yet. |

## Plugin status

Phoenix is a completely different app from regular Discord, so every plugin has to be rebuilt for it.

| | |
| --- | --- |
| ✅ **Works** | Everything the regular version does |
| 🟡 **Partly works** | The main feature works, some options are missing |
| ⏳ **Coming soon** | Listed in settings, but doesn't do anything yet |

The [**Phoenix page on the website**](https://r9inly.github.io/r9inycord/phoenix.html) lists every plugin with its status and exactly what's missing.

> [!TIP]
> A plugin that does nothing when you turn it on is most likely **Coming soon**, not broken. Check its status on the website first.

## Install

**Windows**

1. Turn on Phoenix in Discord and open it once.
2. Download **[R9inycord2.Phoenix.Installer.exe](https://github.com/r9inly/r9inycord-phoenix/releases/latest/download/R9inycord2.Phoenix.Installer.exe)** and open it. If Windows says **Windows protected your PC**, press **More info**, then **Run anyway**.
3. Press **Install R9inycord 2**. Discord closes and opens again by itself.
4. Open **User Settings**. **R9inycord 2 Settings** is in the list on the left.

**Mac (Apple Silicon, test build)**

Download **[r9inycord-phoenix-macos-arm64.zip](https://github.com/r9inly/r9inycord-phoenix/releases/latest/download/r9inycord-phoenix-macos-arm64.zip)**, unzip it, and follow the README inside. It starts a separate copy of Discord Phoenix with R9inycord 2 loaded, so your normal Discord Phoenix isn't touched.

## Build it yourself

Prefer to build it from the code? Here's how.

### 1. Install the tools (once)

| Tool | Get it |
| --- | --- |
| Git | [git-scm.com](https://git-scm.com) |
| Rust | [rustup.rs](https://rustup.rs) |
| Node.js 22.18 or newer | [nodejs.org](https://nodejs.org) |
| pnpm | `npm install -g pnpm` |
| just | `cargo install just` |
| Visual Studio Build Tools (Windows only) | [visualstudio.microsoft.com](https://visualstudio.microsoft.com/visual-cpp-build-tools/), tick **Desktop development with C++** |

### 2. Build and install

Turn on Phoenix in Discord and open it once, then in a terminal:

```sh
git clone https://github.com/r9inly/r9inycord-phoenix
cd r9inycord-phoenix
just setup
just build
just inject
```

Open Discord. **R9inycord 2 Settings** is in the list on the left of User Settings.

### 3. Update later

```sh
git pull
just setup
just build
just inject
```

### Other commands

| Command | What it does |
| --- | --- |
| `just uninject` | Removes R9inycord 2 from Phoenix |
| `just launch` | Starts Phoenix with R9inycord 2 once, without installing it |
| `just build-dev` | Faster debug build, for testing changes |
| `just check-plugins` | Checks the plugins for type errors |

## Troubleshooting

<details>
<summary><b><code>just inject</code> says it can't find Discord</b></summary>

Make sure Phoenix is turned on in Discord and that you've opened it at least once. If it still can't find it, pass the Phoenix folder yourself, for example:

```powershell
target\release\r9inycord-inject.exe --install "%LOCALAPPDATA%\Discord\phoenix-2.0.101321"
```
</details>

<details>
<summary><b>The build fails</b></summary>

Run `rustup update`, check `node --version` is 22.18 or newer, and run `just setup` again. On Windows, make sure Visual Studio Build Tools has **Desktop development with C++** ticked.
</details>

<details>
<summary><b>A plugin doesn't do anything</b></summary>

Check the [plugin status](https://r9inly.github.io/r9inycord/phoenix.html). Many are still **Coming soon**. If it says **Works** and still does nothing, restart Discord, and if that doesn't help, [open an issue](https://github.com/r9inly/r9inycord-phoenix/issues) with your log file attached.
</details>

<details>
<summary><b>Discord won't open after I turned on a plugin</b></summary>

1. Close Discord fully.
2. Go to `%LOCALAPPDATA%\R9inycord 2\settings` and rename `settings.json` to `settings.old.json`. Every plugin goes back to off.
3. Open Discord again. Still stuck? Run `just uninject`.
</details>

<details>
<summary><b>Where's the log file?</b></summary>

`%LOCALAPPDATA%\R9inycord 2\r9inycord.log`. It shows which features couldn't attach to your Discord build, which is the most useful thing to include in a bug report.
</details>

## Disclaimer

Client mods are against Discord's Terms of Service. Use R9inycord 2 for Phoenix at your own risk, and expect a tester build to be rough.

## License

Licensed under the **GNU General Public License v3.0 or later**. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

Not affiliated with or endorsed by Discord.

<div align="center">

<img src="https://raw.githubusercontent.com/darkwinterr/r9inycord-2/main/assets/logo.png" width="120" alt="R9inycord 2">

# R9inycord 2 for Discord Phoenix

**A client mod for Discord Phoenix, Discord's new Rust-based desktop app.**

</div>

> [!WARNING]
> **This is early insider testing.** Discord Phoenix itself is in early access, and this mod is being actively updated. Things can and will break between Discord updates.

## Platforms

| Platform | State |
| --- | --- |
| Windows | Works. Every feature is tested here first. |
| Linux | Partial. Plugins, gateway events and settings pages work. Message hooks, REST, toasts and devtools aren't ported yet. |
| macOS | The loader attaches, but plugins and settings pages aren't ported yet. |

## Install

1. Install Discord Phoenix and open it once.
2. Download **R9inycord2.Phoenix.Installer.exe** from the [latest release](https://github.com/darkwinterr/r9inycord-phoenix/releases/latest).
3. Run it, click **Install R9inycord 2**, and Discord Phoenix restarts by itself.

If you'd rather install from the command line, download `r9inycord-phoenix-windows.zip` instead, extract it, and run `r9inycord-inject.exe --install`.

## Building from source

Requires [Git](https://git-scm.com), [Rust](https://rustup.rs), [just](https://just.systems), [Node.js](https://nodejs.org) 22.18+ and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/darkwinterr/r9inycord-phoenix
cd r9inycord-phoenix
just setup
just build
just inject
```

## Credits

R9inycord 2 for Phoenix is built on [Equicord 2](https://github.com/Equicord/Equicord-2), which is being developed by the Equicord team. Credit for the Phoenix port goes to them. See [NOTICE](NOTICE).

## License

GPL-3.0 or later. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

This project isn't affiliated with or endorsed by Discord.

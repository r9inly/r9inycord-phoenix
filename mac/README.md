# R9inycord 2 for Phoenix: Mac test build

For Macs with Apple Silicon (M1 or newer). This is an early test build: many plugins don't work yet on Mac.

## Easy way: the installer

Download `R9inycord2.Phoenix.Installer.macOS.zip`, unzip it, open the app and press **Install**. If your Mac blocks it, go to System Settings → Privacy & Security → **Open Anyway**.

## By hand

1. Quit Discord Phoenix.
2. Unzip this folder, then in Terminal:

   ```sh
   cd ~/Downloads/r9inycord-phoenix-macos-arm64
   xattr -dr com.apple.quarantine .
   ./r9inycord-inject
   ```

The first run copies `/Applications/Discord Phoenix.app` to `~/Applications/R9inycord 2 Phoenix.app`, signs the copy for this Mac only, and starts it with R9inycord 2 loaded. Later runs reuse the copy, and copy again after Discord Phoenix updates. Your normal Discord Phoenix stays untouched.

Keep this folder where it is: the copy loads `libr9inycord.dylib` from here.

Discord Phoenix installed somewhere else?

```sh
./r9inycord-inject "/path/to/Discord Phoenix.app"
```

Closing Terminal closes Discord. After the first run you can also open **R9inycord 2 Phoenix** from `~/Applications` instead.

macOS may ask again for keychain, camera or microphone access for the copy. Allow it.

## Something broke?

Send these:

- `~/.local/share/r9inycord/r9inycord.log`
- what Terminal printed
- if Discord crashed, the newest `Discord*.ips` from `~/Library/Logs/DiagnosticReports`

To remove it, delete `~/Applications/R9inycord 2 Phoenix.app` and this folder.

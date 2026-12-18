"""Rebrand an Equicord-2 checkout as R9inycord 2.

Changes text a user can see (settings, notifications, injector messages), the data
folder, the loader file name and the repo links. Internal event names
(equicord:send ...), JS type names and settings keys stay, so plugins keep working.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(sys.argv[1])
NAME = "R9inycord 2"
REPO = "r9inly/r9inycord-phoenix"
LOGO = "https://raw.githubusercontent.com/r9inly/r9inycord-2/main/assets/logo.png"

# Lines that compare against text Equicord's servers send back must not change.
SKIP_LINE = re.compile(r"==|!=|starts_with|ends_with|contains\(|strip_prefix|EquicordDevs|Equicord\.")

RUST_STR = re.compile(r'r(#*)"(?:.|\n)*?"\1|"(?:[^"\\]|\\.)*"', re.S)
TS_STR = re.compile(r'"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\'|`(?:[^`\\]|\\.)*`|>[^<>{}\n]*<')
WORD = re.compile(r"(?<![A-Za-z0-9_./:@-])Equicord(?![A-Za-z0-9_/:-])")

FIXED = [
    ("github.com/Equicord/Equicord-2", f"github.com/{REPO}"),
    ('"Equicord/Equicord-2"', f'"{REPO}"'),
    ("https://equicord.org/assets/favicon.png", LOGO),
    ('"equicord.dll"', '"r9inycord.dll"'),
    ('"libequicord.so"', '"libr9inycord.so"'),
    ('"libequicord.dylib"', '"libr9inycord.dylib"'),
    ("Frameworks/libequicord.dylib", "Frameworks/libr9inycord.dylib"),
    ('"equicord.log"', '"r9inycord.log"'),
    ('"Local\\\\Equicord-loader-{}\\0"', '"Local\\\\R9inycord-loader-{}\\0"'),
    ('".local/share/equicord"', '".local/share/r9inycord"'),
    ('.join("equicord")', '.join("r9inycord")'),
    ('"Equicord Phoenix.app"', f'"{NAME} Phoenix.app"'),
    ("assets/equicord.ico", "assets/r9inycord.ico"),
    ("equicord-{kind}-backup-{date}.json", "r9inycord-{kind}-backup-{date}.json"),
    ('"equicord-{kind}-backup-{:04}-{:02}-{:02}.json"', '"r9inycord-{kind}-backup-{:04}-{:02}-{:02}.json"'),
    ("--filename=equicord-{kind}-backup-{date}.json", "--filename=r9inycord-{kind}-backup-{date}.json"),
    ("Library/Application Support/Equicord/settings", "Library/Application Support/R9inycord 2/settings"),
    ('"EquicordToolbox"', '"R9inycordToolbox"'),
    ("plugins.EquicordToolbox", "plugins.R9inycordToolbox"),
    ('name: "Equissant"', 'name: "Croissant"'),
    ('name: "EquicordHelper"', 'name: "R9inycordHelper"'),
    # support commands and debug info
    ('name: "equicord-debug"', 'name: "r9inycord-debug"'),
    ('name: "equicord-plugins"', 'name: "r9inycord-plugins"'),
    ("Equicord: `v${debug?.equicordVersion", "\"R9inycord 2\": `v${debug?.equicordVersion"),
    # the helper's warning is about the upstream project's own unofficial server, so it never applies here
    ("if (warnedUnofficial || settings.store.dismissedUnofficialGuildWarning) return;", "return; // R9inycord 2 has no unofficial server warning"),
    ("The discord.gg/equicord invite and the server behind it do not belong to us. To avoid impersonators, please join our only official server at discord.gg/wKgT9j2xfN.", "This server isn't an official R9inycord 2 server."),
    ('name: "EquiTweaks"', 'name: "R9Tweaks"'),
    ('in EquiTweaks settings', 'in R9Tweaks settings'),
    (" You can find pre-made rules in the #textreplace-rules channel in Vencord's Server", ""),
    ("Vencord's translate plugin but with support for artistic languages!", "Translate messages, with support for artistic languages!"),
    ("A library of themes for Vencord.", "A library of themes for R9inycord 2."),
    ("Adds the R9inycord 2 and Vencord contributor badges.", "Adds contributor badges."),
    ("Vencord's base MessageLogger", "The base MessageLogger"),
    ("(from Vencord Server)", ""),
    ("Open the QuickCSS editor from Equicord.", "Open the QuickCSS editor from R9inycord 2."),
    ("You're running the latest version of Equicord.", "You're running the latest version of R9inycord 2."),
    ('"Vencord Buttons"', '"R9inycord 2 Buttons"'),
    ('"[Equicord: {}]"', '"[R9inycord 2: {}]"'),
    ('chip(g, "Modified Vencord")', 'chip(g, "Modified")'),
    ("This Badge is a special perk for R9inycord 2 (Not Vencord) Donors", "This badge is a special perk for donors"),
    ("This Badge is a special perk for Vencord Donors", "This badge is a special perk for donors"),
    ("Please consider supporting the development of Vencord by becoming a donor. It would mean a lot!!", "Please consider supporting the development of R9inycord 2. It would mean a lot!"),
    ("All Vencord users can see your badge! You can manage your perks by messaging @vending.machine.", "Thank you for supporting R9inycord 2!"),
]



# Folder and crate names, so nothing in the file tree says Equicord.
RENAME = [
    ("crates/equicord-loader", "crates/r9inycord-loader"),
    ("crates/equicord-inject", "crates/r9inycord-inject"),
    ("tools/equicord-devkit", "tools/r9inycord-devkit"),
    ("plugins/equissant", "plugins/croissant"),
    ("plugins/equicordHelper", "plugins/r9inycordHelper"),
    ("plugins/equiTweaks", "plugins/r9Tweaks"),
]
# Upstream's own docs and tools that R9inycord 2 doesn't ship.
REMOVE = [
    "docs", "tools/equicord-images", "CONTRIBUTING.md", "AGENTS.md", "CLAUDE.md", "GEMINI.md",
    "PRIVACY_POLICY.md", "CODE_OF_CONDUCT.md", "scripts/macos-README.md", "scripts/linux-crash-backtrace.md",
    "SECURITY.md", "scripts/smoke-macos.sh", "scripts/build-macos.sh", "scripts/check-linux-loader.sh", "tools/r9inycord-devkit/README.md",
]
TOKENS = [
    ("equicord-loader", "r9inycord-loader"), ("equicord_loader", "r9inycord_loader"),
    ("equicord-inject", "r9inycord-inject"), ("equicord_inject", "r9inycord_inject"),
    ("equicord-devkit", "r9inycord-devkit"), ("equicord_devkit", "r9inycord_devkit"),
    ('repository = "https://github.com/Equicord/Equicord-2"', 'repository = "https://github.com/r9inly/r9inycord-phoenix"'),
    ('"name": "equicord-plugins"', '"name": "r9inycord-plugins"'),
]
TEXT = {".rs", ".toml", ".ts", ".tsx", ".js", ".mjs", ".json", ".md", ".sh", ".yml", ".yaml", ".lock", ""}


def restructure(root: pathlib.Path) -> int:
    import shutil
    n = 0
    for old, new in RENAME:
        if (root / old).exists() and not (root / new).exists():
            (root / new).parent.mkdir(parents=True, exist_ok=True)
            (root / old).rename(root / new); n += 1
    for rel in REMOVE:
        p = root / rel
        if p.is_dir():
            shutil.rmtree(p); n += 1
        elif p.exists():
            p.unlink(); n += 1
    for f in root.rglob("*"):
        if not f.is_file() or any(x in f.parts for x in (".git", "target", "node_modules", "dist")):
            continue
        if f.name == "rebrand.py" or (f.suffix not in TEXT and f.name not in ("justfile",)):
            continue
        try:
            s = f.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        o = s
        for a, b in TOKENS:
            o = o.replace(a, b)
        if o != s:
            f.write_text(o, encoding="utf-8"); n += 1
    return n


def fix_literal(text: str) -> str:
    return WORD.sub(NAME, text)


def process(path: pathlib.Path, pattern: re.Pattern) -> bool:
    src = path.read_text(encoding="utf-8")
    out = src.replace("'\"'", "\x00QUOTE\x00")
    for a, b in FIXED:
        out = out.replace(a, b)
    lines = out.split("\n")
    # mask lines we must not touch, run the literal pass, then restore them
    keep = {i: l for i, l in enumerate(lines) if SKIP_LINE.search(l) and "Equicord" in l}
    marker = "\x00KEEP{}\x00"
    for i in keep:
        lines[i] = marker.format(i)
    body = pattern.sub(lambda m: fix_literal(m.group(0)), "\n".join(lines))
    for i, l in keep.items():
        body = body.replace(marker.format(i), l, 1)
    for a, b in FIXED:
        body = body.replace(a, b)
    body = body.replace("\x00QUOTE\x00", "'\"'")
    if body != src:
        path.write_text(body, encoding="utf-8")
        return True
    return False


changed = restructure(ROOT)
for path in (ROOT / "crates").rglob("*.rs"):
    if "tests" in path.parts or path.name in ("tests.rs", "simulator.rs"):
        continue
    changed += process(path, RUST_STR)
for path in (ROOT / "plugins").rglob("*"):
    if path.suffix in {".ts", ".tsx"} and "node_modules" not in path.parts and "dist" not in path.parts:
        changed += process(path, TS_STR)
cargo = ROOT / "crates" / "r9inycord-loader" / "Cargo.toml"
text = cargo.read_text()
if 'name = "equicord"' in text:
    cargo.write_text(text.replace('name = "equicord"', 'name = "r9inycord"'))
    changed += 1
# The QuickCSS editor is a small web page: rename its visible text too.
for path in (ROOT / "plugins" / "quick-css").glob("*"):
    if path.suffix in {".html", ".js"}:
        s = path.read_text(encoding="utf-8")
        o = WORD.sub(NAME, s)
        if o != s:
            path.write_text(o, encoding="utf-8")
            changed += 1
print("files changed:", changed)

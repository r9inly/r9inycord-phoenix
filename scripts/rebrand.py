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
REPO = "darkwinterr/r9inycord-phoenix"
LOGO = "https://raw.githubusercontent.com/darkwinterr/r9inycord-2/main/assets/logo.png"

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
]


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
    body = body.replace("\x00QUOTE\x00", "'\"'")
    if body != src:
        path.write_text(body, encoding="utf-8")
        return True
    return False


changed = 0
for path in (ROOT / "crates").rglob("*.rs"):
    if "tests" in path.parts or path.name in ("tests.rs", "simulator.rs"):
        continue
    changed += process(path, RUST_STR)
for path in (ROOT / "plugins").rglob("*"):
    if path.suffix in {".ts", ".tsx"} and "node_modules" not in path.parts and "dist" not in path.parts:
        changed += process(path, TS_STR)
cargo = ROOT / "crates" / "equicord-loader" / "Cargo.toml"
text = cargo.read_text()
if 'name = "equicord"' in text:
    cargo.write_text(text.replace('name = "equicord"', 'name = "r9inycord"'))
    changed += 1
print("files changed:", changed)

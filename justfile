# Task runner: https://just.systems
# `just` lists the recipes.

set windows-shell := ["powershell.exe", "-NoLogo", "-Command"]

# List the recipes
default:
    @just --list --unsorted

# Install the plugin toolchain (run once, and after plugins/pnpm-lock.yaml changes)
setup:
    pnpm --dir plugins install --frozen-lockfile

# Bundle the plugins into dist/plugins (the loader build embeds them)
bundle:
    pnpm --dir plugins run bundle

# Type-check the plugins
check-plugins:
    pnpm --dir plugins run check

# Bundle the plugins, then build the injector and the loader in release mode
build: bundle
    cargo build --release

# Bundle the plugins, then build the injector and the loader in debug mode
build-dev: bundle
    cargo build

# Start Discord Phoenix once with the loader from the last release build (Linux: pass the Discord binary. macOS: pass nothing, or the .app)
[unix]
[positional-arguments]
launch *args:
    target/release/r9inycord-inject "$@"

# Start Discord Phoenix once with the loader from the last release build
[windows]
launch:
    target\release\r9inycord-inject.exe

# Build, then launch
[unix]
[positional-arguments]
build-launch *args: build
    target/release/r9inycord-inject "$@"

# Build, then launch
[windows]
build-launch: build
    target\release\r9inycord-inject.exe

# Same as build-launch, with a debug build
[unix]
[positional-arguments]
dev *args: build-dev
    cargo run -p r9inycord-inject -- "$@"

# Same as build-launch, with a debug build
[windows]
dev: build-dev
    cargo run -p r9inycord-inject

# Install the loader from the last release build into Discord Phoenix (Windows)
[windows]
inject:
    {{ if path_exists(justfile_directory() / "target/release/r9inycord-inject.exe") == "true" { "" } else { error("No release build. Run just build-inject") } }}target\release\r9inycord-inject.exe --install

# Build, then inject (Windows)
[windows]
build-inject: build
    target\release\r9inycord-inject.exe --install

# Remove the installed loader (Windows)
[windows]
uninject:
    cargo run --release -p r9inycord-inject -- --uninstall

# Run r9inycord-devkit, a separate workspace. Pass the Discord binary
[unix]
[positional-arguments]
devkit binary:
    cargo run --release --manifest-path tools/r9inycord-devkit/Cargo.toml -- "$1"

# Run r9inycord-devkit, a separate workspace. Pass the Discord binary
[windows]
devkit binary:
    cargo run --release --manifest-path tools/r9inycord-devkit/Cargo.toml -- "{{ binary }}"

# Run clippy
lint: bundle
    cargo clippy --workspace --all-targets -- -D warnings

# Run clippy and apply its fixes
lint-fix: bundle
    cargo clippy --workspace --all-targets --fix --allow-dirty --allow-staged

# Format the code
fmt:
    cargo fmt --all

# Check the formatting
fmt-check:
    cargo fmt --all --check

# Format check, plugin type-check, clippy and cargo test
test: fmt-check check-plugins lint
    cargo test --workspace

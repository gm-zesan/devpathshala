---
id: "laravel-rust-target-folder-disk-space"
slug: "laravel-rust-target-folder-disk-space"
locale: "en"
translation_key: "laravel-rust-target-folder-disk-space"
title_bn: "Laravel Rust-এ target ফোল্ডার 10 GB নিচ্ছে? Cargo বিল্ড ক্যাশ ও ডিস্ক স্পেস কমানোর উপায়"
title_en: "Shrinking Your Laravel Rust Target Folder and Cargo Build Cache"
summary_bn: "Laravel Rust (v0.7.0)-এ শেয়ার্ড build-dir ক্যাশ, debug = line-tables-only প্রোফাইল টিউনিং, এবং cargo clean --workspace বনাম cargo clean-এর পার্থক্য জেনে গিগাবাইট ডিস্ক স্পেস বাঁচাও।"
summary_en: "Reclaim gigabytes of disk space in Laravel Rust (v0.7.0) using the shared Cargo build-dir cache, line-tables-only dev profiles, and safe cleanup with cargo clean --workspace."
content_type: "guide"
track: "laravel-rust"
category: "tooling"
tags: ["cargo", "disk-space", "tooling", "development", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 6
prerequisites: ["getting-started-with-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Development & Build Artifacts"
    url: "https://laravel.com/rust/docs/development"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/development.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/development.md"
    kind: "github"
---

## What You'll Learn

- Why Rust's `target/` artifacts grow to gigabytes compared to PHP's 50-150 MB `vendor/` folder.
- How Laravel Rust v0.7.0's shared `build-dir = "{cargo-cache-home}/build/laravel-rust"` avoids duplicating compiled crates across projects.
- Shrinking dev build disk usage and link times with `debug = "line-tables-only"` and dependency `debug = false`.
- Knowing when to run `cargo clean --workspace` vs `cargo clean --release` vs bare `cargo clean`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Rust Disk Usage)

| Aspect | Laravel PHP (`vendor/`) | Laravel Rust (`target/` & Cargo cache) |
| --- | --- | --- |
| Typical size | 60 MB - 150 MB per project | 2 GB - 10 GB (with debug symbols + incremental builds) |
| Multi-project duplication | Separate `vendor/` per app | Shared `build-dir` across all Laravel Rust apps |
| Clean command | `rm -rf vendor && composer install` | `cargo clean --workspace` or `cargo clean --release` |
| Debug symbol weight | None (interpreted) | Full DWARF symbols take the majority of disk space |

```mermaid
flowchart TD
    A["3 Laravel Rust Projects on Laptop"] --> B[".cargo/config.toml build-dir"]
    B --> C["~/.cargo/build/laravel-rust (Shared Deps Cache)"]
    C --> D["cargo clean --workspace -> Cleans ONLY current app"]
    C --> E["cargo clean (no flags) -> Wipes ALL shared deps!"]
```

## Step-by-Step Implementation

### 1. Verify the Shared Build Cache (`.cargo/config.toml`)

New Laravel Rust apps point `build-dir` at a shared Cargo cache so multiple apps (such as DeshCourier's core API, admin portal, and webhook worker) reuse compiled dependencies:

```toml
# .cargo/config.toml
[build]
build-dir = "{cargo-cache-home}/build/laravel-rust"
```

This prevents each project from storing its own 5-8 GB copy of the same compiled crates.

### 2. Trim Debug Symbols in Dev Builds (`Cargo.toml`)

Full DWARF debug symbols for third-party crates consume most of the disk space. Configuring line tables only for your crate and disabling debug info for dependencies keeps stack traces readable while drastically shrinking artifacts:

```toml
# Cargo.toml
[profile.dev]
debug = "line-tables-only"

[profile.dev.package."*"]
debug = false
```

### 3. Safe Cleanup Commands

Always preview with `--dry-run` before deleting artifacts:

```bash
# Preview what would be removed without deleting anything
cargo clean --dry-run

# Clean ONLY the current project's artifacts (keeps shared dependency cache)
cargo clean --workspace

# Remove only release build artifacts after testing a production build
cargo clean --release
```

## When to Use It, When Not To

| Command | When to Run | What It Removes |
| --- | --- | --- |
| `cargo clean --dry-run` | Before any cleanup | Nothing; prints reclaimable disk space |
| `cargo clean --workspace` | Resetting one project's build | Only current workspace; preserves shared deps |
| `cargo clean --release` | After local release builds | Only release artifacts |
| `cargo clean` (no flags) | Only when wiping the full shared cache | Compiled deps for every Laravel Rust app on your machine |

## Common Mistakes & Production Gotchas

> [!WARNING]
> Because `.cargo/config.toml` points `build-dir` at `~/.cargo/build/laravel-rust`, running `cargo clean` with no flags deletes the shared build cache for every Laravel Rust application on your machine, forcing a full recompile. Use `cargo clean --workspace` to clean only your current project.

- **Syncing `target/` to cloud drives:** Exclude `target/` from iCloud, Dropbox, or Time Machine backups so you do not upload gigabytes of rebuildable artifacts.
- **Stale caches across Rust toolchain upgrades:** After upgrading `rustc`, run `cargo clean --dry-run` periodically to spot obsolete artifacts.

## Try It Yourself (Mini Challenge)

In your local Laravel Rust project:
1. Inspect `.cargo/config.toml` and `Cargo.toml` to confirm `build-dir` and `debug = "line-tables-only"` are active.
2. Run `cargo clean --dry-run` to see how much space is currently reclaimable.

## Next Steps

- Build a complete real-world app in Laravel Rust: [Build an Uptime Monitor with Laravel Rust](/laravel-rust/build-an-uptime-monitor-with-laravel-rust)
- Migrate an existing PHP app route by route: [Migrating a Laravel PHP App to Laravel Rust](/laravel-rust/migrating-a-laravel-php-app-to-laravel-rust)

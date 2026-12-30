---
id: "console-commands-in-laravel-rust"
slug: "console-commands-in-laravel-rust"
locale: "en"
translation_key: "console-commands-in-laravel-rust"
title_bn: "Laravel Rust-এ কনসোল কমান্ড: #[command], clap আর্গুমেন্ট, আইসোলেটেবল ও Console আউটপুট"
title_en: "Console Commands in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[command] ফাংশন ও clap::Parser স্ট্রাক্ট দিয়ে কাস্টম Artisan-ধাঁচের CLI কমান্ড, আর্গুমেন্ট/অপশন, এক্সিট কোড এবং isolatable লক তৈরি শেখো।"
summary_en: "Write custom Artisan-style CLI commands in Laravel Rust (v0.7.0) using #[command] functions, clap::Parser structs, typed arguments/options, exit codes, and isolatable locks."
content_type: "guide"
track: "laravel-rust"
category: "cli"
tags: ["console", "cli", "commands", "clap", "artisan", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["laravel-rust-cli-cheat-sheet", "typed-models-for-eloquent-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Console"
    url: "https://laravel.com/rust/docs/console"
    kind: "official-docs"
---

## What You Will Learn

- Writing custom CLI commands with `#[command("cod:settle")]` and automatic `--help` output generated from `///` doc comments.
- Parsing typed arguments and flags via `#[arg(long)]`, `Vec<i64>`, `default_value_t`, and `clap::Parser` structs.
- Printing formatted output with `&mut Console`, returning exit codes (`laravel::Result<u8>`), and preventing concurrent runs with `isolatable`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP (Artisan) | Laravel Rust (v0.7.0 `laravel::console`) |
|---|---|---|
| Define command | `Command` class + `$signature` string | `#[command("cod:settle")]` async fn or `#[derive(clap::Parser)]` |
| Help text | `$description` + `: desc` in signature | Standard Rust `///` doc comments |
| Exit code | `return self::FAILURE;` | `laravel::Result<u8>` (`Ok(0)` / `Ok(1)`) |
| Overlap lock | `implements Isolatable` | `#[command("cod:settle", isolatable)]` |
| Run command | `php artisan cod:settle 42 --force` | `laravel cod:settle 42 --force` |

## Command Execution Flow

```mermaid
flowchart LR
    A["laravel cod:settle 42 --force"] --> B["Boot App (same config and services)"]
    B --> C["clap parses and validates arguments"]
    C --> D{"isolatable lock acquired?"}
    D -->|"Yes"| E["Run handler + &mut Console output"]
    D -->|"No"| F["Skip / exit on lock conflict"]
```

## When to Use Each Pattern

| Pattern | When to Use | When to Avoid |
|---|---|---|
| `#[command("...")]` function | 90% of custom CLI commands like backfills, COD reconciliation, hub reports | Commands needing complex `clap` subcommands |
| `#[derive(clap::Parser)]` struct | Multi-option admin CLI tools sharing flags | Simple 1-2 argument commands |
| `isolatable` | Payout or migration commands that must never overlap across servers | Read-only status commands |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Writing an Isolatable COD Settlement Command

```rust
use laravel::console::{Console, command};
use laravel::model::update;

use crate::models::CodSettlement;

/// Settle a pending merchant COD payout.
#[command("cod:settle", isolatable)]
pub async fn settle_cod(
    /// The COD settlement ID to process.
    id: i64,
    /// Force re-processing even if already marked paid.
    #[arg(short, long)]
    force: bool,
    console: &mut Console,
) -> laravel::Result<u8> {
    let mut settlement = CodSettlement::find_or_fail(id).await?;

    if settlement.paid_at.is_some() && !force {
        console.error(format!("Settlement {id} is already paid."));
        return Ok(1);
    }

    update!(settlement { paid_at: laravel::now() }).await?;
    console.success(format!("Settlement {id} marked as paid."));
    Ok(0)
}
```

Run it from the terminal:

```shell
laravel cod:settle 42 --force
laravel help cod:settle
```

## Production Gotchas & Debugging

- **Undeclared command module:** Declare your command module in `src/console/mod.rs` and `src/lib.rs`, or `laravel list` won't see it.
- **`isolated_for` rename (v0.6+):** Use `isolated_for` instead of the removed `isolation_lock_expires_at`.
- **Service injection:** Commands accept `Inject<T>` parameters just like HTTP handlers.

## Mini Challenge

Write `#[command("parcels:flag-overdue")]` for DeshCourier accepting `--days` (`default_value_t = 7`) that counts pending parcels older than `days` and prints a summary with `console.info()`.

## Next Steps

- Roll out new features safely with feature flags: [Feature Flags in Laravel Rust](/laravel-rust/feature-flags-in-laravel-rust)
- Run commands on a cron schedule: [Task Scheduling in Laravel Rust](/laravel-rust/task-scheduling-in-laravel-rust)

---
id: "laravel-rust-cli-cheat-sheet"
slug: "laravel-rust-cli-cheat-sheet"
locale: "en"
translation_key: "laravel-rust-cli-cheat-sheet"
title_bn: "Laravel Rust CLI চিট শিট: php artisan থেকে laravel CLI ও Cargo"
title_en: "Laravel Rust CLI Cheat Sheet: From php artisan to the laravel CLI"
summary_bn: "প্রতিদিনের প্রতিটি php artisan কমান্ডের বিপরীতে Laravel Rust (v0.7.0)-এর laravel CLI, cargo test/fmt/clippy, প্রোডাকশন বাইনারি কমান্ড এবং কাস্টম #[command] লেখার সম্পূর্ণ বাংলা রেফারেন্স।"
summary_en: "A complete reference mapping everyday php artisan commands to Laravel Rust (v0.7.0)'s laravel CLI, cargo test/fmt/clippy, production binary commands, and custom #[command] writing."
content_type: "cli-reference"
track: "laravel-rust"
category: "cli"
tags: ["cli", "artisan", "cargo", "cheat-sheet", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 8
prerequisites: ["getting-started-with-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Console"
    url: "https://laravel.com/rust/docs/console"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Development"
    url: "https://laravel.com/rust/docs/development"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Installation"
    url: "https://laravel.com/rust/docs/installation"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Migrations"
    url: "https://laravel.com/rust/docs/migrations"
    kind: "official-docs"
---

# Laravel Rust CLI Cheat Sheet: From `php artisan` to the `laravel` CLI and Cargo

In Laravel PHP, we do everything using `php artisan`. In Laravel Rust, this responsibility is cleanly divided into four areas:
- **Local app commands:** `laravel <command>` (e.g., `laravel migrate`, `laravel queue:work`)
- **CI or non-CLI environments:** `cargo run -- <command>`
- **Production servers:** Running the compiled binary directly (`./desh-courier migrate --force`)
- **Testing, formatting, and linting:** `cargo test`, `cargo fmt`, `cargo clippy --all-targets`

## What You Will Learn

- Every `artisan` -> `laravel` CLI mapping for setup, local dev, database, queue, scheduler, testing, and production
- Which `artisan` commands are absent in Laravel Rust (`migrate:rollback`, `make:model`) and why
- Creating DeshCourier's custom CLI commands using `#[command]` and `clap` attributes in `src/console/`

## Where to Run Which Command

```mermaid
flowchart TD
    CMD["You want to run an app command (e.g. migrate or route:list)"]
    CMD -->|Local dev machine| LOC["laravel migrate"]
    CMD -->|CI / Docker without laravel CLI| CI["cargo run -- migrate"]
    CMD -->|Production Linux server| PROD["./desh-courier migrate --force"]
    CMD -->|Test / Lint / Format| CRG["cargo test / cargo fmt / cargo clippy --all-targets"]
```

## Direct Comparison (Laravel PHP Artisan vs. Laravel Rust CLI)

### 1. Setup and Local Development

| Laravel PHP | Laravel Rust (v0.7.0) | Notes |
| --- | --- | --- |
| `laravel new desh-courier` | `laravel new desh-courier --rust` | Prompts interactively if `--rust` is omitted |
| `php artisan --version` | `laravel --version` | Must start with `Laravel CLI` |
| `php artisan key:generate` | `laravel key:generate` | Key is pre-set in new apps |
| `composer run dev` | `laravel dev` | Runs server + queue worker + Vite Plus together |
| `php artisan serve` | `laravel serve` | Runs HTTP server only |
| `php artisan list` | `laravel list` | List all commands |
| `php artisan help route:list` | `laravel help route:list` | Help for a specific command |
| `php artisan route:list` | `laravel route:list --handler=parcels -v` | Supports `-v`, `--path=`, `--handler=`, `--json` |
| `php artisan reverb:start` | `laravel reverb:start` | WebSocket server (when `reverb` feature is enabled) |

### 2. Database, Queue, and Scheduler

| Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- |
| `php artisan make:migration create_hubs_table` | `laravel make:migration create_hubs_table` |
| `php artisan migrate` | `laravel migrate` (`--database reporting`) |
| `php artisan migrate:status` | `laravel migrate:status` |
| `php artisan migrate:fresh --seed` | `laravel migrate:fresh --seed` |
| `php artisan db:seed --class=HubSeeder` | `laravel db:seed hubs` |
| `php artisan schema:dump --prune` | `laravel schema:dump --prune` |
| `php artisan queue:work --queue=high,default` | `laravel queue:work --queue=high,default --concurrency=8` |
| `php artisan queue:failed / retry all` | `laravel queue:failed` / `laravel queue:retry all` |
| `php artisan queue:forget / flush --hours=48` | `laravel queue:forget {id}` / `laravel queue:flush --hours=48` |
| `php artisan queue:pause / continue` | `laravel queue:pause emails` / `laravel queue:continue emails` |
| `php artisan schedule:work / list` | `laravel schedule:work` / `laravel schedule:list` |

### 3. Testing, Code Quality, and Production

| Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- |
| `php artisan test --filter=parcels` | `cargo test parcels` |
| `vendor/bin/pint` | `cargo fmt` |
| `vendor/bin/phpstan` | `cargo clippy --all-targets` |
| Frontend typecheck and lint | `npm run types:check` & `npm run check` (`check:fix`) |
| `composer install --no-dev` | `npm run build && cargo build --release` |

```php
// Laravel PHP - app/Console/Commands/FlagOverdueParcels.php
protected $signature = 'parcels:flag-overdue {--hours=48}';
public function handle(): int {
    $this->info("Flagged overdue parcels.");
    return self::SUCCESS;
}
```

```rust
// Laravel Rust (v0.7.0) - src/console/flag_overdue_parcels.rs
use laravel::console::{Console, command};

/// Flag parcels that have been stuck for more than 48 hours.
#[command("parcels:flag-overdue")]
pub async fn flag_overdue_parcels(
    /// Hours elapsed before a parcel is considered overdue.
    #[arg(long, default_value_t = 48)]
    hours: i64,
    console: &mut Console,
) -> laravel::Result<()> {
    // Query and update overdue parcels here...
    console.success(format!("{hours} ঘণ্টার বেশি আটকে থাকা পার্সেল ফ্ল্যাগ করা হয়েছে।"));
    Ok(())
}
```

## When to Use, When Not to Use

| Command | When to Use | When to Avoid |
| --- | --- | --- |
| `laravel queue:work --concurrency=8` | Running I/O-heavy jobs (SMS, email, webhooks) concurrently in a single process | Passing unnecessarily high concurrency to CPU-heavy tasks like video encoding |
| `cargo clean --workspace` | Cleaning build artifacts for the current project only | When you want to clear the entire shared cache |
| `cargo clean` (without flags) | Clearing old toolchain cache after `rustup update` | During regular development (it wipes the cache for all Laravel Rust apps!) |

## Step-by-Step Implementation: Custom DeshCourier Command

Writing any async function in the `src/console/` folder using the `#[command]` attribute allows Laravel to automatically discover it. The function doc comments (`///`) become the command description, and every parameter is parsed type-safely via `clap`!

```bash
laravel parcels:flag-overdue --hours=72
laravel parcels:flag-overdue --help
```

> [!NOTE]
> **Which ones didn't come from PHP?**
> - **No `migrate:rollback`:** Migrations are forward-only.
> - **No `make:model` / `make:controller`:** As of the official docs, `laravel make:migration` is the only `make:` command available. Create models, handlers, jobs, and commands as standard Rust files.
> - **v0.6.0 Breaking Note:** In custom isolatable commands, the lock expiry method name changed from `isolation_lock_expires_at` to **`isolated_for`**.

## Production Gotchas and Debugging

1. **`laravel: command not found` in CI pipeline:**
   - **Cause:** `~/.laravel/bin` is not installed in the GitHub Actions or Docker image.
   - **Solution:** Run `cargo run -- route:list` or `cargo run -- migrate --force` without the `laravel` CLI in CI environments.

2. **`laravel --version` displays `Laravel Installer 5.x`:**
   - **Cause:** An old Composer installer or Herd is placed earlier in your PATH.
   - **Solution:** Move `~/.laravel/bin` to the top of your PATH so that it prints `Laravel CLI`.

3. **Want to run a single process separately in `laravel dev`?:**
   - **Solution:** You can run `npm run dev:server`, `npm run dev:queue`, or `npm run dev:vite` in separate terminal windows.

## Try It Yourself

In `src/console/hub_summary.rs`, write a command named `hubs:summary` that takes an optional `--zone` (`Option<String>`) flag and prints a summary of DeshCourier hubs using `console.info(...)`. Then run `laravel hubs:summary --help` to inspect the output.

<details>
<summary>View solution hint</summary>

```rust
use laravel::console::{Console, command};

/// Display daily summary of DeshCourier hubs.
#[command("hubs:summary")]
pub async fn hub_summary(
    /// Name of a specific zone (e.g. dhaka).
    #[arg(long)]
    zone: Option<String>,
    console: &mut Console,
) -> laravel::Result<()> {
    let label = zone.as_deref().unwrap_or("সব জোন");
    console.info(format!("{label}-এর হাব সারসংক্ষেপ তৈরি হচ্ছে..."));
    Ok(())
}
```

</details>

## Next Steps

That completes the 7 core foundation guides for Batch 1! Now, to quickly solve real-world problems, check out our 16 verified Quick Tips, starting with: [Verify the correct laravel CLI](/content/quick-tip/tip-which-laravel.md).

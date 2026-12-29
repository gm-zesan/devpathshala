---
id: "getting-started-with-laravel-rust"
slug: "getting-started-with-laravel-rust"
locale: "en"
translation_key: "getting-started-with-laravel-rust"
title_bn: "Laravel Rust দিয়ে শুরু: ইনস্টলেশন থেকে প্রথম DeshCourier অ্যাপ"
title_en: "Getting Started with Laravel Rust: Install and Build Your First App"
summary_bn: "Laravel PHP ডেভেলপারদের জন্য Laravel Rust (v0.7.0) ইনস্টলেশন, নতুন laravel CLI সেটআপ, PostgreSQL বা SQLite কানেকশন এবং প্রথম DeshCourier প্রজেক্ট চালানোর সম্পূর্ণ বাংলা গাইড।"
summary_en: "A complete guide for Laravel PHP developers on installing Laravel Rust (v0.7.0), setting up the new laravel CLI, configuring PostgreSQL or SQLite connections, and running your first DeshCourier project."
content_type: "start-here"
track: "laravel-rust"
category: "getting-started"
tags: ["getting-started", "installation", "cli", "laravel-rust", "php-to-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 7
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Installation"
    url: "https://laravel.com/rust/docs/installation"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Development"
    url: "https://laravel.com/rust/docs/development"
    kind: "official-docs"
  - label: "laravel/rust v0.7.0 Release"
    url: "https://github.com/laravel/rust/releases/tag/v0.7.0"
    kind: "release-notes"
  - label: "laravel-rust on crates.io"
    url: "https://crates.io/crates/laravel-rust"
    kind: "registry"
---

# Getting Started with Laravel Rust: Install and Build Your First App

If you have built production applications with Laravel PHP before, 80% of the Laravel Rust workflow will feel completely familiar. You still have a `.env` file, projects are created using `laravel new`, migrations are present, and a single command runs your entire stack during development. The only difference is under the hood: instead of PHP-FPM, you have a compiled Rust binary powered by **Axum + Tokio**, and `php artisan` has been replaced by the new unified `laravel` CLI.

> [!NOTE]
> Every command and API in this guide has been verified against **Laravel Rust v0.7.0** (released December 27, 2026) and the official `laravel.com/rust/docs`. Laravel Rust is currently in pre-1.0 beta, so building projects requires **Rust 1.99 or later**.

## What You Will Learn

- Installing Rust 1.99+, Node.js LTS, Git, and the new `laravel` CLI properly, plus resolving PATH conflicts
- Scaffolding our real-world **DeshCourier** (parcel and COD tracking) app using `laravel new desh-courier --rust`
- Setting up PostgreSQL or SQLite (`?mode=rwc`), running your first migration, and executing `laravel dev`
- Understanding Cargo shared build cache to save disk space and building for production releases

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) | Key Difference |
| --- | --- | --- | --- |
| Runtime & Packages | PHP 8.3+ & Composer | Rust 1.99+ (`rustup`) & Cargo | Compiles directly into native binaries |
| New Project | `laravel new desh-courier` | `laravel new desh-courier --rust` | Choose Rust or PHP using the same CLI |
| Root Namespace / Import | `App\Models\Parcel` | `app::models::Parcel` | The library crate is always `app`, regardless of folder name |
| Local Dev Server | `composer run dev` | `laravel dev` | Server, queue worker, and Vite Plus run together |
| Running Migrations | `php artisan migrate` | `laravel migrate` | Compiled forward-only migrations |
| Production Build | `composer install --no-dev` | `npm run build && cargo run --release` | Runs as a single binary without PHP or Cargo on the server |

```php
// Laravel PHP - routes/web.php
use Illuminate\Support\Facades\Route;

Route::get('/health-info', function () {
    return ['service' => 'DeshCourier', 'status' => 'ok'];
});
```

```rust
// Laravel Rust (v0.7.0) - src/routes/web.rs
use laravel::prelude::*;
use serde_json::json;

pub fn routes(route: &mut Router) {
    route.get("/health-info", async || {
        Json(json!({ "service": "DeshCourier", "status": "ok" }))
    });
}
```

## How `laravel dev` Works Under the Hood

In local development, `laravel dev` runs three processes simultaneously and automatically rebuilds and refreshes the browser whenever you save a file.

```mermaid
flowchart LR
    DEV["laravel dev"] --> SRV["Rust HTTP Server (127.0.0.1:8000)"]
    DEV --> QUEUE["Queue Worker (Async Tokio)"]
    DEV --> VITE["Vite Plus (Frontend HMR)"]
    SRC["Save src/ or .env"] -->|Auto rebuild + restart| SRV
    SRC -->|Auto restart| QUEUE
    RES["Edit resources/"] -->|Instant HMR| VITE
```

## When to Use and When Not to Use

| Scenario | Choose Laravel PHP | Choose Laravel Rust |
| --- | --- | --- |
| Fast MVP & huge ecosystem (Filament, Spatie packages) | Best choice | Ecosystem is still small and in beta |
| High-concurrency webhooks, parcel tracking API, low-RAM servers | Higher memory usage without Octane | Handles thousands of concurrent requests on few threads |
| Compile-time type safety & zero null bugs | Partially achievable via PHPStan | Compiler catches bugs for you |
| Team does not know Rust & deadline is 1 week | Safe choice | Must allow time for the learning curve |

## Step-by-Step Implementation

### Step 1: Install Rust, Node.js, and Git

To run Laravel Rust, your machine must have **Rust 1.99+**, **Node.js LTS** (for Vite frontend builds), and **Git**.

```bash
# Install Rust using rustup on macOS / Linux
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Update Rust if you already have it installed
rustup update
rustc --version
```

If you are on Windows, download the official installer from [rustup.rs](https://rustup.rs).

### Step 2: Install and Verify the New Laravel CLI

```bash
# macOS / Linux
curl -fsSL https://laravel.com/install.sh | sh
```

On Windows PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -c "irm https://laravel.com/install.ps1 | iex"
```

The installer places the binary in the `~/.laravel/bin` directory. Open a new terminal and verify that the correct `laravel` binary is running:

```bash
laravel --version
# Output must start with "Laravel CLI ..."
```

> [!WARNING]
> If you have **Laravel Herd** or an older Composer-based `laravel/installer` on your machine, your terminal might execute the wrong `laravel` command. Run `which -a laravel` (macOS/Linux) or `Get-Command laravel -All` (Windows) to check, and place `~/.laravel/bin` ahead of the others in your shell profile (`~/.zshrc` or `~/.bashrc`).

### Step 3: Create the DeshCourier App

```bash
laravel new desh-courier --rust
cd desh-courier
```

You can also run `laravel new desh-courier` without `--rust`, and the CLI will prompt you interactively to choose a language.

> [!TIP]
> Even though your project folder is named `desh-courier`, your app's Rust library name is always `app`. Therefore, when importing from tests or external files, use `app::models::Parcel` (while standard `crate::models::Parcel` works inside the library itself).

### Step 4: Database Setup and Migrations

Configure PostgreSQL (best for production) or SQLite (for fast local testing) in your `.env` file.

```ini
# Option 1: PostgreSQL
DB_CONNECTION=postgres
DATABASE_URL=postgres://postgres@127.0.0.1/desh_courier

# Option 2: SQLite (?mode=rwc creates the file if it does not exist)
DB_CONNECTION=sqlite
DATABASE_URL=sqlite://storage/app/desh_courier.sqlite?mode=rwc
```

Then run migrations:

```bash
laravel migrate
```

If the database does not exist yet in PostgreSQL or MySQL, `laravel migrate` will ask for permission to create it (passing `--force` in scripts will create it without asking).

### Step 5: Start Local Development and Health Check

```bash
laravel dev
```

Now open `http://127.0.0.1:8000` in your browser, and your DeshCourier app is live! For production monitoring or load balancers, you can add a built-in health check route in `src/app.rs`:

```rust
// src/app.rs
Application::configure()
    .with_routing(|routing, _| {
        routing
            .web(routes::web::routes)
            .api(routes::api::routes)
            .health("/up");
    })
```

Before deploying to production, ensure `APP_ENV=production` and `APP_DEBUG=false` are set in `.env`, then run these two commands:

```bash
npm run build
cargo run --release
```

## Production Gotchas and Debugging

1. **The `--rust` flag is not working with `laravel new` or throws an `Unknown option` error:**
   - **Cause:** An older `laravel` binary from Composer or Herd is running.
   - **Solution:** Check paths with `which -a laravel`. If you do not need the older Composer installer, run `composer global remove laravel/installer` and put `~/.laravel/bin` earlier in your PATH.

2. **All projects build slowly after running `cargo clean`:**
   - **Cause:** New Laravel Rust projects use a shared build cache (`~/.cargo/build/laravel-rust`) defined in `.cargo/config.toml`. Running plain `cargo clean` wipes the cache for *all* Laravel Rust apps on the machine.
   - **Solution:** Use `cargo clean --workspace` to clean only the current project, or `cargo clean --dry-run` to preview first.

3. **Deploying to a live server with `APP_DEBUG=true`:**
   - **Cause:** Copying a development `.env` file directly to production.
   - **Solution:** When debug mode is active, any error exposes routes, request details, and internal causes publicly. Always set `APP_DEBUG=false` in production.

## Try It Yourself

Create a new Laravel Rust project named `desh-courier` on your machine, configure SQLite (`?mode=rwc`), run `laravel migrate`, add `.health("/up")` in `src/app.rs`, and run `laravel route:list` to verify that the `/up` route appears in the list.

<details>
<summary>View solution hints</summary>

1. Run `laravel new desh-courier --rust && cd desh-courier`.
2. Set `DB_CONNECTION=sqlite` and `DATABASE_URL=sqlite://storage/app/desh_courier.sqlite?mode=rwc` in `.env`.
3. Run `laravel migrate` and add `.health("/up")` in `src/app.rs`.
4. Run `laravel route:list` to see `GET /up`.

</details>

## Next Steps

Now that setup is complete, let us explore the essential 6 Rust basics that every Laravel PHP developer needs to get started: [Rust Basics for Laravel Developers](/content/start-here/rust-basics-for-laravel-developers.md).

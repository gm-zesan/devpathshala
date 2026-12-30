---
id: "configuration-and-development-in-laravel-rust"
slug: "configuration-and-development-in-laravel-rust"
locale: "en"
translation_key: "configuration-and-development-in-laravel-rust"
title_bn: "Laravel Rust-এ কনফিগারেশন, প্রজেক্ট স্ট্রাকচার ও ডেভেলপমেন্ট ওয়ার্কফ্লো"
title_en: "Configuration, Directory Structure, and Local Development in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[derive(Section)], #[config::section], env.require(), ডিরেক্টরি স্ট্রাকচার এবং laravel dev অটো-রিবিল্ড ওয়ার্কফ্লো শেখো।"
summary_en: "Master typed #[derive(Section)] config structs, #[config::section] overrides, fail-fast .env validation, directory layout, and laravel dev workflows in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "getting-started"
tags: ["configuration", "env", "development", "directory-structure", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["getting-started-with-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Configuration"
    url: "https://laravel.com/rust/docs/configuration"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Development"
    url: "https://laravel.com/rust/docs/development"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Directory Structure"
    url: "https://laravel.com/rust/docs/structure"
    kind: "official-docs"
---

## What You Will Learn

- Defining boot-validated typed config sections with `#[derive(Section)]` and `#[env("KEY", required)]`.
- Customizing built-in sections like `Database` via `#[config::section]` and reading values with `Section<T>` or `laravel::config()`.
- Navigating the directory layout (`src/`, `database/`, `resources/`, `lang/`) and using `laravel dev` vs `laravel serve`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Config files | `config/services.php` (arrays) | `src/config/services.rs` (`#[derive(Section)]` structs) |
| Read config | `config('services.bkash.key')` | `Section<Bkash>` extractor or `laravel::config()` |
| Bad `.env` values | Silent `null` at runtime | Reports every invalid/missing env var at boot and exits |
| Auto-rebuild dev server | `composer run dev` | `laravel dev` |

## Configuration Loading Flow

```mermaid
flowchart LR
    A[".env + OS Environment Variables"] --> B["Package Providers Default Config"]
    B --> C["src/config/*.rs (#[config::section] / #[derive(Section)])"]
    C --> D{"All required vars and types valid?"}
    D -->|"Yes"| E["Boot App -> inject Section#lt;T#gt;"]
    D -->|"No"| F["Print all env errors and halt boot"]
```

## When to Use Each Tool

| Pattern | When to Use | When to Avoid |
|---|---|---|
| `#[derive(Section)]` | API keys, timeouts, and typed feature settings for DeshCourier integrations | Hardcoding credentials in source code |
| `laravel dev` | Local development with auto-rebuild and Vite hot reload | Production servers (run the compiled release binary directly) |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Custom `#[derive(Section)]` Struct

```rust
// src/config/services.rs
use laravel::config::Section;
use laravel::time::ExactDuration;

#[derive(Clone, Section)]
pub struct Bkash {
    /// bKash API app key.
    #[env("BKASH_APP_KEY", required)]
    pub app_key: String,

    /// Optional sandbox merchant code.
    #[env("BKASH_MERCHANT_CODE")]
    pub merchant_code: Option<String>,

    /// Request timeout for bKash API calls.
    #[env("BKASH_TIMEOUT", default = "10s")]
    pub timeout: ExactDuration,
}
```

### Step 2: Extending Built-In Sections with `#[config::section]`

```rust
// src/config/database.rs
use laravel::config::database::{ConnectionConfig, Database};
use laravel::config::{self, Env};

#[config::section]
fn database(env: &Env) -> Database {
    let mut database = Database::from_env(env);
    if let Some(url) = env.get::<String>("REPORTING_DATABASE_URL") {
        database.add_connection("reporting", ConnectionConfig::new(url));
    }
    database
}
```

### Step 3: Checking the Current Environment

```rust
use laravel::config::app::Environment;

let env = &laravel::config().app.env;
if env.is_local() || matches!(env, Environment::Staging) {
    tracing::debug!("Running in non-production environment");
}
```

## Production Gotchas & Debugging

- **Declare new config modules:** Always declare new files in `src/config/mod.rs`.
- **Single-quote `.env` passwords with `$`:** Wrap `DATABASE_URL='postgres://app:s3cr$t@127.0.0.1/app'` in single quotes so `$t` is not expanded as an env variable.

## Mini Challenge

Add a `DeshCourierHub` section in `src/config/services.rs` with `DEFAULT_HUB_CODE` (default `"DHK-01"`) and `HUB_API_SECRET` (`required`), then inject `Section<DeshCourierHub>` into a handler.

## Next Steps

- Run the built-in Reverb WebSockets server: [WebSockets and Reverb in Laravel Rust](/laravel-rust/websockets-in-laravel-rust)

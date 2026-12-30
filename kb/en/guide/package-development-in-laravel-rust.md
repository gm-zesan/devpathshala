---
id: "package-development-in-laravel-rust"
slug: "package-development-in-laravel-rust"
locale: "en"
translation_key: "package-development-in-laravel-rust"
title_bn: "Laravel Rust-এ প্যাকেজ ডেভেলপমেন্ট: ServiceProvider, Registrar ও রিউজেবল ক্রেট"
title_en: "Package Development in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ default-features = false দিয়ে রিউজেবল Cargo ক্রেট বানানো, ServiceProvider (providers, config, register, boot) এবং কাস্টম Registrar এক্সটেনশন শেখো।"
summary_en: "Create reusable Laravel Rust (v0.7.0) crates with default-features = false, ServiceProvider lifecycle hooks (providers, config, register, boot), and custom Registrar builder extensions."
content_type: "guide"
track: "laravel-rust"
category: "tooling"
tags: ["packages", "service-provider", "crates", "architecture", "laravel-rust"]
difficulty: "advanced"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["service-container-and-lifecycle-in-laravel-rust", "configuration-and-development-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Package Development"
    url: "https://laravel.com/rust/docs/packages"
    kind: "official-docs"
---

## What You Will Learn

- Building lean Laravel Rust library crates with `cargo add laravel-rust --no-default-features`.
- Implementing the four `ServiceProvider` lifecycle hooks (`providers`, `config`, `register`, `boot`).
- Extending `Registrar` with `self.builder()` so consuming apps and peer packages can register entries into your crate.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP (Composer Package) | Laravel Rust (v0.7.0 Cargo Crate) |
|---|---|---|
| Entrypoint | `ServiceProvider` class + `composer.json` | `impl ServiceProvider for MyProvider` |
| Default config | `mergeConfigFrom()` | `fn config(&self, config: &mut Config, env: &Env)` |
| Register services/routes | `register()` and `boot()` | `fn register(&self, app: &mut Registrar)` |
| Boot checks | `boot()` | `async fn boot(&self, app: &Container) -> laravel::Result<()>` |

## Service Provider Lifecycle

```mermaid
flowchart LR
    A["1. providers(): bundle sub-providers"] --> B["2. config(): set defaults"]
    B --> C["3. register(): services, routes, commands, views"]
    C --> D["App src/app.rs overrides"]
    D --> E["4. async boot(): startup validation"]
```

## When to Build a Package

| Use Case | Good Fit? | Why |
|---|---|---|
| Sharing DeshCourier's bKash/SSLCommerz billing crate across multiple apps | Yes | Bundles config, routes, webhooks, and services behind one provider |
| Single-app domain logic | No | Keep it in `src/services/` with `#[singleton]` |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Minimal Feature Dependency in `Cargo.toml`

```toml
[dependencies]
laravel-rust = { version = "0.7", default-features = false, features = ["database"] }
```

### Step 2: Implementing `ServiceProvider`

```rust
use laravel::config::{Config, Env};
use laravel::container::{Container, Registrar};
use laravel::foundation::{Providers, ServiceProvider};

pub struct DeshCourierBillingProvider;

impl ServiceProvider for DeshCourierBillingProvider {
    fn providers(&self, _providers: &mut Providers) {}

    fn config(&self, _config: &mut Config, _env: &Env) {
        // Register package default configuration
    }

    fn register(&self, app: &mut Registrar) {
        if app.config().app.env.is_local() {
            // Register local-only helper routes or services
        }
    }

    async fn boot(&self, _app: &Container) -> laravel::Result<()> {
        Ok(())
    }
}
```

## Production Gotchas & Debugging

- **Never keep `default-features = true` in a library crate:** Pulling unnecessary database or AI features slows down compilation for every downstream app.
- **Override order:** Application callbacks in `src/app.rs` always run after package providers so apps can override package services cleanly.

## Mini Challenge

Write a `HealthCheckProvider` that adds a custom `RegistersHealthChecks` extension trait on `Registrar` using `self.builder()` so peer packages can call `app.health_checks().add("redis", || true)`.

## Next Steps

- Explore Time, Strings, and Lottery utilities: [Utilities: Time, Strings, and Lottery in Laravel Rust](/laravel-rust/utilities-time-strings-and-lottery-in-laravel-rust)

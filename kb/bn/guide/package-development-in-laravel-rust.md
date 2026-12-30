---
id: "package-development-in-laravel-rust"
slug: "package-development-in-laravel-rust"
locale: "bn"
translation_key: "package-development-in-laravel-rust"
title_bn: "Laravel Rust-এ প্যাকেজ ডেভেলপমেন্ট: ServiceProvider, Registrar ও রিউজেবল ক্রেট"
title_en: "Package Development in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ default-features = false দিয়ে রিউজেবল Cargo ক্রেট বানানো, ServiceProvider (providers, config, register, boot) এবং কাস্টম Registrar এক্সটেনশন শেখো।"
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

## কী শিখবে

- `cargo add laravel-rust --no-default-features` দিয়ে মিনিমাল ফিচার-গেটেড Laravel Rust প্যাকেজ ক্রেট তৈরি করা।
- `ServiceProvider` ট্রেইটের চারটি লাইফসাইকেল মেথড (`providers`, `config`, `register`, `boot`) ব্যবহার করে সার্ভিস, রাউট, ভিউ ও কমান্ড রেজিস্টার করা।
- `Registrar::builder()` দিয়ে কাস্টম এক্সটেনশন ট্রেইট বানানো যাতে অন্য প্যাকেজ বা অ্যাপ তোমার প্যাকেজে হুক যোগ করতে পারে।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP (Composer Package) | Laravel Rust (v0.7.0 Cargo Crate) |
|---|---|---|
| প্যাকেজ এন্ট্রিপয়েন্ট | `ServiceProvider` ক্লাস + `composer.json` | `impl ServiceProvider for MyProvider` |
| ডিফল্ট কনফিগ | `mergeConfigFrom()` | `fn config(&self, config: &mut Config, env: &Env)` |
| সার্ভিস ও রাউট রেজিস্টার | `register()` ও `boot()` | `fn register(&self, app: &mut Registrar)` |
| বুট-টাইম চেক | `boot()` | `async fn boot(&self, app: &Container) -> laravel::Result<()>` |

## সার্ভিস প্রোভাইডার লাইফসাইকেল

```mermaid
flowchart LR
    A["1. providers(): সাব-প্রোভাইডার যোগ"] --> B["2. config(): ডিফল্ট কনফিগ সেট"]
    B --> C["3. register(): সার্ভিস, রাউট, কমান্ড, ভিউ"]
    C --> D["App src/app.rs ওভাররাইড"]
    D --> E["4. async boot(): স্টার্টআপ ভ্যালিডেশন"]
```

## কখন ব্যবহার করবে, কখন করবে না

| ব্যবহার | উপযুক্ত? | কারণ |
|---|---|---|
| DeshCourier-এর bKash/SSLCommerz বা কমন লগিং ক্রেট একাধিক সার্ভিসে শেয়ার করা | হ্যাঁ | একটিই `ServiceProvider` দিয়ে কনফিগ, রাউট ও ওয়েবহুক পাওয়া যায় |
| শুধু একটি অ্যাপের ভেতরের বিজনেস লজিক | না | সাধারণ `src/services/` মডিউল ও `#[singleton]` অনেক সহজ |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `default-features = false` দিয়ে `Cargo.toml`

```toml
[dependencies]
laravel-rust = { version = "0.7", default-features = false, features = ["database"] }
```

### ধাপ ২: `ServiceProvider` ইমপ্লিমেন্ট করা

```rust
use laravel::config::{Config, Env};
use laravel::container::{Container, Registrar};
use laravel::foundation::{Providers, ServiceProvider};

pub struct DeshCourierBillingProvider;

impl ServiceProvider for DeshCourierBillingProvider {
    fn providers(&self, _providers: &mut Providers) {}

    fn config(&self, _config: &mut Config, _env: &Env) {
        // প্যাকেজের ডিফল্ট কনফিগ রেজিস্টার করো
    }

    fn register(&self, app: &mut Registrar) {
        if app.config().app.env.is_local() {
            // লোকাল ডেভ হেল্পার রাউট বা সার্ভিস যোগ করো
        }
    }

    async fn boot(&self, _app: &Container) -> laravel::Result<()> {
        Ok(())
    }
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **প্যাকেজে `default-features = true` রাখা:** প্যাকেজে সব ডিফল্ট ফিচার অন রাখলে যে অ্যাপ PostgreSQL ব্যবহার করে না তাকেও অযথা ভারী ডিপেন্ডেন্সি কম্পাইল করতে হবে।
- **অ্যাপ ওভাররাইড ক্রম:** অ্যাপের `src/app.rs` সবসময় প্যাকেজ প্রোভাইডারের পরে রান হয়, তাই অ্যাপ তোমার প্যাকেজের সার্ভিস ও কনফিগ ওভাররাইড করতে পারে।

## নিজে চেষ্টা করো (Mini Challenge)

একটি `HealthCheckProvider` লেখো যা `Registrar::builder()` দিয়ে কাস্টম `HealthChecks` রেজিস্ট্রার এক্সটেনশন যোগ করবে, যাতে যেকোনো প্যাকেজ `app.health_checks().add("redis", || true)` কল করতে পারে।

## পরবর্তী ধাপ

- `Time`, `Strings` ও `Lottery` ইউটিলিটি দেখো: [Laravel Rust ইউটিলিটি: Time, Strings ও Lottery](/laravel-rust/utilities-time-strings-and-lottery-in-laravel-rust)

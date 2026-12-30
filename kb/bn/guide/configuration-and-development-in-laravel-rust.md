---
id: "configuration-and-development-in-laravel-rust"
slug: "configuration-and-development-in-laravel-rust"
locale: "bn"
translation_key: "configuration-and-development-in-laravel-rust"
title_bn: "Laravel Rust-এ কনফিগারেশন, প্রজেক্ট স্ট্রাকচার ও ডেভেলপমেন্ট ওয়ার্কফ্লো"
title_en: "Configuration, Directory Structure, and Local Development in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[derive(Section)], #[config::section], env.require(), ডিরেক্টরি স্ট্রাকচার এবং laravel dev অটো-রিবিল্ড ওয়ার্কফ্লো শেখো।"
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

## কী শিখবে

- `#[derive(Section)]` ও `#[env("KEY", required)]` দিয়ে কম্পাইল-টাইম ও বুট-টাইম টাইপ-সেফ কনফিগ সেকশন বানানো।
- `#[config::section]` দিয়ে বিল্ট-ইন সেকশন (যেমন `Database`, `Cache`) কাস্টমাইজ করা এবং `laravel::config()` দিয়ে পড়া।
- প্রজেক্টের ডিরেক্টরি স্ট্রাকচার (`src/`, `database/`, `resources/`, `lang/`) এবং `laravel dev` বনাম `laravel serve`-এর সঠিক ব্যবহার।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| কনফিগ ফাইল | `config/services.php` (অ্যারে) | `src/config/services.rs` (`#[derive(Section)]` স্ট্রাক্ট) |
| কনফিগ পড়া | `config('services.bkash.key')` | `Section<Bkash>` এক্সট্র্যাক্টর বা `laravel::config()` |
| ভুল `.env` ধরা | রানটাইমে `null` হয়ে বাগ তৈরি | অ্যাপ বুটেই সব ভুল `env` একসাথে রিপোর্ট করে থামে |
| অটো-রিবিল্ড ডেভ সার্ভার | `composer run dev` | `laravel dev` |

## কনফিগারেশন লোডিং ফ্লো

```mermaid
flowchart LR
    A[".env + OS Environment Variables"] --> B["Package Providers Default Config"]
    B --> C["src/config/*.rs (#[config::section] / #[derive(Section)])"]
    C --> D{"সব required env ও টাইপ বৈধ?"}
    D -->|"হ্যাঁ"| E["App Boot -> হ্যান্ডলারে Section#lt;T#gt;"]
    D -->|"না"| F["সব ভ্যালিডেশন এরর লিস্ট করে বুট স্টপ"]
```

## কখন ব্যবহার করবে, কখন করবে না

| প্যাটার্ন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `#[derive(Section)]` | DeshCourier-এর bKash, SSLCommerz বা Barikoi API কী ও টাইমআউট রাখতে | হার্ডকোডেড সিক্রেট কোডের ভেতর লিখতে |
| `laravel dev` | লোকাল ডেভেলপমেন্টে অটো-রিকম্পাইল ও Vite হট রিলোডের জন্য | প্রোডাকশন সার্ভারে (সেখানে কম্পাইলড রিলিজ বাইনারি চালাও) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: কাস্টম `#[derive(Section)]` কনফিগ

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

### ধাপ ২: `#[config::section]` দিয়ে সেকেন্ডারি ডাটাবেস কানেকশন যোগ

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

### ধাপ ৩: এনভায়রনমেন্ট চেক

```rust
use laravel::config::app::Environment;

let env = &laravel::config().app.env;
if env.is_local() || matches!(env, Environment::Staging) {
    tracing::debug!("Running in non-production environment");
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`src/config/mod.rs`-এ মডিউল ডিক্লেয়ার করা:** নতুন কনফিগ ফাইল যোগ করলে `mod services;` ডিক্লেয়ার করতে ভুলবে না।
- **`.env`-এ স্পেশাল ক্যারেক্টার:** ডাটাবেস পাসওয়ার্ডে `$` থাকলে ডাবল কোটের বদলে সিঙ্গল কোট (`'postgres://app:s3cr$t@127.0.0.1/app'`) ব্যবহার করো, নইলে `$t` ভ্যারিয়েবল ইন্টারপোলেশন হিসেবে ধরে নেবে।

## নিজে চেষ্টা করো (Mini Challenge)

`src/config/services.rs`-এ `DeshCourierHub` কনফিগ সেকশন তৈরি করো যেখানে `DEFAULT_HUB_CODE` (ডিফল্ট `"DHK-01"`) এবং `HUB_API_SECRET` (`required`) থাকবে, এবং একটি হ্যান্ডলারে `Section<DeshCourierHub>` ইনজেক্ট করে রিটার্ন করো।

## পরবর্তী ধাপ

- বিল্ট-ইন Reverb WebSockets সার্ভার সেটআপ শিখতে পড়ো: [Laravel Rust-এ WebSockets ও Reverb](/laravel-rust/websockets-in-laravel-rust)

---
id: "deploying-laravel-rust-to-laravel-cloud"
slug: "deploying-laravel-rust-to-laravel-cloud"
locale: "bn"
translation_key: "deploying-laravel-rust-to-laravel-cloud"
title_bn: "Laravel Cloud-এ Laravel Rust ডিপ্লয় করা: রিলিজ বাইনারি, মাইগ্রেশন, কিউ ও অবজেক্ট স্টোরেজ"
title_en: "Deploying Laravel Rust to Laravel Cloud"
summary_bn: "Laravel Rust (v0.7.0) অ্যাপকে Laravel Cloud-এ ডিপ্লয় করার পূর্ণাঙ্গ গাইড: cargo build --release, Vite অ্যাসেট, migrate --force, ট্রাস্ট প্রক্সি, কিউ ওয়ার্কার, শিডিউলার এবং Object Storage।"
content_type: "guide"
track: "laravel-rust"
category: "deployment"
tags: ["deployment", "laravel-cloud", "production", "devops", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["getting-started-with-laravel-rust", "migrations-and-the-database-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Deployment"
    url: "https://laravel.com/rust/docs/deployment"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/deployment.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/deployment.md"
    kind: "github"
---

## কী শিখবে

- Laravel Rust অ্যাপের রিলিজ বাইনারি (`cargo build --release`) এবং Vite ফ্রন্টএন্ড অ্যাসেট (`npm ci && npm run build`) বিল্ড কমান্ড সেটআপ।
- ডিপ্লয় কমান্ডে `<app-binary> migrate --force` চালানো এবং কিউ ওয়ার্কার ও শিডিউলার প্রসেস চালু করা।
- প্রোডাকশন এনভায়রনমেন্ট ভ্যারিয়েবল (`APP_ENV`, `APP_DEBUG=false`, `SERVER_MAX_CONNECTIONS`, `DATABASE_URL`) এবং `trust_proxies` কনফিগারেশন।
- এফেমেরাল লোকাল ডিস্কের বদলে Laravel Cloud Object Storage ব্যবহারের নিয়ম।

## সহজ তুলনা (VPS/Docker বনাম Laravel Cloud)

| ধাপ | নিজস্ব VPS / Docker | Laravel Cloud |
| --- | --- | --- |
| বাইনারি ও ফ্রন্টএন্ড বিল্ড | মাল্টি-স্টেজ Dockerfile ও CI পাইপলাইন | বিল্ট-ইন Build Commands (`cargo build --release`) |
| ডাটাবেস মাইগ্রেশন | ডিপ্লয় স্ক্রিপ্টে ম্যানুয়ালি চালানো | Deploy Commands-এ `app migrate --force` |
| কিউ ওয়ার্কার ও শিডিউলার | systemd / Supervisor ও crontab | ড্যাশবোর্ড থেকে ম্যানেজড Worker ও Scheduler |
| SSL ও লোড ব্যালেন্সার | Nginx / Caddy + Let's Encrypt | অটোমেটিক TLS ও লোড ব্যালেন্সিং |
| ফাইল আপলোড স্টোরেজ | নিজস্ব S3 / R2 বাকেট সেটআপ | ইন্টিগ্রেটেড Laravel Cloud Object Storage |

```mermaid
flowchart LR
    A["Git Push to main"] --> B["Build: cargo build --release + npm ci && npm run build"]
    B --> C["Deploy Command: deshcourier migrate --force"]
    C --> D["Start Web Binary (SERVER_PORT=8000)"]
    C --> E["Start Queue Worker (deshcourier queue:work)"]
    C --> F["Managed Scheduler (schedule:run)"]
```

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

DeshCourier-এর Laravel Rust অ্যাপ (`deshcourier`) GitHub রিপো থেকে Laravel Cloud-এ প্রোডাকশনে নেওয়ার জন্য নিচের ধাপগুলো অনুসরণ করো।

### ১. Build এবং Deploy কমান্ড সেটআপ

Laravel Cloud ড্যাশবোর্ডে তোমার এনভায়রনমেন্টের বিল্ড ও ডিপ্লয় কমান্ড ঠিক এভাবে দাও:

```bash
# Build commands
cargo build --release
npm ci && npm run build

# Deploy commands
deshcourier migrate --force
```

রিলিজ বাইনারির নাম তোমার `Cargo.toml`-এর `[package] name` থেকে আসে (যেমন `deshcourier`)।

### ২. প্রোডাকশন এনভায়রনমেন্ট ও সার্ভার টিউনিং

```ini
APP_ENV=production
APP_DEBUG=false
APP_KEY=base64:YOUR_GENERATED_APP_KEY
APP_URL=https://deshcourier.com
DATABASE_URL=postgres://app:secret@db.internal/deshcourier

SERVER_HOST=0.0.0.0
SERVER_PORT=8000
SERVER_MAX_CONNECTIONS=2048
SERVER_IDLE_TIMEOUT=75
SERVER_BODY_TIMEOUT=120
LOG_CHANNEL=stderr
LOG_FORMAT=json
```

### ৩. লোড ব্যালেন্সারের পেছনে `trust_proxies`

Laravel Cloud-এর লোড ব্যালেন্সারের পেছনে ক্লায়েন্টের আসল IP ও HTTPS স্কিম পেতে `src/app.rs`-এ ট্রাস্টেড প্রক্সি রেঞ্জ কনফিগার করো:

```rust
// src/app.rs
use laravel::prelude::*;

pub fn build() -> Application {
    Application::configure()
        .with_middleware(|middleware, _| {
            middleware.trust_proxies(["10.0.0.0/8"]);
        })
        .build()
}
```

### ৪. Laravel Cloud Object Storage কনফিগার করা

ক্লাউড ইনস্ট্যান্সে লোকাল `storage/` ডিরেক্টরি প্রতিটি ডিপ্লয়ে মুছে যেতে পারে। তাই রাইডারদের POD ছবি ও ইনভয়েস রাখতে `LaravelCloudDisk` ব্যবহার করো:

```rust
// src/config/filesystems.rs
use laravel::config::filesystems::{Filesystems, LaravelCloudDisk};
use laravel::config::{self, Env};

#[config::section]
fn filesystems(env: &Env) -> Filesystems {
    let mut filesystems = Filesystems::from_env(env);

    filesystems.add_disk(
        "pods",
        LaravelCloudDisk::new(
            "deshcourier-pods",
            env.get::<String>("CLOUD_BUCKET_ENDPOINT").unwrap_or_default(),
            env.get::<String>("CLOUD_BUCKET_KEY").unwrap_or_default(),
            env.get::<String>("CLOUD_BUCKET_SECRET").unwrap_or_default(),
        )
        .public_url("https://pods.deshcourier.com"),
    );

    filesystems
}
```

## কখন ব্যবহার করবে, কখন করবে না

| পরিস্থিতি | Laravel Cloud নাকি VPS/Docker | কেন |
| --- | --- | --- |
| দ্রুত প্রোডাকশন লঞ্চ, ডেভঅপ্স টিম ছোট | Laravel Cloud | জিরো-কনফিগ TLS, Postgres, Redis, Object Storage, Worker |
| ডাটা রেসিডেন্সি / বাংলাদেশি লোকাল ডাটা সেন্টার বাধ্যতামূলক | নিজস্ব VPS / Docker | সার্ভার লোকেশন ও নেটওয়ার্কের পূর্ণ নিয়ন্ত্রণ |
| কাস্টম সিস্টেম বাইনারি বা GPU ওয়ার্কলোড | Docker / Kubernetes | কাস্টম OS প্যাকেজ ও হার্ডওয়্যার টিউনিং সুবিধা |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!WARNING]
> প্রোডাকশনে কখনোই `APP_DEBUG=true` চালু রেখো না এবং সার্ভারে `laravel` ডেভ CLI নয় বরং কম্পাইল করা রিলিজ বাইনারি (`./deshcourier`) চালাও।

- **লোকাল ডিস্কে ইউজার আপলোড রাখা:** মাল্টি-ইনস্ট্যান্স বা ক্লাউড ডিপ্লয়ে লোকাল `storage/` ফাইল পরবর্তী ডিপ্লয়ে হারিয়ে যাবে। সবসময় Laravel Cloud Object Storage বা S3-কম্প্যাটিবল ডিস্ক ব্যবহার করো।
- **`--force` ছাড়া মাইগ্রেশন:** প্রোডাকশন এনভায়রনমেন্টে ইন্টারঅ্যাক্টিভ কনফার্মেশন ছাড়াই মাইগ্রেশন চালাতে `deshcourier migrate --force` দিতে হয়।
- **`SERVER_BODY_TIMEOUT` ও ফাইল আপলোড:** ধীর মোবাইল নেটওয়ার্কে রাইডাররা বড় POD ছবি আপলোড করলে ডিফল্ট টাইমআউট কম পড়তে পারে; প্রয়োজনমতো `SERVER_BODY_TIMEOUT=120` সেট করো।

## নিজে চেষ্টা করো (Mini Challenge)

তোমার DeshCourier প্রোজেক্টের জন্য একটি প্রোডাকশন ডিপ্লয় চেকলিস্ট তৈরি করো:
1. `cargo build --release` এবং `npm ci && npm run build` চালিয়ে বাইনারির সাইজ চেক করো।
2. `src/app.rs`-এ `middleware.trust_proxies(["10.0.0.0/8"])` যুক্ত করো এবং একটি হেলথ-চেক রাউট `GET /up` ভেরিফাই করো।

## পরবর্তী ধাপ

- নিজস্ব সার্ভারে Docker দিয়ে ডিপ্লয় করতে পড়ো: [VPS বা Docker-এ Laravel Rust ডিপ্লয়](/laravel-rust/deploying-laravel-rust-to-a-vps-or-docker)
- লোকাল মেশিনে Cargo বিল্ড ক্যাশ ও ডিস্ক স্পেস কমাতে পড়ো: [Laravel Rust-এ target ফোল্ডারের ডিস্ক স্পেস কমানো](/laravel-rust/laravel-rust-target-folder-disk-space)

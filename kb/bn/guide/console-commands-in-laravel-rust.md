---
id: "console-commands-in-laravel-rust"
slug: "console-commands-in-laravel-rust"
locale: "bn"
translation_key: "console-commands-in-laravel-rust"
title_bn: "Laravel Rust-এ কনসোল কমান্ড: #[command], clap আর্গুমেন্ট, আইসোলেটেবল ও Console আউটপুট"
title_en: "Console Commands in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[command] ফাংশন ও clap::Parser স্ট্রাক্ট দিয়ে কাস্টম Artisan-ধাঁচের CLI কমান্ড, আর্গুমেন্ট/অপশন, এক্সিট কোড এবং isolatable লক তৈরি শেখো।"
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

## কী শিখবে

- `#[command("cod:settle")]` অ্যাট্রিবিউট ও Rust ডক-কমেন্ট (`///`) দিয়ে অটোমেটিক `--help` ডকুমেন্টেশনসহ কাস্টম CLI কমান্ড লেখা।
- `#[arg(long)]`, `Vec<i64>`, `default_value_t`, `visible_alias` এবং `clap::Parser` স্ট্রাক্ট ব্যবহার করে জটিল অপশন পার্স করা।
- `&mut Console` দিয়ে `info`, `success`, `error` প্রিন্ট করা, এক্সিট কোড (`laravel::Result<u8>`) রিটার্ন করা এবং `isolatable` দিয়ে একাধিক ইনস্ট্যান্সে ডুপ্লিকেট রান আটকানো।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP (Artisan) | Laravel Rust (v0.7.0 `laravel::console`) |
|---|---|---|
| কমান্ড ডিফাইন | `Command` ক্লাস + `$signature` স্ট্রিং | `#[command("cod:settle")]` অ্যাসিঙ্ক ফাংশন বা `#[derive(clap::Parser)]` |
| হেল্প টেক্সট | `$description` + সিগনেচারে `: desc` | সাধারণ Rust `///` ডক-কমেন্ট |
| এক্সিট কোড | `return self::FAILURE;` | `laravel::Result<u8>` (`Ok(0)` / `Ok(1)`) |
| ওভারল্যাপ লক | `implements Isolatable` | `#[command("cod:settle", isolatable)]` |
| কমান্ড চালানো | `php artisan cod:settle 42 --force` | `laravel cod:settle 42 --force` |

## কমান্ড এক্সিকিউশন ফ্লো

```mermaid
flowchart LR
    A["laravel cod:settle 42 --force"] --> B["App Boot (একই config ও services)"]
    B --> C["clap আর্গুমেন্ট পার্স ও টাইপ যাচাই"]
    C --> D{"isolatable লক নেওয়া গেছে?"}
    D -->|"হ্যাঁ"| E["Handler রান + &mut Console আউটপুট"]
    D -->|"না"| F["লক কনফ্লিক্টে স্কিপ/এক্সিট"]
```

## কখন ব্যবহার করবে, কখন করবে না

| প্যাটার্ন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `#[command("...")]` ফাংশন | ৯০% কাস্টম CLI কমান্ড যেমন ব্যাকফিল, COD রিকনসিলিয়েশন ও হাব রিপোর্ট | যখন কমান্ডে অনেক সাব-কমান্ড বা জটিল `clap` কাস্টমাইজেশন দরকার |
| `#[derive(clap::Parser)]` স্ট্রাক্ট | বহু-অপশনযুক্ত বা শেয়ার্ড-ফ্ল্যাগ অ্যাডমিন CLI টুল | সিম্পল ১-২ আর্গুমেন্টের কমান্ডে |
| `isolatable` | শিডিউলড বা ম্যানুয়াল পেআউট কমান্ড যা একই সময়ে দুবার চললে ক্ষতি হবে | রিড-অনলি স্ট্যাটাস চেক কমান্ডে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `#[command]` দিয়ে COD সেটেলমেন্ট কমান্ড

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

টার্মিনাল থেকে চালাও:

```shell
laravel cod:settle 42 --force
laravel help cod:settle
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **কমান্ড মডিউল ডিক্লেয়ার না করা:** `src/console/mod.rs` এবং `src/lib.rs`-এ মডিউলটি ডিক্লেয়ার না থাকলে `laravel list`-এ তোমার কমান্ড দেখা যাবে না।
- **`isolated_for` আপডেট (v0.6+):** কাস্টম আইসোলেশন লক মেয়াদ দিতে v0.6.0 থেকে `isolation_lock_expires_at`-এর বদলে `isolated_for` ব্যবহার হয়।
- **সার্ভিস ইনজেকশন:** হ্যান্ডলারের মতোই কমান্ড ফাংশনেও `Inject<T>` প্যারামিটার নিলে কন্টেইনার থেকে সার্ভিস পাওয়া যায়।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য `#[command("parcels:flag-overdue")]` লেখো যা `--days` অপশন (`default_value_t = 7`) নেবে, ৭ দিনের বেশি পেন্ডিং পার্সেল খুঁজে সংখ্যা প্রিন্ট করবে এবং `Ok(0)` রিটার্ন করবে।

## পরবর্তী ধাপ

- রোলআউট ও এক্সপেরিমেন্টের জন্য ফিচার ফ্ল্যাগ শিখতে পড়ো: [Laravel Rust-এ ফিচার ফ্ল্যাগ](/laravel-rust/feature-flags-in-laravel-rust)
- টাস্ক শিডিউলিংয়ে কমান্ড চালানো জানতে পড়ো: [Laravel Rust-এ টাস্ক শিডিউলিং](/laravel-rust/task-scheduling-in-laravel-rust)

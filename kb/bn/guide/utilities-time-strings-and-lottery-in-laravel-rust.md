---
id: "utilities-time-strings-and-lottery-in-laravel-rust"
slug: "utilities-time-strings-and-lottery-in-laravel-rust"
locale: "bn"
translation_key: "utilities-time-strings-and-lottery-in-laravel-rust"
title_bn: "Laravel Rust ইউটিলিটি: Dates & Time, Strings (UUID/ULID) ও Lottery"
title_en: "Utilities in Laravel Rust: Dates & Time, Strings, and Lottery"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::now() ও Asia/Dhaka টাইমজোন, ডেট অ্যারিথমেটিক, স্ট্রিং হেল্পার (slug, snake, uuid7, ulid) এবং Lottery::odds() ও always_win() টেস্টিং শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "tooling"
tags: ["time", "dates", "strings", "uuid", "ulid", "lottery", "utilities", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["rust-basics-for-laravel-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Dates and Time"
    url: "https://laravel.com/rust/docs/time"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Strings"
    url: "https://laravel.com/rust/docs/strings"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Lottery"
    url: "https://laravel.com/rust/docs/lottery"
    kind: "official-docs"
---

## কী শিখবে

- `laravel::now()`, `.in_tz("Asia/Dhaka")?`, `.plus(3.days())`, `.start_of_day()?`, `.is_past()` এবং টেমপ্লেটে `|date` ও `|for_humans` ফিল্টার ব্যবহার করা।
- `laravel::prelude::*` দিয়ে `.slug()`, `.headline()`, `.snake().plural()`, `.resembles()` এবং `str::uuid7()` / `str::ulid()` জেনারেট করা।
- `Lottery::odds(1, 20).draw()` দিয়ে স্যাম্পলিং/সার্ভে চালানো এবং টেস্টে `Lottery::always_win()` / `always_lose()` দিয়ে ডিটারমিনিস্টিক অ্যাসার্শন লেখা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| বর্তমান সময় + টাইমজোন | `now('Asia/Dhaka')` | `laravel::now().in_tz("Asia/Dhaka")?` |
| তারিখ যোগ/বিয়োগ | `now()->addDays(3)->startOfDay()` | `laravel::now().plus(3.days()).start_of_day()?` |
| স্লাগ ও কেস | `Str::slug($s)`, `Str::headline($s)` | `s.slug()`, `s.headline()`, `s.snake().plural()` |
| টাইম-সর্টেড আইডি | `Str::uuid7()`, `Str::ulid()` | `laravel::str::uuid7()`, `laravel::str::ulid()` |
| প্রবাবিলিস্টিক স্যাম্পলিং | `Lottery::odds(1, 20)->choose()` | `Lottery::odds(1, 20).draw()` |

## টাইম, স্ট্রিং ও লটারি ওভারভিউ

```mermaid
flowchart LR
    A["Laravel Rust Utilities"] --> B["laravel::time: now(), in_tz('Asia/Dhaka'), plus()"]
    A --> C["laravel::str: slug(), headline(), uuid7(), ulid()"]
    A --> D["laravel::lottery: Lottery::odds(), always_win()"]
```

## কখন ব্যবহার করবে, কখন করবে না

| ইউটিলিটি | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `laravel::now()` | সব বিজনেস লজিক ও SLA ডেডলাইনে (যাতে টেস্টে `app.travel()` কাজ করে) | `std::time::SystemTime::now()` দিয়ে সময় পড়লে টাইম-ট্র্যাভেল টেস্ট কাজ করবে না |
| `str::uuid7()` / `str::ulid()` | পার্সেল ইনভয়েস বা ইভেন্ট আইডি যা টাইম অনুযায়ী সর্ট হয় এবং DB ইনডেক্স ফ্রেন্ডলি | সিক্রেট টোকেন বানাতে (সিক্রেটের জন্য `str::random(40)` ব্যবহার করো) |
| `Lottery::odds()` | ৫% কাস্টমারকে ফিডব্যাক সার্ভে দেখানো বা স্যাম্পলিং | ক্রিপ্টোগ্রাফিক র‍্যান্ডমনেসের জন্য |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `Asia/Dhaka` টাইমজোন ও SLA ডেট অ্যারিথমেটিক

```rust
use laravel::prelude::*;
use laravel::time::{Dates, ToSpan};

pub fn dhaka_sla_deadline() -> laravel::Result<String> {
    let dhaka_now = laravel::now().in_tz("Asia/Dhaka")?;
    let deadline = dhaka_now.plus(2.days()).end_of_day()?;
    Ok(deadline.format("%B %-d, %Y %I:%M %p"))
}
```

### ধাপ ২: স্ট্রিং হেল্পার ও `uuid7` / `ulid`

```rust
use laravel::prelude::*;
use laravel::str::{self, Ulid, Uuid};

pub fn generate_parcel_identifiers(shop_name: &str) -> (String, Uuid, Ulid) {
    let slug = shop_name.slug();
    let batch_id = str::uuid7();
    let receipt_ulid = str::ulid();
    (slug, batch_id, receipt_ulid)
}
```

### ধাপ ৩: `Lottery` ও টেস্টে `Lottery::always_win()`

```rust
use laravel::lottery::Lottery;

pub fn should_show_delivery_survey() -> bool {
    Lottery::odds(1, 20).draw()
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **ডাটাবেসে সবসময় UTC সেভ করো:** `laravel::now()` UTC-তে স্টোর হয়; শুধু ডিসপ্লে বা "আজকে ঢাকায় কয়টি পার্সেল" রেঞ্জ কোয়েরির জন্য `.in_tz("Asia/Dhaka")?` কনভার্ট করো।
- **`v0.4.0` থেকে লোয়ারকেস ULID:** নতুন ভার্সনে `Ulid` স্ট্রিং লোয়ারকেস ফরম্যাটে সিরিয়ালাইজ হয়।

## নিজে চেষ্টা করো (Mini Challenge)

একটি `#[laravel::test]` লেখো যেখানে `Lottery::always_win()` সেট করে যাচাই করবে যে ডেলিভারি কনফার্মেশন পেজে `show_survey` প্রপটি `true` আসে।

## পরবর্তী ধাপ

- টাইম ট্র্যাভেল নিয়ে কুইক টিপ: [app.travel() কাজ করাতে laravel::now() দিয়ে ঘড়ি পড়ো](/laravel-rust/tip-travel-needs-now)

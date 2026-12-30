---
id: "utilities-time-strings-and-lottery-in-laravel-rust"
slug: "utilities-time-strings-and-lottery-in-laravel-rust"
locale: "en"
translation_key: "utilities-time-strings-and-lottery-in-laravel-rust"
title_bn: "Laravel Rust ইউটিলিটি: Dates & Time, Strings (UUID/ULID) ও Lottery"
title_en: "Utilities in Laravel Rust: Dates & Time, Strings, and Lottery"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::now() ও Asia/Dhaka টাইমজোন, ডেট অ্যারিথমেটিক, স্ট্রিং হেল্পার (slug, snake, uuid7, ulid) এবং Lottery::odds() ও always_win() টেস্টিং শেখো।"
summary_en: "Use laravel::now() with Asia/Dhaka timezones and date math, string helpers (slug, headline, uuid7, ulid), and testable probabilistic sampling with Lottery in Laravel Rust (v0.7.0)."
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

## What You Will Learn

- Working with `laravel::now()`, `.in_tz("Asia/Dhaka")?`, date arithmetic (`.plus(2.days())`, `.end_of_day()?`), and template `|date` / `|for_humans` filters.
- Using built-in string helpers (`.slug()`, `.headline()`, `.snake().plural()`, `.resembles()`) and time-sortable IDs (`str::uuid7()`, `str::ulid()`).
- Sampling traffic with `Lottery::odds(1, 20).draw()` and forcing deterministic outcomes in tests with `Lottery::always_win()` / `always_lose()`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Current time + timezone | `now('Asia/Dhaka')` | `laravel::now().in_tz("Asia/Dhaka")?` |
| Date math | `now()->addDays(3)->startOfDay()` | `laravel::now().plus(3.days()).start_of_day()?` |
| Slugs & case | `Str::slug($s)`, `Str::headline($s)` | `s.slug()`, `s.headline()`, `s.snake().plural()` |
| Time-sorted IDs | `Str::uuid7()`, `Str::ulid()` | `laravel::str::uuid7()`, `laravel::str::ulid()` |
| Sampling | `Lottery::odds(1, 20)->choose()` | `Lottery::odds(1, 20).draw()` |

## Utilities Overview

```mermaid
flowchart LR
    A["Laravel Rust Utilities"] --> B["laravel::time: now(), in_tz('Asia/Dhaka'), plus()"]
    A --> C["laravel::str: slug(), headline(), uuid7(), ulid()"]
    A --> D["laravel::lottery: Lottery::odds(), always_win()"]
```

## When to Use Each Utility

| Utility | When to Use | When to Avoid |
|---|---|---|
| `laravel::now()` | All domain timestamps and SLA deadlines so `app.travel()` works in tests | Reading `std::time::SystemTime::now()` bypasses test time travel |
| `str::uuid7()` / `str::ulid()` | Index-friendly, time-ordered parcel or event IDs | Secret bearer tokens (use `str::random(40)` instead) |
| `Lottery::odds()` | Showing surveys to 5% of users or sampling telemetry | Cryptographic randomness |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: `Asia/Dhaka` Timezone and SLA Math

```rust
use laravel::prelude::*;
use laravel::time::{Dates, ToSpan};

pub fn dhaka_sla_deadline() -> laravel::Result<String> {
    let dhaka_now = laravel::now().in_tz("Asia/Dhaka")?;
    let deadline = dhaka_now.plus(2.days()).end_of_day()?;
    Ok(deadline.format("%B %-d, %Y %I:%M %p"))
}
```

### Step 2: String Helpers and `uuid7` / `ulid`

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

### Step 3: `Lottery` with Deterministic Tests

```rust
use laravel::lottery::Lottery;

pub fn should_show_delivery_survey() -> bool {
    Lottery::odds(1, 20).draw()
}
```

## Production Gotchas & Debugging

- **Store UTC in the database:** Keep DB timestamps in UTC and convert to `Asia/Dhaka` only for display or local-day range queries.
- **Lowercase ULIDs (v0.4.0+):** `Ulid` values serialize in lowercase.

## Mini Challenge

Write a `#[laravel::test]` calling `Lottery::always_win()` to assert that your delivery confirmation Inertia page receives `show_survey: true`.

## Next Steps

- Quick tip on test time travel: [Read the clock with laravel::now() so app.travel() works](/laravel-rust/tip-travel-needs-now)

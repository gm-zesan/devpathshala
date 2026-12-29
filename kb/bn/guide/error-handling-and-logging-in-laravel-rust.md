---
id: "error-handling-and-logging-in-laravel-rust"
slug: "error-handling-and-logging-in-laravel-rust"
locale: "bn"
translation_key: "error-handling-and-logging-in-laravel-rust"
title_bn: "Laravel Rust-এ এরর হ্যান্ডলিং ও লগিং: thiserror, #[derive(Status)], abort! ও tracing"
title_en: "Error Handling and Logging in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::Result, thiserror + Status ম্যাক্রো, .context(), laravel::abort!, laravel::report(), এবং tracing স্ট্রাকচার্ড লগিং ও Sentry ইন্টিগ্রেশন শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "errors-logging"
tags: ["errors", "logging", "tracing", "thiserror", "sentry", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["rust-basics-for-laravel-developers", "routing-for-laravel-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Error Handling"
    url: "https://laravel.com/rust/docs/errors"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Logging"
    url: "https://laravel.com/rust/docs/logging"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/errors.md & docs/logging.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/errors.md"
    kind: "github"
---

## কী শিখবে

- PHP-এর `try/catch` এক্সেপশন বনাম Rust-এর `laravel::Result<T>` ও `?` অপারেটরের মানসিক মডেল।
- `thiserror::Error` এবং `laravel::errors::Status` ডিরাইভ দিয়ে কাস্টম ডোমেইন এররে সরাসরি HTTP স্ট্যাটাস কোড যুক্ত করা।
- `laravel::abort!`, `abort_if`, `or_abort`, `invalid!` এবং নন-ফ্যাটাল এররে `laravel::report(error)` ব্যবহার।
- `tracing::info!` / `tracing::warn!` দিয়ে রিকোয়েস্ট-স্কোপড স্ট্রাকচার্ড JSON লগিং এবং Sentry কানেক্ট করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| এরর রিটার্ন | `throw new RuntimeException(...)` | `return Err(laravel::Error::msg("..."));` |
| HTTP অ্যাবর্ট | `abort(409, 'Already settled')` | `laravel::abort!(409, "Already settled");` |
| শর্তসাপেক্ষ অ্যাবর্ট | `abort_if($cond, 403)` | `laravel::abort_if(cond, 403)?;` |
| রিপোর্ট করে এগিয়ে যাওয়া | `report($e)` | `laravel::report(error);` |
| ফিল্ড ভ্যালিডেশন এরর | `ValidationException::withMessages([...])` | `invalid!(email => "Already invited.");` |
| স্ট্রাকচার্ড লগ | `Log::info('Shipped', ['id' => $id])` | `tracing::info!(parcel.id = id, "Shipped");` |

```mermaid
flowchart LR
    A["Handler returns Err(error)"] --> B{"Error type?"}
    B -->|"laravel::abort! / Status(4xx)"| C["Client 4xx Response (JSON or Error Page)"]
    B -->|"invalid! macro"| D["422 Validation JSON / Redirect back"]
    B -->|"Unhandled 5xx / Panic"| E["Log via tracing with RequestId"]
    E --> F{"APP_DEBUG=true?"}
    F -->|"Yes"| G["Detailed Debug Trace"]
    F -->|"No"| H["Safe Generic 500 Page"]
```

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

DeshCourier-এর COD সেটেলমেন্ট সিস্টেমে একই চালান দুবার সেটেল হলে `409 Conflict`, মিনিমাম অ্যামাউন্টের নিচে হলে `422`, আর এক্সটার্নাল SMS সার্ভিস ডাউন থাকলে রেসপন্স ফেল না করে `laravel::report()` দিয়ে লগ করে এগিয়ে যেতে চাই।

### ১. `thiserror` + `Status` দিয়ে কাস্টম ডোমেইন এরর

```rust
// src/errors/settlement.rs
use laravel::errors::Status;

#[derive(Debug, thiserror::Error, Status)]
pub enum SettlementError {
    #[error("COD settlement #{0} is already finalized")]
    #[status(409)]
    AlreadySettled(i64),

    #[error("Settlement amount {0} BDT is below the minimum payout")]
    #[status(422)]
    BelowMinimum(u64),

    #[error("Failed to write settlement ledger")]
    LedgerIo(#[from] std::io::Error),
}
```

থার্ড-পার্টি এররের স্ট্যাটাস কোড গ্লোবালি ম্যাপ করতে চাইলে `src/app.rs`-এ `with_errors` ব্যবহার করো:

```rust
Application::configure()
    .with_errors(|errors, _| {
        errors.status::<laravel::db::DatabaseError>(503);
    })
```

### ২. `context()`, `abort_if`, এবং `laravel::report()` ব্যবহার

```rust
// src/http/handlers/settlements.rs
use laravel::http::client;
use laravel::prelude::*;

use crate::errors::settlement::SettlementError;
use crate::models::CodSettlement;

pub async fn finalize(
    Params(id): Params<i64>,
) -> laravel::Result<Json<CodSettlement>> {
    let settlement = CodSettlement::find(id)
        .await?
        .or_abort(404)?;

    if settlement.settled_at.is_some() {
        return Err(SettlementError::AlreadySettled(settlement.id).into());
    }

    if settlement.amount_bdt < 500 {
        return Err(SettlementError::BelowMinimum(settlement.amount_bdt as u64).into());
    }

    // Add domain context to low-level errors
    let receipt_template = tokio::fs::read_to_string("templates/cod-receipt.txt")
        .await
        .with_context(|| format!("could not read receipt template for settlement `{id}`"))?;

    // Non-fatal third-party call: report and continue
    let webhook_ok = client::post("https://accounting.deshcourier.internal/notify")
        .ensure_successful()
        .await
        .map(|_| true)
        .unwrap_or_else(|error| {
            laravel::report(error);
            false
        });

    tracing::info!(
        settlement.id = settlement.id,
        settlement.amount_bdt = settlement.amount_bdt,
        webhook_ok,
        template_bytes = receipt_template.len(),
        "COD settlement finalized"
    );

    Ok(Json(settlement))
}
```

### ৩. স্ট্রাকচার্ড লগিং (`tracing`), চ্যানেল ও `RequestId`

প্রোডাকশনে JSON ফরম্যাট এবং মাল্টি-চ্যানেল লগিং কনফিগার করা সহজ:

```ini
LOG_CHANNEL=stderr,daily
LOG_LEVEL=info,app=debug,laravel::cache=debug
LOG_DAILY_LEVEL=warn
LOG_FORMAT=json
```

Laravel Rust-এ প্রতিটি HTTP রিকোয়েস্ট, কনসোল কমান্ড ও কিউ জবের জন্য অটোমেটিক একটি ট্রেসিং স্প্যান থাকে, তাই `tracing::info!` কল করলেই `request.id`, `method`, `path` এবং `route` অটো যুক্ত হয়ে যায়। হ্যান্ডলারে `RequestId` এক্সট্রাক্টর দিয়েও আইডি নেওয়া যায়:

```rust
use laravel::http::RequestId;

pub async fn support_ping(id: RequestId) -> String {
    format!("Support reference ID: {id}")
}
```

> [!TIP]
> Laravel Rust-এ `laravel::log::info!` বলে কোনো ম্যাক্রো নেই। সবসময় সরাসরি `tracing::trace!`, `tracing::debug!`, `tracing::info!`, `tracing::warn!` এবং `tracing::error!` ব্যবহার করো।

### ৪. Sentry-তে লগ ও ট্রেস পাঠানো

```rust
// src/app.rs
use laravel::prelude::*;
use sentry::integrations::tracing::{LogLayer, SpanLayer};
use tracing_subscriber::Layer;
use tracing_subscriber::filter::LevelFilter;

Application::configure()
    .with_logging(|logging, _| {
        logging
            .layer(SpanLayer::new().with_filter(LevelFilter::DEBUG))
            .layer(LogLayer::new().with_filter(LevelFilter::INFO));
    })
    .with_services(|app| {
        app.singleton(|_| async {
            Ok(sentry::init(
                sentry::ClientOptions::new()
                    .maybe_release(sentry::release_name!())
                    .traces_sample_rate(1.0),
            ))
        });
    })
```

## কখন ব্যবহার করবে, কখন করবে না

| পরিস্থিতি | কী ব্যবহার করবে | কেন |
| --- | --- | --- |
| বিজনেস ডোমেইন ভায়োলেশন | `thiserror::Error` + `#[derive(Status)]` | রিইউজেবল, টেস্টেবল এবং স্বচ্ছ স্ট্যাটাস কোড |
| হ্যান্ডলারে দ্রুত 403/404/409 | `laravel::abort!` বা `.or_abort(404)?` | সংক্ষিপ্ত ও পরিষ্কার কন্ট্রোল ফ্লো |
| ব্যাকআপ/অপশনাল API ফেল | `laravel::report(error)` + ফলব্যাক | ইউজার রিকোয়েস্ট ভেঙে না দিয়ে এরর ট্র্যাক করে |
| আনরিকভারেবল প্রোগ্রামিং বাগ | প্যানিক নয়, স্পষ্ট `Err(...)` | প্যানিক ধরা পড়লেও 500 লগ তৈরি করে; `Result` নিরাপদ |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!WARNING]
> প্রোডাকশনে কখনোই `APP_DEBUG=true` রেখো না। ডিবাগ পেজ স্ট্যাক ট্রেস, রিকোয়েস্ট পেলোড এবং ইন্টারনাল এরর মেসেজ ইউজারের সামনে উন্মুক্ত করে দেয়।

- **`.unwrap()` ব্যবহার করে প্যানিক ঘটানো:** হ্যান্ডলারে `.unwrap()` বা `.expect()` ব্যবহার না করে `?` এবং `.context("...")?` ব্যবহার করো, যাতে JSON লগে স্পষ্ট `causes` চেইন দেখা যায়।
- **স্ট্রিং ফরম্যাটিং দিয়ে লগ লেখা:** `tracing::info!("Parcel {} failed", id)` না লিখে `tracing::info!(parcel.id = id, "Parcel failed")` লেখো। এতে JSON লগ ফিল্টার ও অ্যালার্ট করা অনেক সহজ হয়।
- **স্লো ফাইল লগিং:** কন্টেইনার বা Laravel Cloud-এ `LOG_CHANNEL=stderr` এবং `LOG_FORMAT=json` সেরা, যাতে লগ অ্যাগ্রিগেটর সরাসরি স্ট্রাকচার্ড লগ পড়তে পারে।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর `Parcel` ডেলিভারি হ্যান্ডলারের জন্য একটি `DeliveryError` ইনাম তৈরি করো:
1. `AlreadyDelivered` (`#[status(409)]`) এবং `InvalidOtp` (`#[status(422)]`) ভ্যারিয়েন্ট রাখো।
2. হ্যান্ডলারে পার্সেল না পেলে `.or_abort(404)?` কল করো, আর সফল হলে `tracing::info!(parcel.id = parcel.id, rider.id = rider.id, "Parcel delivered")` লগ করো।

## পরবর্তী ধাপ

- ইভেন্ট, কিউড লিসেনার ও Reverb ব্রডকাস্টিং শিখতে পড়ো: [Laravel Rust-এ ইভেন্ট, লিসেনার ও ব্রডকাস্টিং](/laravel-rust/events-and-broadcasting-in-laravel-rust)
- ফাইল আপলোড ও S3 ডিস্ক শিখতে পড়ো: [Laravel Rust-এ ফাইল স্টোরেজ ও আপলোড](/laravel-rust/file-storage-and-uploads-in-laravel-rust)

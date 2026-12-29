---
id: "error-handling-and-logging-in-laravel-rust"
slug: "error-handling-and-logging-in-laravel-rust"
locale: "en"
translation_key: "error-handling-and-logging-in-laravel-rust"
title_bn: "Laravel Rust-এ এরর হ্যান্ডলিং ও লগিং: thiserror, #[derive(Status)], abort! ও tracing"
title_en: "Error Handling and Logging in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::Result, thiserror + Status ম্যাক্রো, .context(), laravel::abort!, laravel::report(), এবং tracing স্ট্রাকচার্ড লগিং ও Sentry ইন্টিগ্রেশন শেখো।"
summary_en: "Master error handling and structured logging in Laravel Rust (v0.7.0) using laravel::Result, thiserror with #[derive(Status)], .context(), laravel::abort!, laravel::report(), tracing, and Sentry."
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

## What You'll Learn

- Moving from PHP's `try/catch` exceptions to Rust's `laravel::Result<T>` and `?` propagation model.
- Mapping custom domain errors directly to HTTP status codes with `thiserror::Error` and `laravel::errors::Status`.
- Using `laravel::abort!`, `abort_if`, `or_abort`, `invalid!`, and non-fatal reporting with `laravel::report(error)`.
- Writing request-scoped structured JSON logs with `tracing` macros and wiring up Sentry.

## Side-by-Side Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| Return an error | `throw new RuntimeException(...)` | `return Err(laravel::Error::msg("..."));` |
| HTTP abort | `abort(409, 'Already settled')` | `laravel::abort!(409, "Already settled");` |
| Conditional abort | `abort_if($cond, 403)` | `laravel::abort_if(cond, 403)?;` |
| Report and continue | `report($e)` | `laravel::report(error);` |
| Field validation error | `ValidationException::withMessages([...])` | `invalid!(email => "Already invited.");` |
| Structured log | `Log::info('Shipped', ['id' => $id])` | `tracing::info!(parcel.id = id, "Shipped");` |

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

## Step-by-Step Implementation (DeshCourier Domain)

In DeshCourier's COD settlement service, settling the same batch twice should return `409 Conflict`, amounts below the minimum payout should return `422`, and a failing secondary accounting webhook should be reported with `laravel::report()` without failing the merchant payout.

### 1. Custom Domain Errors with `thiserror` and `Status`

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

To map third-party error types to HTTP status codes globally, configure `with_errors` in `src/app.rs`:

```rust
Application::configure()
    .with_errors(|errors, _| {
        errors.status::<laravel::db::DatabaseError>(503);
    })
```

### 2. Using `context()`, `or_abort`, and `laravel::report()`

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

### 3. Structured Logging (`tracing`), Channels, and `RequestId`

Configure JSON output and multi-channel logging via environment variables:

```ini
LOG_CHANNEL=stderr,daily
LOG_LEVEL=info,app=debug,laravel::cache=debug
LOG_DAILY_LEVEL=warn
LOG_FORMAT=json
```

Laravel Rust wraps every HTTP request, console command, and queue job in a tracing span, so `tracing::info!` automatically attaches `request.id`, `method`, `path`, and `route`. You can also extract the request ID directly in a handler:

```rust
use laravel::http::RequestId;

pub async fn support_ping(id: RequestId) -> String {
    format!("Support reference ID: {id}")
}
```

> [!TIP]
> There is no `laravel::log::info!` macro in Laravel Rust. Always use `tracing::trace!`, `tracing::debug!`, `tracing::info!`, `tracing::warn!`, and `tracing::error!` directly.

### 4. Sending Logs and Traces to Sentry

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

## When to Use It, When Not To

| Scenario | What to Use | Why |
| --- | --- | --- |
| Domain rule violations | `thiserror::Error` + `#[derive(Status)]` | Reusable, testable, explicit HTTP status mapping |
| Quick 403/404/409 in handlers | `laravel::abort!` or `.or_abort(404)?` | Concise control flow |
| Optional/secondary API failure | `laravel::report(error)` + fallback | Keeps user request succeeding while recording the error |
| Unexpected runtime failures | Return `Err(...)`, avoid panics | Panics log as 500s; typed `Result` keeps context clean |

## Common Mistakes & Production Gotchas

> [!WARNING]
> Never leave `APP_DEBUG=true` in production. The debug page exposes stack traces, request payloads, and internal error messages to end users.

- **Calling `.unwrap()` in handlers:** Propagate errors with `?` and `.context("...")?` so structured JSON logs preserve the full `causes` chain.
- **String-interpolated log lines:** Prefer `tracing::info!(parcel.id = id, "Parcel failed")` over `format!` strings so log aggregators can index and alert on fields.
- **Writing daily files in containers:** On Docker or Laravel Cloud, prefer `LOG_CHANNEL=stderr` with `LOG_FORMAT=json` so your log collector ingests structured events directly.

## Try It Yourself (Mini Challenge)

Create a `DeliveryError` enum for DeshCourier's parcel delivery handler:
1. Add `AlreadyDelivered` (`#[status(409)]`) and `InvalidOtp` (`#[status(422)]`).
2. Use `.or_abort(404)?` when the parcel is missing, and log `tracing::info!(parcel.id = parcel.id, rider.id = rider.id, "Parcel delivered")` on success.

## Next Steps

- Learn events, queued listeners, and Reverb broadcasting: [Events and Broadcasting in Laravel Rust](/laravel-rust/events-and-broadcasting-in-laravel-rust)
- Learn file uploads, S3 disks, and signed URLs: [File Storage and Uploads in Laravel Rust](/laravel-rust/file-storage-and-uploads-in-laravel-rust)

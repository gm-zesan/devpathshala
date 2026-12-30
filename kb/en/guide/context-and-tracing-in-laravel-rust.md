---
id: "context-and-tracing-in-laravel-rust"
slug: "context-and-tracing-in-laravel-rust"
locale: "en"
translation_key: "context-and-tracing-in-laravel-rust"
title_bn: "Laravel Rust-এ কনটেক্সট ও OpenTelemetry ট্রেসিং: context::add, #[laravel::once] ও OTLP"
title_en: "Context and OpenTelemetry Tracing in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::context (add, add_hidden, on_finish), রিকোয়েস্ট-লেভেল মেমোইজেশন #[laravel::once] এবং OpenTelemetry OTLP ও কাস্টম স্প্যান ট্রেসিং শেখো।"
summary_en: "Propagate request metadata with laravel::context (add, add_hidden, on_finish), memoize per-request lookups via #[laravel::once], and export OpenTelemetry OTLP traces with custom spans in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "errors-logging"
tags: ["context", "tracing", "opentelemetry", "observability", "once", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["error-handling-and-logging-in-laravel-rust", "middleware-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - The Context"
    url: "https://laravel.com/rust/docs/context"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Tracing"
    url: "https://laravel.com/rust/docs/tracing"
    kind: "official-docs"
---

## What You Will Learn

- Attaching request-scoped metadata (`merchant_subdomain`, `hub_code`) via `laravel::context::add` and `add_hidden`.
- Memoizing expensive lookups per request with `#[laravel::once]` / `laravel::once_for` and running cleanup callbacks with `context::on_finish`.
- Exporting OpenTelemetry OTLP traces to Jaeger or Sentry with `features = ["opentelemetry"]` and custom `#[tracing::instrument]` spans.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Request context | `Context::add('merchant', $id)` | `laravel::context::add("merchant", id)` |
| Hidden context (excluded from logs) | `Context::addHidden('plan', 'pro')` | `context::add_hidden("plan", "pro")` |
| Per-request memoization | `once(fn () => ...)` | `#[laravel::once]` or `laravel::once_for(id, async |id| ...)` |
| Distributed tracing | Third-party OTel packages | Built-in `opentelemetry` feature + `OTEL_EXPORTER_OTLP_ENDPOINT` |

## Context & Tracing Pipeline

```mermaid
flowchart LR
    A["HTTP Request + traceparent header"] --> B["Middleware: context::add('merchant_subdomain', m)"]
    B --> C["Handler + #[tracing::instrument] spans"]
    C --> D["#[laravel::once] memoized DB call"]
    C --> E["OTLP Exporter -> Jaeger / Sentry"]
    C --> F["context::on_finish() cleanup after response"]
```

## When to Use Each Tool

| Feature | When to Use | When to Avoid |
|---|---|---|
| `context::add()` | Automatically tagging every log line with merchant or hub metadata | Storing secrets (use `add_hidden` instead) |
| `#[laravel::once]` | Deduplicating repeated DB reads within a single request | Caching across multiple requests (use `laravel::cache`) |
| OpenTelemetry OTLP | Pinpointing slow SQL or outbound HTTP spans in production | Exporting 100% of high-traffic requests unsampled (set `OTEL_TRACES_SAMPLER_ARG=0.1`) |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Tenant Context and `#[laravel::once]` Memoization

```rust
use laravel::context;
use laravel::http::{Next, middleware};
use laravel::prelude::*;

use crate::models::Merchant;

#[middleware]
pub async fn identify_merchant(request: Request, next: Next) -> Response {
    let subdomain = request.host().split('.').next().unwrap_or_default().to_owned();
    context::add("merchant_subdomain", subdomain);
    next.run(request).await
}

#[laravel::once]
pub async fn find_merchant_by_id(id: i64) -> laravel::Result<Option<Merchant>> {
    Merchant::find(id).await
}
```

### Step 2: OpenTelemetry OTLP and Custom Spans

Enable `features = ["opentelemetry"]` in `Cargo.toml` and set sampling in `.env`:

```ini
OTEL_SERVICE_NAME=deshcourier-api
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_TRACES_SAMPLER=parentbased_traceidratio
OTEL_TRACES_SAMPLER_ARG=0.1
```

Annotate key domain functions with `#[tracing::instrument(skip_all, ...)]` to inspect them in Jaeger or Sentry:

```rust
use crate::models::{Merchant, Parcel};

#[tracing::instrument(skip_all, fields(merchant.id = merchant.id))]
pub async fn pending_cod_parcels(merchant: &Merchant) -> laravel::Result<Vec<Parcel>> {
    Parcel::query()
        .filter(Parcel::merchant_id.eq(merchant.id) & Parcel::status.eq("in_transit"))
        .get()
        .await
}
```

## Production Gotchas & Debugging

- **Always use `skip_all` on `#[tracing::instrument]`:** Otherwise every parameter, including sensitive structs, gets recorded on the span.
- **Calling context helpers outside an app scope:** Context is only active inside requests, commands, jobs, `Application::scope`, or `laravel::task`.
- **Untrusted public `traceparent` headers:** Set `logging.continue_incoming_traces(false)` if you don't want external clients injecting trace IDs.

## Mini Challenge

In DeshCourier's `import_parcels` handler, create a temporary directory and register `context::on_finish` so the directory is always cleaned up at the end of the request even if an error occurs.

## Next Steps

- Build multilingual Bangla/English apps with localization: [Localization in Laravel Rust](/laravel-rust/localization-in-laravel-rust)

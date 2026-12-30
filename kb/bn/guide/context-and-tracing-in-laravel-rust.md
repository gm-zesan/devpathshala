---
id: "context-and-tracing-in-laravel-rust"
slug: "context-and-tracing-in-laravel-rust"
locale: "bn"
translation_key: "context-and-tracing-in-laravel-rust"
title_bn: "Laravel Rust-এ কনটেক্সট ও OpenTelemetry ট্রেসিং: context::add, #[laravel::once] ও OTLP"
title_en: "Context and OpenTelemetry Tracing in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::context (add, add_hidden, on_finish), রিকোয়েস্ট-লেভেল মেমোইজেশন #[laravel::once] এবং OpenTelemetry OTLP ও কাস্টম স্প্যান ট্রেসিং শেখো।"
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

## কী শিখবে

- `laravel::context::add` ও `add_hidden` দিয়ে রিকোয়েস্ট-স্কোপড মেটাডেটা (যেমন `merchant_id`, `hub_code`) লগ ও ডাউনস্ট্রিম সার্ভিসে ছড়িয়ে দেওয়া।
- `#[laravel::once]` ও `laravel::once_for` দিয়ে একই রিকোয়েস্টের ভেতর দামি কোয়েরি মেমোইজ করা এবং `context::on_finish` দিয়ে ক্লিনআপ হুক চালানো।
- `features = ["opentelemetry"]` চালু করে Jaeger বা Sentry-তে OTLP ডিস্ট্রিবিউটেড ট্রেস পাঠানো ও `#[tracing::instrument]` দিয়ে কাস্টম স্প্যান যোগ করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| রিকোয়েস্ট কনটেক্সট | `Context::add('merchant', $id)` | `laravel::context::add("merchant", id)` |
| হিডেন কনটেক্সট (লগে যাবে না) | `Context::addHidden('plan', 'pro')` | `context::add_hidden("plan", "pro")` |
| রিকোয়েস্ট-স্কোপড মেমোইজেশন | `once(fn () => ...)` | `#[laravel::once]` বা `laravel::once_for(id, async |id| ...)` |
| ডিস্ট্রিবিউটেড ট্রেসিং | থার্ড-পার্টি OTel প্যাকেজ | বিল্ট-ইন `opentelemetry` ফিচার + `OTEL_EXPORTER_OTLP_ENDPOINT` |

## কনটেক্সট ও ট্রেসিং পাইপলাইন

```mermaid
flowchart LR
    A["HTTP Request + traceparent হেডার"] --> B["Middleware: context::add('merchant', m)"]
    B --> C["Handler + #[tracing::instrument] স্প্যান"]
    C --> D["#[laravel::once] ক্যাশড DB কল"]
    C --> E["OTLP Exporter -> Jaeger / Sentry"]
    C --> F["Response শেষে context::on_finish() ক্লিনআপ"]
```

## কখন ব্যবহার করবে, কখন করবে না

| ফিচার | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `context::add()` | রিকোয়েস্ট আইডি, মার্চেন্ট স্লাগ বা হাব কোড সব লগ লাইনে স্বয়ংক্রিয়ভাবে যুক্ত করতে | পাসওয়ার্ড বা টোকেনের মতো সিক্রেট রাখতে (তা হলে `add_hidden` ব্যবহার করো) |
| `#[laravel::once]` | একই রিকোয়েস্টে একাধিক জায়গা থেকে কল হওয়া হেল্পার কোয়েরি একবারই চালাতে | রিকোয়েস্টের বাইরে দীর্ঘ সময় ক্যাশ করতে (সেখানে `laravel::cache` ব্যবহার করো) |
| OpenTelemetry OTLP | প্রোডাকশনে কোন SQL কোয়েরি বা HTTP কল রিকোয়েস্ট ধীর করছে তা ভিজ্যুয়ালি খুঁজতে | স্যাম্পলিং ছাড়া ১০০% হাই-ট্র্যাফিক ট্রেস পাঠাতে (`OTEL_TRACES_SAMPLER_ARG=0.1` দাও) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: টেন্যান্ট কনটেক্সট ও `#[laravel::once]` মেমোইজেশন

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

### ধাপ ২: OpenTelemetry OTLP ও কাস্টম স্প্যান

`Cargo.toml`-এ `features = ["opentelemetry"]` চালু করে `.env`-এ এন্ডপয়েন্ট ও ১০% স্যাম্পলিং বসাও:

```ini
OTEL_SERVICE_NAME=deshcourier-api
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_TRACES_SAMPLER=parentbased_traceidratio
OTEL_TRACES_SAMPLER_ARG=0.1
```

যেকোনো গুরুত্বপূর্ণ ফাংশনে `#[tracing::instrument]` যোগ করলেই সেটি ট্রেস টাইমলাইনে আলাদা স্প্যান হিসেবে দেখা যাবে:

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

## প্রোডাকশন গটচা ও ডিবাগিং

- **`skip_all` ছাড়া `#[tracing::instrument]`:** `skip_all` না দিলে ফাংশনের সব আর্গুমেন্ট (এমনকি বড় স্ট্রাক্ট বা সংবেদনশীল ডেটাও) স্প্যানে রেকর্ড হয়ে যাবে।
- **অ্যাপ কনটেক্সটের বাইরে `context` বা `url::route` কল:** শুধু HTTP রিকোয়েস্ট, কমান্ড, জব, `Application::scope` বা `laravel::task`-এর ভেতরেই কনটেক্সট সক্রিয় থাকে।
- **পাবলিক API-তে আনট্রাস্টেড ইনকামিং ট্রেস:** বাইরের ক্লায়েন্ট যেন তোমার ট্রেসিং সিস্টেম ফ্লাড না করে, তার জন্য `logging.continue_incoming_traces(false)` সেট করতে পারো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর `import_parcels` ফাংশনে একটি টেম্পোরারি ডিরেক্টরি তৈরি করো এবং `context::on_finish` রেজিস্টার করো যাতে ফাংশন সফল হোক বা এরর দিক, রিকোয়েস্ট শেষে ডিরেক্টরিটি অটোমেটিক ডিলিট হয়ে যায়।

## পরবর্তী ধাপ

- বাংলা ও ইংরেজি মাল্টি-লিঙ্গুয়াল লোকালাইজেশন শিখতে পড়ো: [Laravel Rust-এ লোকালাইজেশন](/laravel-rust/localization-in-laravel-rust)

---
id: "concurrency-tasks-and-processes-in-laravel-rust"
slug: "concurrency-tasks-and-processes-in-laravel-rust"
locale: "bn"
translation_key: "concurrency-tasks-and-processes-in-laravel-rust"
title_bn: "Laravel Rust-এ কনকারেন্সি, টাস্ক ও প্রসেস: task::try_join!, task::map ও process::run"
title_en: "Concurrency, Tasks, and External Processes in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ task::try_join!, task::select!, বাউন্ডেড task::map, task::timeout এবং Process::new দিয়ে নিরাপদ এক্সটার্নাল CLI প্রসেস ও টাইমআউট হ্যান্ডলিং শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "queues"
tags: ["concurrency", "tasks", "processes", "tokio", "timeouts", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["service-container-and-lifecycle-in-laravel-rust", "http-client-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Concurrency and Tasks"
    url: "https://laravel.com/rust/docs/tasks"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Processes"
    url: "https://laravel.com/rust/docs/processes"
    kind: "official-docs"
---

## কী শিখবে

- `task::try_join!` দিয়ে একাধিক ডাটাবেস কোয়েরি বা API কল একসাথে চালিয়ে লেটেন্সি অর্ধেক করা।
- `task::select!` (প্রথম রেসপন্স জেতা), `task::map(items, concurrency, ...)` (কনকারেন্সি সীমা বেঁধে দেওয়া) এবং `task::timeout()` ব্যবহার করা।
- `process::run(["git", ...])` ও `Process::new(...).path().timeout().idle_timeout()` দিয়ে নিরাপদভাবে (শেল ইনজেকশন ছাড়াই) এক্সটার্নাল বাইনারি চালানো।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| প্যারালাল কাজ | `Concurrency::run([...])` (নতুন PHP প্রসেস ফর্ক) | `task::try_join!(q1, q2)?` (হালকা Tokio গ্রিন টাস্ক) |
| সীমিত কনকারেন্সি | `Http::pool()` বা কাস্টম ব্যাচ | `task::map(items, 5, async |x| ...).await?` |
| এক্সটার্নাল কমান্ড | `Process::timeout(60)->run(['wkhtmltopdf', ...])` | `Process::new(["wkhtmltopdf", ...]).timeout(60.seconds()).run().await?` |
| ব্যর্থ হলে এরর | `->throw()` | `.ensure_successful()?` |

## কনকারেন্সি ও প্রসেস এক্সিকিউশন ফ্লো

```mermaid
flowchart LR
    A["Dashboard Handler"] --> B["task::try_join!"]
    B --> C["Query 1: Pending Parcels"]
    B --> D["Query 2: Today COD Total"]
    C --> E["একসাথে ফলাফল যুক্ত হয়ে রেসপন্স"]
    D --> E
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `task::try_join!` / `task::map` | ড্যাশবোর্ডে স্বাধীন ২-৫টি কোয়েরি বা পার্টনার API কল একসাথে চালাতে | দীর্ঘস্থায়ী জব যেগুলো সার্ভার রিস্টার্ট হলেও চলতে হবে (সেখানে Queues/Workflows ব্যবহার করো) |
| `Process::new(["cmd", arg])` | PDF লেবেল জেনারেটর, `ffmpeg`, `git` বা ব্যাকআপ স্ক্রিপ্ট নিরাপদ আর্গুমেন্ট অ্যারে দিয়ে চালাতে | ইউজার ইনপুট সরাসরি `Process::shell()`-এ কনক্যাটেনেট করতে (কমান্ড ইনজেকশন ঝুঁকি!) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `task::try_join!` ও বাউন্ডেড `task::map`

```rust
use laravel::db;
use laravel::http::client;
use laravel::prelude::*;
use laravel::task;
use serde_json::{Value, json};

pub async fn hub_overview() -> laravel::Result<Json<Value>> {
    let (parcels, riders) = task::try_join!(
        db::table("parcels").count(),
        db::table("riders").count(),
    )?;

    Ok(Json(json!({ "parcels": parcels, "riders": riders })))
}

pub async fn fetch_partner_hubs(codes: Vec<&str>) -> laravel::Result<Vec<Value>> {
    task::map(codes, 5, async |code| {
        client::get("https://partner.deshcourier.test/api/hubs/{code}")
            .url_parameters([("code", code)])
            .await?
            .json::<Value>()
    })
    .await
}
```

### ধাপ ২: `Process::new()` দিয়ে টাইমআউটসহ নিরাপদ প্রসেস রান

```rust
use laravel::prelude::*;
use laravel::process::{Process, ProcessTimedOut};

pub async fn generate_shipping_pdf(input_html: &str, output_pdf: &str) -> laravel::Result<()> {
    match Process::new(["wkhtmltopdf", input_html, output_pdf])
        .timeout(30.seconds())
        .idle_timeout(10.seconds())
        .run()
        .await
    {
        Ok(result) => {
            result.ensure_successful()?;
            Ok(())
        }
        Err(error) if error.downcast_ref::<ProcessTimedOut>().is_some() => {
            tracing::warn!(output_pdf, "PDF generator timed out");
            Err(error)
        }
        Err(error) => Err(error),
    }
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`tokio::spawn` সরাসরি ব্যবহার করা:** সাধারণ `tokio::spawn` Laravel-এর অ্যাপ্লিকেশন কনটেক্সট বহন করে না। ব্যাকগ্রাউন্ড টাস্কে `laravel::task` ব্যবহার করো।
- **`Process::shell()`-এ ইউজার ইনপুট:** পাইপ বা গ্লব দরকার না হলে সবসময় `Process::new(["cmd", arg1, arg2])` অ্যারে ফর্ম ব্যবহার করো।
- **`ensure_successful()` ভুলে যাওয়া:** এক্সটার্নাল প্রসেস নন-জিরো এক্সিট কোড দিলেও `run().await` `Ok(result)` দেয়; ব্যর্থতায় এরর পেতে `.ensure_successful()?` কল করো।

## নিজে চেষ্টা করো (Mini Challenge)

`task::timeout(2.seconds(), ...)` দিয়ে একটি পার্টনার রেট API কল র‍্যাপ করো যাতে ২ সেকেন্ডে উত্তর না এলে `cache::get::<String>("fallback_rates")` থেকে ক্যাশ করা রেট রিটার্ন করে।

## পরবর্তী ধাপ

- রিকোয়েস্ট কনটেক্সট, `#[laravel::once]` ও OpenTelemetry ট্রেসিং শিখতে পড়ো: [Laravel Rust-এ কনটেক্সট ও OpenTelemetry ট্রেসিং](/laravel-rust/context-and-tracing-in-laravel-rust)

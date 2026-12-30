---
id: "concurrency-tasks-and-processes-in-laravel-rust"
slug: "concurrency-tasks-and-processes-in-laravel-rust"
locale: "en"
translation_key: "concurrency-tasks-and-processes-in-laravel-rust"
title_bn: "Laravel Rust-এ কনকারেন্সি, টাস্ক ও প্রসেস: task::try_join!, task::map ও process::run"
title_en: "Concurrency, Tasks, and External Processes in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ task::try_join!, task::select!, বাউন্ডেড task::map, task::timeout এবং Process::new দিয়ে নিরাপদ এক্সটার্নাল CLI প্রসেস ও টাইমআউট হ্যান্ডলিং শেখো।"
summary_en: "Run concurrent async work with task::try_join!, task::select!, bounded task::map, and task::timeout, and execute external OS binaries safely with Process::new and idle timeouts in Laravel Rust (v0.7.0)."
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

## What You Will Learn

- Halving handler latency by running independent queries concurrently with `task::try_join!`.
- Racing futures with `task::select!`, bounding fan-out via `task::map(items, limit, ...)`, and capping latency with `task::timeout()`.
- Running external binaries safely without shell injection using `Process::new(["cmd", ...])`, `.timeout()`, `.idle_timeout()`, and `.ensure_successful()`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Parallel work | `Concurrency::run([...])` (forked PHP processes) | `task::try_join!(q1, q2)?` (lightweight Tokio tasks) |
| Bounded concurrency | `Http::pool()` or manual chunking | `task::map(items, 5, async |x| ...).await?` |
| External command | `Process::timeout(60)->run(['wkhtmltopdf', ...])` | `Process::new(["wkhtmltopdf", ...]).timeout(60.seconds()).run().await?` |
| Fail on non-zero exit | `->throw()` | `.ensure_successful()?` |

## Concurrency & Process Flow

```mermaid
flowchart LR
    A["Dashboard Handler"] --> B["task::try_join!"]
    B --> C["Query 1: Pending Parcels"]
    B --> D["Query 2: Active Riders"]
    C --> E["Join results into single JSON response"]
    D --> E
```

## When to Use Each Tool

| Tool | When to Use | When to Avoid |
|---|---|---|
| `task::try_join!` / `task::map` | Fanning out 2-5 independent DB or API reads inside one request | Durable work that must survive server restarts (use Queues or Workflows) |
| `Process::new(["cmd", arg])` | Running PDF generators, `ffmpeg`, `git`, or backup scripts with safe argument arrays | Interpolating user input into `Process::shell()` (command injection risk) |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: `task::try_join!` and Bounded `task::map`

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

### Step 2: Safe External Processes with `Process::new()`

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

## Production Gotchas & Debugging

- **Avoid raw `tokio::spawn`:** Raw Tokio tasks lose Laravel's application context. Use `laravel::task` helpers instead.
- **Never interpolate untrusted text into `Process::shell()`:** Prefer `Process::new(["cmd", arg1, arg2])` to prevent shell injection.
- **Check exit status with `.ensure_successful()?`:** Non-zero exit codes still return `Ok(result)` until checked.

## Mini Challenge

Wrap a partner shipping-rate API call in `task::timeout(2.seconds(), ...)` so that on timeout it falls back cleanly to `cache::get::<String>("fallback_rates")`.

## Next Steps

- Learn request context, `#[laravel::once]`, and OpenTelemetry tracing: [Context and OpenTelemetry Tracing in Laravel Rust](/laravel-rust/context-and-tracing-in-laravel-rust)

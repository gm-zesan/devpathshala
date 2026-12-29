---
id: "build-an-uptime-monitor-with-laravel-rust"
slug: "build-an-uptime-monitor-with-laravel-rust"
locale: "en"
translation_key: "build-an-uptime-monitor-with-laravel-rust"
title_bn: "Laravel Rust দিয়ে Uptime Monitor তৈরি: হাব ওয়েবহুক হেলথ চেকার (Step-by-Step প্রোজেক্ট)"
title_en: "Build an Uptime Monitor with Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ DeshCourier-এর পার্টনার ওয়েবহুক ও হাব সার্ভিসের জন্য একটি পূর্ণাঙ্গ Uptime Monitor বানাও: মাইগ্রেশন, মডেল, HTTP ক্লায়েন্ট পিং, শিডিউলার, নোটিফিকেশন ও টেস্ট।"
summary_en: "Build a production-grade webhook uptime monitor in Laravel Rust (v0.7.0) combining migrations, typed models, HTTP client checks, queued fan-out, task scheduling, and failure threshold alerts."
content_type: "project-tutorial"
track: "laravel-rust"
category: "project-tutorial"
tags: ["project", "uptime-monitor", "http-client", "scheduling", "queues", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 12
prerequisites: ["migrations-and-the-database-in-laravel-rust", "task-scheduling-in-laravel-rust", "queues-and-jobs-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - HTTP Client"
    url: "https://laravel.com/rust/docs/http-client"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Task Scheduling"
    url: "https://laravel.com/rust/docs/scheduling"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/http-client.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/http-client.md"
    kind: "github"
---

## What You'll Learn

- Combining migrations, typed models, the HTTP client, queued jobs, and task scheduling in one Laravel Rust (v0.7.0) application.
- Polling DeshCourier partner merchant webhooks (`Endpoint`) every minute and recording latency and HTTP status in `check_results`.
- Using a 3-consecutive-failure threshold so transient network blips do not spam alerts.
- Designing the check loop so it stays fast and testable with `client::fake()`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Rust Uptime Monitor)

| Component | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| Outbound HTTP ping | `Http::timeout(5)->get($url)` | `client::get(&url).timeout(5.seconds()).await` |
| Periodic check | `Schedule::job(CheckEndpoints)->everyMinute()` | `#[schedule::tasks]` + `schedule.call(...).every_minute()` |
| Concurrent checks | Multiple PHP-FPM/queue workers | Async Tokio queue workers in a single binary |
| Network mocking | `Http::fake([...])` | `client::fake()` |

```mermaid
flowchart LR
    A["#[schedule::tasks] every_minute()"] --> B["Query active DeshCourier Endpoints"]
    B --> C["Dispatch CheckEndpointJob per URL"]
    C --> D["laravel::http::client::get(url)"]
    D --> E["Save status_code & latency_ms to check_results"]
    E --> F{"3 consecutive failures?"}
    F -->|"Yes"| G["Queue EndpointDownNotification"]
    F -->|"No"| H["Update last_checked_at"]
```

## Step-by-Step Implementation (DeshCourier Partner Webhook Monitor)

### 1. Creating the Migrations

Create two tables: `endpoints` for monitored merchant webhook URLs and `check_results` for individual probe logs.

```rust
// database/migrations/2026_12_29_000001_create_endpoints_table.rs
use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("endpoints", |table| {
            table.id();
            table.string("name");
            table.string("url").unique();
            table.integer("consecutive_failures").default(0);
            table.boolean("is_down").default(false);
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("check_results", |table| {
            table.id();
            table.foreign_id("endpoint_id").constrained("endpoints").cascade_on_delete();
            table.integer("status_code").nullable();
            table.integer("latency_ms");
            table.boolean("ok");
            table.timestamp("checked_at");
        })
        .await
}
```

### 2. Typed Models and the Queued Probe Job

```rust
// src/jobs/check_endpoint.rs
use std::time::Instant;

use laravel::http::client;
use laravel::model::{create, update};
use laravel::queue::{Job, Queueable};
use laravel::time::ToSpan;

use crate::models::{CheckResult, Endpoint};

#[derive(Queueable)]
pub struct CheckEndpointJob {
    pub endpoint_id: i64,
}

impl Job for CheckEndpointJob {
    async fn handle(self) -> laravel::Result<()> {
        let mut endpoint = Endpoint::find_or_fail(self.endpoint_id).await?;
        let started = Instant::now();

        let outcome = client::get(&endpoint.url)
            .timeout(5.seconds())
            .await;

        let latency_ms = started.elapsed().as_millis() as i32;
        let (status_code, ok) = match outcome {
            Ok(res) => (Some(res.status().as_u16() as i32), res.status().is_success()),
            Err(_) => (None, false),
        };

        create!(CheckResult {
            endpoint_id: endpoint.id,
            status_code,
            latency_ms,
            ok,
            checked_at: laravel::now(),
        })
        .await?;

        let failures = if ok { 0 } else { endpoint.consecutive_failures + 1 };
        let is_down = failures >= 3;

        update!(endpoint {
            consecutive_failures: failures,
            is_down,
        })
        .await?;

        if is_down && failures == 3 {
            tracing::warn!(endpoint.id = endpoint.id, url = %endpoint.url, "Endpoint marked DOWN");
        }

        Ok(())
    }
}
```

### 3. Fanning Out Checks Every Minute via the Scheduler

```rust
// src/console/schedule.rs
use laravel::queue;
use laravel::schedule::{self, Schedule};

use crate::jobs::check_endpoint::CheckEndpointJob;
use crate::models::Endpoint;

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule
        .call(dispatch_endpoint_checks)
        .name("uptime:dispatch-checks")
        .every_minute()
        .without_overlapping()
        .on_one_server();
}

async fn dispatch_endpoint_checks() -> laravel::Result<()> {
    let endpoints = Endpoint::all().await?;

    for ep in endpoints {
        queue::dispatch(CheckEndpointJob { endpoint_id: ep.id })
            .on_queue("uptime")
            .await?;
    }

    Ok(())
}
```

### 4. Exposing a JSON Status Handler

```rust
// src/http/handlers/endpoints.rs
use laravel::prelude::*;

use crate::models::Endpoint;

pub async fn index() -> laravel::Result<Json<Vec<Endpoint>>> {
    let endpoints = Endpoint::query()
        .order_by(Endpoint::is_down.desc())
        .get()
        .await?;

    Ok(Json(endpoints))
}
```

## When to Use It, When Not To

| Design Choice | Recommended Approach | Why |
| --- | --- | --- |
| Polling 500 URLs every minute | Fan out one Queue Job per URL from the scheduler | One slow host cannot stall the remaining 499 checks |
| Alerting on first timeout | Wait for 3 consecutive failures | Eliminates alert fatigue from brief packet loss |
| Outbound request timeout | Explicit 5-second timeout | Prevents hung upstream sockets from tying up workers |

## Common Mistakes & Production Gotchas

> [!WARNING]
> Never loop through 100 URLs with serial `client::get().await` calls inside the scheduler callback. A single 30-second hang will delay every subsequent check; always fan out through `queue::dispatch`.

- **Unbounded `check_results` table growth:** Checking 100 URLs per minute inserts 144,000 rows per day. Schedule a daily pruning task to delete rows older than 30 days.
- **SSRF exposure:** If users can register arbitrary URLs, reject loopback and private IP ranges (`127.0.0.1`, `169.254.169.254`, `10.0.0.0/8`) before issuing outbound requests.

## Try It Yourself (Mini Challenge)

Add recovery notifications to this Uptime Monitor:
1. When `endpoint.is_down` transitions from `true` to `false`, dispatch an `EndpointRecovered` event.
2. Add `GET /api/endpoints/{endpoint}/checks` returning the 50 most recent `CheckResult` records.

## Next Steps

- Learn how to migrate an existing PHP app route by route: [Migrating a Laravel PHP App to Laravel Rust](/laravel-rust/migrating-a-laravel-php-app-to-laravel-rust)
- Benchmark your endpoints scientifically with k6: [Benchmark Your Laravel App with k6](/laravel-rust/benchmark-your-laravel-app-with-k6)

---
id: "build-an-uptime-monitor-with-laravel-rust"
slug: "build-an-uptime-monitor-with-laravel-rust"
locale: "bn"
translation_key: "build-an-uptime-monitor-with-laravel-rust"
title_bn: "Laravel Rust দিয়ে Uptime Monitor তৈরি: হাব ওয়েবহুক হেলথ চেকার (Step-by-Step প্রোজেক্ট)"
title_en: "Build an Uptime Monitor with Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ DeshCourier-এর পার্টনার ওয়েবহুক ও হাব সার্ভিসের জন্য একটি পূর্ণাঙ্গ Uptime Monitor বানাও: মাইগ্রেশন, মডেল, HTTP ক্লায়েন্ট পিং, শিডিউলার, নোটিফিকেশন ও টেস্ট।"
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

## কী শিখবে

- Laravel Rust v0.7.0-এর একাধিক ফিচার (Migrations, Typed Models, HTTP Client, Queues, Task Scheduling, Testing) একসাথে জোড়া দিয়ে একটি প্রোডাকশন-মানের Uptime Monitor তৈরি করা।
- DeshCourier-এর পার্টনার মার্চেন্ট ওয়েবহুক (`Endpoint`) প্রতি মিনিটে অ্যাসিঙ্কভাবে চেক করে `CheckResult` লগ করা।
- পরপর 3 বার ফেইল হলেই শুধু অ্যালার্ট পাঠানোর স্টেট মেশিন, যাতে ফ্ল্যাপিং ওয়েবহুকে অযথা স্প্যাম না হয়।
- `http::client::fake()` দিয়ে বাইরের নেটওয়ার্ক ছাড়াই পুরো মনিটর টেস্ট করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust Uptime Monitor)

| অংশ | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| আউটবাউন্ড পিং | `Http::timeout(5)->get($url)` | `client::get(&url).timeout(5.seconds()).await` |
| পিরিয়ডিক চেক | `Schedule::job(CheckEndpoints)->everyMinute()` | `#[schedule::tasks]` + `schedule.call(...).every_minute()` |
| প্যারালাল চেক | একাধিক PHP-FPM/Queue ওয়ার্কার | সিঙ্গল বাইনারিতে Tokio অ্যাসিঙ্ক কিউ জব |
| নেটওয়ার্ক মকিং | `Http::fake([...])` | `client::fake()` |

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

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier Partner Webhook Monitor)

### ১. মাইগ্রেশন তৈরি করা

দুটি টেবিল তৈরি করো: `endpoints` (যেসব মার্চেন্ট ওয়েবহুক মনিটর হবে) এবং `check_results` (প্রতিটি চেকের ল্যাটেন্সি ও স্ট্যাটাস)।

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

### ২. টাইপড মডেল ও কিউড চেক জব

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

### ৩. শিডিউলার থেকে প্রতি মিনিটে জব ফ্যান-আউট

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

### ৪. JSON স্ট্যাটাস API হ্যান্ডলার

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

## কখন ব্যবহার করবে, কখন করবে না

| ডিজাইন সিদ্ধান্ত | সঠিক উপায় | কেন |
| --- | --- | --- |
| 500টি URL প্রতি মিনিটে পিং করা | শিডিউলার থেকে প্রতি URL-এর জন্য আলাদা Queue Job | একটি ধীর URL বাকি 499টি চেককে আটকে রাখবে না |
| প্রথম ফেইলেই অ্যালার্ট | না, কমপক্ষে 3 বার ধারাবাহিক ফেইল | নেটওয়ার্কের ক্ষণিকের ঝাঁকুনিতে মিথ্যা অ্যালার্ট বন্ধ হয় |
| পিং টাইমআউট | 5 সেকেন্ডের স্পষ্ট টাইমআউট | ঝুলে থাকা সার্ভার ওয়ার্কার স্লট আটকে রাখতে পারে না |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!WARNING]
> কখনোই শিডিউলারের ভেতর লুপ চালিয়ে 100টা URL-এ সিরিয়াল `client::get().await` কোরো না। একটি সার্ভার 30 সেকেন্ড হ্যাং করলে পুরো শিডিউল পিছিয়ে যাবে; সবসময় `queue::dispatch` দিয়ে ফ্যান-আউট করো।

- **`check_results` টেবিল আনলিমিটেড বড় হওয়া:** প্রতি মিনিটে 100টা URL চেক করলে দিনে 1,44,000 রো জমবে। 30 দিনের পুরনো রো মুছে ফেলার জন্য একটি দৈনিক প্রুনিং টাস্ক শিডিউল করো।
- **SSRF ঝুঁকি:** ইউজার যদি নিজের URL যোগ করতে পারে, তবে প্রাইভেট IP (`127.0.0.1`, `169.254.169.254`, `10.0.0.0/8`) ব্লক করে ভ্যালিডেট করো।

## নিজে চেষ্টা করো (Mini Challenge)

এই Uptime Monitor-এ রিকভারি নোটিফিকেশন যোগ করো:
1. যখন `endpoint.is_down` আগে `true` ছিল এবং এখন `ok == true` আসে, তখন `EndpointRecovered` ইভেন্ট ডিসপ্যাচ করো।
2. `GET /api/endpoints/{endpoint}/checks` রাউট যোগ করো যা সর্বশেষ 50টি `CheckResult` রিটার্ন করবে।

## পরবর্তী ধাপ

- তোমার বিদ্যমান Laravel PHP অ্যাপকে ধাপে ধাপে Rust-এ নেওয়ার কৌশল পড়ো: [Laravel PHP অ্যাপকে Laravel Rust-এ মাইগ্রেট করা](/laravel-rust/migrating-a-laravel-php-app-to-laravel-rust)
- k6 দিয়ে তোমার অ্যাপের পারফরম্যান্স মাপতে পড়ো: [k6 দিয়ে Laravel অ্যাপ বেঞ্চমার্ক করা](/laravel-rust/benchmark-your-laravel-app-with-k6)

---
id: "task-scheduling-in-laravel-rust"
slug: "task-scheduling-in-laravel-rust"
locale: "en"
translation_key: "task-scheduling-in-laravel-rust"
title_bn: "Laravel Rust-এ টাস্ক শিডিউলিং: #[schedule::tasks], ওভারল্যাপ লক ও মাল্টি-সার্ভার ক্রন"
title_en: "Task Scheduling in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[schedule::tasks], schedule.call/command/job, without_overlapping(), on_one_server(), schedule:work, schedule:interrupt এবং TaskResult হুক শেখো।"
summary_en: "Learn code-first cron scheduling in Laravel Rust (v0.7.0) with #[schedule::tasks], schedule.call/command/job, without_overlapping(), on_one_server(), schedule:work, schedule:interrupt, and TaskResult hooks."
content_type: "guide"
track: "laravel-rust"
category: "scheduling"
tags: ["scheduling", "cron", "queues", "production", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["queues-and-jobs-in-laravel-rust", "caching-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Task Scheduling"
    url: "https://laravel.com/rust/docs/scheduling"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/scheduling.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/scheduling.md"
    kind: "github"
---

## What You'll Learn

- Defining every recurring job in version-controlled Rust code via `#[schedule::tasks]` instead of juggling server crontabs.
- Scheduling async callbacks (`schedule.call`), console commands (`schedule.command`), queued jobs (`schedule.job`), and binaries (`schedule.exec`).
- Preventing duplicate runs with `without_overlapping()` and `on_one_server()`, and stopping sub-minute tasks on deploy with `schedule:interrupt`.
- Wiring `before`, `on_success`, and `on_failure` hooks and testing locally with `laravel schedule:work` and `laravel schedule:list`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| Register schedule | `Schedule::call(...)` in `routes/console.php` | `#[schedule::tasks] fn schedule(schedule: &mut Schedule)` |
| Schedule queued job | `Schedule::job(new DigestJob)->daily()` | `schedule.job(DigestJob).daily()` |
| Prevent overlap | `->withoutOverlapping()` | `.without_overlapping()` |
| Single server lock | `->onOneServer()` | `.on_one_server()` |
| Local dev runner | `php artisan schedule:work` | `laravel schedule:work` |
| Production cron | `* * * * * php artisan schedule:run` | `* * * * * ./your-app schedule:run` |

```mermaid
flowchart LR
    A["System Cron every minute"] --> B["./deshcourier schedule:run"]
    B --> C{"Check due tasks in #[schedule::tasks]"}
    C --> D{"without_overlapping / on_one_server?"}
    D -->|"Acquire shared Redis/DB lock"| E["Execute call / command / job"]
    D -->|"Lock held by another server"| F["Skip cleanly"]
    E --> G["Fire on_success / on_failure hooks"]
```

## Step-by-Step Implementation (DeshCourier Domain)

In DeshCourier, we dispatch weekly merchant COD payouts at 23:30, check for overdue parcels every minute without overlapping runs, and gracefully stop sub-minute loops during deployments.

### 1. Defining Tasks with `#[schedule::tasks]`

```rust
// src/console/schedule.rs
use laravel::db;
use laravel::event::Event;
use laravel::schedule::{self, Schedule, TaskResult, Weekday};

use crate::jobs::BuildMerchantCodPayouts;

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    // Use a shared cache store so locks work across multiple app servers
    schedule.use_cache("redis");

    // 1. Async function with explicit name and overlap lock
    schedule
        .call(flag_overdue_parcels)
        .name("parcels:flag-overdue")
        .every_minute()
        .without_overlapping()
        .on_one_server();

    // 2. Queued job on a dedicated queue every weekday night
    schedule
        .job(BuildMerchantCodPayouts)
        .on_connection("redis")
        .on_queue("settlements")
        .weekly_on(Weekday::Thursday, "23:30")
        .environments(["production"]);

    // 3. Console command with lifecycle hooks
    schedule
        .command("hubs:reconcile --strict")
        .daily_at("02:00")
        .on_one_server()
        .on_success(async |result: Event<TaskResult>| {
            tracing::info!(duration = %result.duration, "Hub reconciliation succeeded");
        })
        .on_failure(async |result: Event<TaskResult>| {
            tracing::error!(error = ?result.error, "Hub reconciliation failed");
        });
}

async fn flag_overdue_parcels() -> laravel::Result<()> {
    db::table("parcels")
        .where_eq("status", "in_transit")
        .update(&[("overdue", true)])
        .await?;

    Ok(())
}
```

### 2. Local Development and Inspecting Tasks

Run the scheduler locally without editing your machine's crontab:

```bash
laravel schedule:list
laravel schedule:work
```

### 3. Production Cron and `schedule:interrupt` on Deploy

On a VPS, a single crontab entry runs every due task:

```cron
* * * * * cd /srv/deshcourier && ./deshcourier schedule:run >> /dev/null 2>&1
```

In your deployment script, after placing the new binary, signal running sub-minute loops to finish and exit:

```bash
./deshcourier schedule:interrupt
```

> [!NOTE]
> When deploying on Laravel Cloud, you do not need a manual crontab entry; Cloud manages and runs the scheduler automatically.

## When to Use It, When Not To

| Workload | Best Choice | Why |
| --- | --- | --- |
| Periodic job dispatch or DB cleanup | `#[schedule::tasks]` + `schedule.job()` | Version-controlled, observable, lock-safe |
| Request-triggered async work | Queue Job directly | Executes immediately without waiting for a minute tick |
| Long-running multi-step payment/delivery flow | Durable Workflows | Persisted step history and crash recovery |

## Common Mistakes & Production Gotchas

> [!WARNING]
> Always attach `.name("...")` to `schedule.call(...)` tasks that use `without_overlapping()` or `on_one_server()` so the lock key is stable and explicit.

- **Using `memory` cache for `on_one_server()`:** An in-memory cache is process-local. Both `on_one_server()` and `schedule:interrupt` require a shared store like `redis` or `database` via `schedule.use_cache(...)`.
- **Ignoring server timezones:** If reports must run on `Asia/Dhaka` business hours on a UTC server, check timezone constraints explicitly with `laravel::now().in_tz("Asia/Dhaka")?`.
- **Losing external command stdout:** Console output from commands and shell tasks is discarded by default; attach `.send_output_to(...)` or `.append_output_to(...)` when you need it.

## Try It Yourself (Mini Challenge)

Add two tasks to DeshCourier's `#[schedule::tasks]` function:
1. Run `sync_courier_tracking` every 5 minutes, named `"tracking:sync"`, with `without_overlapping()`.
2. Dispatch `SendMerchantDailySummary` to the `"reports"` queue daily at `"09:00"` only in `"production"`.

## Next Steps

- Deploy your compiled binary, migrations, and scheduler to Laravel Cloud: [Deploying Laravel Rust to Laravel Cloud](/laravel-rust/deploying-laravel-rust-to-laravel-cloud)
- Reclaim gigabytes of disk space from Cargo build artifacts: [Shrinking Your Laravel Rust Target Folder](/laravel-rust/laravel-rust-target-folder-disk-space)

---
id: "task-scheduling-in-laravel-rust"
slug: "task-scheduling-in-laravel-rust"
locale: "bn"
translation_key: "task-scheduling-in-laravel-rust"
title_bn: "Laravel Rust-এ টাস্ক শিডিউলিং: #[schedule::tasks], ওভারল্যাপ লক ও মাল্টি-সার্ভার ক্রন"
title_en: "Task Scheduling in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[schedule::tasks], schedule.call/command/job, without_overlapping(), on_one_server(), schedule:work, schedule:interrupt এবং TaskResult হুক শেখো।"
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

## কী শিখবে

- সার্ভারে ডজনখানেক আলাদা crontab এন্ট্রি না লিখে `#[schedule::tasks]` দিয়ে কোডেই সব শিডিউলড টাস্ক ডিফাইন করা।
- `schedule.call(...)`, `schedule.command(...)`, `schedule.job(...)` এবং `schedule.exec(...)` দিয়ে কাজ শিডিউল করা।
- `without_overlapping()` ও `on_one_server()` দিয়ে ডুপ্লিকেট রান আটকানো, এবং ডিপ্লয়ের সময় `schedule:interrupt` ব্যবহার।
- `before`, `on_success`, `on_failure` হুক এবং `laravel schedule:work` / `laravel schedule:list` দিয়ে লোকাল ডিবাগিং।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| শিডিউল রেজিস্ট্রেশন | `routes/console.php`-এ `Schedule::call(...)` | `#[schedule::tasks] fn schedule(schedule: &mut Schedule)` |
| কিউ জব শিডিউল | `Schedule::job(new DigestJob)->daily()` | `schedule.job(DigestJob).daily()` |
| ওভারল্যাপ লক | `->withoutOverlapping()` | `.without_overlapping()` |
| এক সার্ভারে রান | `->onOneServer()` | `.on_one_server()` |
| লোকাল ডেভ রানার | `php artisan schedule:work` | `laravel schedule:work` |
| প্রোডাকশন ক্রন | `* * * * * php artisan schedule:run` | `* * * * * ./your-app schedule:run` |

```mermaid
flowchart LR
    A["System Cron every minute"] --> B["./deshcourier schedule:run"]
    B --> C{"Check due tasks in #[schedule::tasks]"}
    C --> D{"without_overlapping / on_one_server?"}
    D -->|"Acquire shared Redis/DB lock"| E["Execute call / command / job"]
    D -->|"Lock held by another server"| F["Skip cleanly"]
    E --> G["Fire on_success / on_failure hooks"]
```

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

DeshCourier-এ প্রতিদিন রাত 11:30-এ হাবগুলোর COD সেটেলমেন্ট জব কিউতে দিতে হবে, প্রতি মিনিটে আটকে থাকা পার্সেলের অ্যালার্ট চেক করতে হবে যেন আগের রান শেষ না হলে নতুন রান শুরু না হয়, আর নতুন বাইনারি ডিপ্লয়ের পর সাব-মিনিট টাস্কগুলো নিরাপদে থামাতে হবে।

### ১. `#[schedule::tasks]` দিয়ে শিডিউল ডিফাইন করা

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

### ২. লোকাল ডেভেলপমেন্ট ও টাস্ক তালিকা দেখা

লোকালে ক্রন কনফিগার না করেই প্রতি মিনিটে শিডিউলার চালাতে:

```bash
laravel schedule:list
laravel schedule:work
```

### ৩. প্রোডাকশন ক্রন ও জিরো-ডাউনটাইম ডিপ্লয়ে `schedule:interrupt`

VPS-এ মাত্র একটি crontab এন্ট্রি যথেষ্ট:

```cron
* * * * * cd /srv/deshcourier && ./deshcourier schedule:run >> /dev/null 2>&1
```

ডিপ্লয়মেন্ট স্ক্রিপ্টে নতুন বাইনারি বসানোর পর সাব-মিনিট টাস্কগুলোকে পুরনো বিল্ডে চলতে না দিয়ে থামাতে:

```bash
./deshcourier schedule:interrupt
```

> [!NOTE]
> Laravel Cloud-এ ডিপ্লয় করলে ম্যানুয়াল crontab লেখার দরকার পড়ে না; Cloud ড্যাশবোর্ড থেকেই শিডিউলার চালু করা যায়।

## কখন ব্যবহার করবে, কখন করবে না

| কাজ | কী ব্যবহার করবে | কেন |
| --- | --- | --- |
| নির্দিষ্ট সময়ে জব ডিসপ্যাচ বা ডাটাবেস ক্লিনআপ | `#[schedule::tasks]` + `schedule.job()` | ভার্সন-কন্ট্রোলড, সহজ মনিটরিং ও লকিং |
| রিকোয়েস্ট-ট্রিগারড ব্যাকগ্রাউন্ড কাজ | সরাসরি Queue Job | ক্রন পোলিং ছাড়াই তৎক্ষণাৎ চলে |
| দীর্ঘ মাল্টি-স্টেপ পেমেন্ট/রাইডার ফ্লো | Durable Workflows | ধাপভিত্তিক স্টেট ও রিট্রাই হিস্ট্রি থাকে |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!WARNING]
> `schedule.call(...)` ক্লোজার বা ফাংশনে `without_overlapping()` বা `on_one_server()` ব্যবহার করলে অবশ্যই `.name("...")` দাও। নাম ছাড়া লক কী অস্পষ্ট হতে পারে।

- **`memory` ক্যাশ স্টোরে `on_one_server()` চালানো:** ইন-মেমোরি ক্যাশ শুধু একটি প্রসেসের ভেতর থাকে। মাল্টি-সার্ভার লক এবং `schedule:interrupt` কাজ করতে হলে `schedule.use_cache("redis")` বা `"database"` ব্যবহার করো।
- **টাইমজোন ভুলে যাওয়া:** বাংলাদেশের হাব রিপোর্ট যদি ঢাকা সময়ে (`Asia/Dhaka`) চালাতে হয়, তবে UTC সার্ভার ঘড়ির বদলে স্পষ্ট টাইমজোন কনস্ট্রেইন্ট (`laravel::now().in_tz("Asia/Dhaka")?`) যাচাই করো।
- **কমান্ডের আউটপুট হারিয়ে যাওয়া:** বাইরের স্ক্রিপ্ট বা কমান্ডের stdout সংরক্ষণ করতে চাইলে `.send_output_to("storage/logs/reconcile.log")` বা `.append_output_to(...)` যোগ করো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য `#[schedule::tasks]` ফাংশনে দুটি টাস্ক যোগ করো:
1. প্রতি 5 মিনিটে `sync_courier_tracking` ফাংশন চলবে, নাম হবে `"tracking:sync"`, এবং `without_overlapping()` লক থাকবে।
2. প্রতিদিন সকাল 09:00-এ `SendMerchantDailySummary` জব `"reports"` কিউতে ডিসপ্যাচ হবে শুধু `"production"` এনভায়রনমেন্টে।

## পরবর্তী ধাপ

- Laravel Cloud-এ বাইনারি, মাইগ্রেশন ও শিডিউলার ডিপ্লয় করতে পড়ো: [Laravel Cloud-এ Laravel Rust ডিপ্লয় করা](/laravel-rust/deploying-laravel-rust-to-laravel-cloud)
- লোকাল মেশিনে Cargo `target` ফোল্ডারের ডিস্ক স্পেস কমাতে পড়ো: [Laravel Rust-এ target ফোল্ডারের ডিস্ক স্পেস কমানো](/laravel-rust/laravel-rust-target-folder-disk-space)

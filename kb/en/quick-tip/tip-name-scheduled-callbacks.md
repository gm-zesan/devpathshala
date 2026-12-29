---
id: "tip-name-scheduled-callbacks"
slug: "tip-name-scheduled-callbacks"
locale: "en"
translation_key: "tip-name-scheduled-callbacks"
title_bn: "on_one_runner বা without_overlapping দেওয়ার আগে Scheduled Callback-এর নাম দাও"
title_en: "Name a scheduled callback before locking it"
summary_bn: "মাল্টি-সার্ভার শিডিউলারে on_one_runner() ও without_overlapping() স্থায়ী লক কী চায়, তাই schedule.call(...)-এ অবশ্যই .name('...') দাও।"
summary_en: "Multi-server schedulers require a persistent lock key for on_one_runner() and without_overlapping(), so you must provide a .name('...') in your schedule.call(...) chain."
content_type: "quick-tip"
track: "laravel-rust"
category: "queues"
tags: ["scheduling", "queues", "locks", "laravel-rust", "quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Task Scheduling (Naming tasks)"
    url: "https://laravel.com/rust/docs/scheduling#naming-tasks"
    kind: "official-docs"
---

# Name a scheduled callback before locking it

**Problem:** You are running `schedule:run` across two servers and notice that using `on_one_runner()` fails to create a persistent lock key because the Rust callback function lacks a name.

```rust
schedule
    .call(sync_hub_cod_totals)
    .name("deshcourier-sync-hub-cod")
    .every_minute()
    .without_overlapping()
    .on_one_runner();
```

**Why this matters:** Both `on_one_runner()` and `without_overlapping()` coordinate across servers using a shared cache lock. Since the type name of a Rust function can change depending on your build, you must explicitly provide a `.name("...")` to ensure the lock key remains consistent.

> [!TIP]
> If a task might take longer than 1 minute, chain `without_overlapping()` alongside `on_one_runner()`, as `on_one_runner` only prevents duplicates within the same minute.

**Official Docs:** [Task Scheduling - Running on one runner](https://laravel.com/rust/docs/scheduling#running-on-one-runner)

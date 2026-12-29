---
id: "tip-jobs-try-once"
slug: "tip-jobs-try-once"
locale: "en"
translation_key: "tip-jobs-try-once"
title_bn: "না বললে Queue Job মাত্র একবারই চেষ্টা করে (ডিফল্ট tries = 1)"
title_en: "Jobs try once unless you say otherwise"
summary_bn: "Laravel Rust-এ কোনো জব এরর দিলে ডিফল্টভাবে রিট্রাই হয় না; এক্সটার্নাল API বা ওয়েবহুক জবে অবশ্যই tries বা retry_for এবং backoff সেট করো।"
summary_en: "In Laravel Rust, jobs do not retry by default if they fail. For external APIs or webhooks, always configure tries or retry_for and backoff."
content_type: "quick-tip"
track: "laravel-rust"
category: "queues"
tags: ["queues", "retries", "backoff", "laravel-rust", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Queues (Retries and timeouts)"
    url: "https://laravel.com/rust/docs/queues#retries-and-timeouts"
    kind: "official-docs"
---

# Jobs try once unless you say otherwise (Default tries = 1)

**Problem:** When a partner courier webhook or SMS gateway times out for even 2 seconds, your job moves directly to `failed_jobs` without any retries.

```rust
use laravel::prelude::*;
use laravel::queue::{Queueable, job};

#[derive(Queueable)]
pub struct PushWaybillToPartner {
    pub parcel_id: i64,
}

#[job(
    name = "deshcourier.push-waybill",
    tries = 4,
    backoff = [10.seconds(), 1.minutes(), 5.minutes()],
)]
impl PushWaybillToPartner {
    async fn handle(self) -> laravel::Result<()> {
        // Call partner courier API...
        Ok(())
    }
}
```

**Why this works:** In Laravel Rust, the default `tries` value is 1. This means if a job encounters an error or panics, it will not automatically retry. You must explicitly define `tries` (or use `retry_for = 1.hours()` for a specific time window) and provide a `backoff` array to ensure the job retries with appropriate delays.

> [!TIP]
> The last value in the `backoff` list will be repeated for all subsequent retries.

**Official Docs:** [Queues - Retries and timeouts](https://laravel.com/rust/docs/queues#retries-and-timeouts)

---
id: "tip-jobs-try-once"
slug: "tip-jobs-try-once"
locale: "bn"
translation_key: "tip-jobs-try-once"
title_bn: "না বললে Queue Job মাত্র একবারই চেষ্টা করে (ডিফল্ট tries = 1)"
title_en: "Jobs try once unless you say otherwise"
summary_bn: "Laravel Rust-এ কোনো জব এরর দিলে ডিফল্টভাবে রিট্রাই হয় না; এক্সটার্নাল API বা ওয়েবহুক জবে অবশ্যই tries বা retry_for এবং backoff সেট করো।"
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

# না বললে Queue Job মাত্র একবারই চেষ্টা করে (ডিফল্ট tries = 1)

**সমস্যা:** DeshCourier-এর পার্টনার কুরিয়ার ওয়েবহুক বা SMS গেটওয়ে ২ সেকেন্ডের জন্য টাইমআউট হতেই জবটি সরাসরি `failed_jobs`-এ চলে যাচ্ছে, কোনো রিট্রাই হচ্ছে না।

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
        // পার্টনার কুরিয়ার API কল...
        Ok(())
    }
}
```

**কেন এটি কাজ করে:** Laravel Rust-এ ডিফল্ট `tries = 1`। অর্থাৎ এরর বা প্যানিক হলে জবটি স্বয়ংক্রিয়ভাবে রিট্রাই হয় না। `tries` (অথবা নির্দিষ্ট সময়সীমার জন্য `retry_for = 1.hours()`) এবং `backoff` অ্যারে দিলে জবটি ধীরে ধীরে বিরতি দিয়ে পুনরায় চেষ্টা করে।

> [!TIP]
> `backoff` লিস্টের শেষ মানটি বাকি সব রিট্রাইয়ের জন্য পুনরাবৃত্তি হয়।

**অফিশিয়াল ডক্স:** [Queues - Retries and timeouts](https://laravel.com/rust/docs/queues#retries-and-timeouts)

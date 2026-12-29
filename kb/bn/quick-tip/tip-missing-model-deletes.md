---
id: "tip-missing-model-deletes"
slug: "tip-missing-model-deletes"
locale: "bn"
translation_key: "tip-missing-model-deletes"
title_bn: "মডেল রো ডিলিট হয়ে গেলে Queue Job নিজে থেকেই ডিলিট হয়ে যায়"
title_en: "A deleted model row deletes the queued job by default"
summary_bn: "ওয়ার্কার রান হওয়ার আগে ডেটাবেস থেকে মডেল রো মুছে গেলে Laravel Rust জবটি না চালিয়েই ডিলিট করে; ফেল দেখাতে fail_when_missing_models যোগ করো।"
content_type: "quick-tip"
track: "laravel-rust"
category: "queues"
tags: ["queues", "models", "laravel-rust", "quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Queues (Models in jobs)"
    url: "https://laravel.com/rust/docs/queues#models-in-jobs"
    kind: "official-docs"
---

# মডেল রো ডিলিট হয়ে গেলে Queue Job নিজে থেকেই ডিলিট হয়ে যায়

**সমস্যা:** অডিট বা COD সেটেলমেন্টের কোনো রেকর্ড হারিয়ে গেলে তুমি সেটা `failed_jobs`-এ দেখতে চাও, কিন্তু ওয়ার্কার চুপচাপ জবটা ড্রপ করে দিচ্ছে।

```rust
use laravel::queue::{Queueable, job};
use crate::models::CodSettlement;

#[derive(Queueable)]
pub struct AuditCodSettlement {
    pub settlement: CodSettlement,
}

#[job(
    name = "deshcourier.audit-cod-settlement",
    fail_when_missing_models,
)]
impl AuditCodSettlement {
    async fn handle(self) -> laravel::Result<()> {
        // অডিট লজিক...
        Ok(())
    }
}
```

**কেন এটি কাজ করে:** সাধারণত কোনো পার্সেল বাতিল হয়ে মুছে গেলে তার ইমেইল জব চালানোর মানে হয় না, তাই Laravel Rust ডিফল্টে জবটি ডিলিট করে `info` লেভেলে লগ করে। তবে ক্রিটিক্যাল অডিট জবে `fail_when_missing_models` যোগ করলে রো না পাওয়া গেলে জবটি ফেইলড হিসেবে রেকর্ড হয়।

> [!WARNING]
> `fail_when_missing_models` চালু থাকলেও জবের `failed` হুক কল হয় না, কারণ ওয়ার্কার মডেলটি লোড করে হুকের কাছে পাস করতে পারে না।

**অফিশিয়াল ডক্স:** [Queues - Models in jobs](https://laravel.com/rust/docs/queues#models-in-jobs)

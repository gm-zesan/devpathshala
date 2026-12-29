---
id: "tip-missing-model-deletes"
slug: "tip-missing-model-deletes"
locale: "en"
translation_key: "tip-missing-model-deletes"
title_bn: "মডেল রো ডিলিট হয়ে গেলে Queue Job নিজে থেকেই ডিলিট হয়ে যায়"
title_en: "A deleted model row deletes the queued job by default"
summary_bn: "ওয়ার্কার রান হওয়ার আগে ডেটাবেস থেকে মডেল রো মুছে গেলে Laravel Rust জবটি না চালিয়েই ডিলিট করে; ফেল দেখাতে fail_when_missing_models যোগ করো।"
summary_en: "If a model row is deleted from the database before the worker runs, Laravel Rust silently drops the job. Add fail_when_missing_models to ensure it fails instead."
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

# A deleted model row deletes the queued job by default

**The Problem:** If a record for an audit or COD settlement goes missing, you might expect to see it in `failed_jobs`. Instead, the worker silently drops the job.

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
        // Audit logic...
        Ok(())
    }
}
```

**Why this works:** Usually, if a parcel is cancelled and deleted, there is no point in running its associated email job. Because of this, Laravel Rust deletes the job by default and logs it at the `info` level. However, for critical audit jobs, you can add `fail_when_missing_models` to ensure the job is recorded as failed if the row is missing.

> [!WARNING]
> Even with `fail_when_missing_models` enabled, the job's `failed` hook will not be called because the worker cannot load the model to pass it to the hook.

**Official Docs:** [Queues - Models in jobs](https://laravel.com/rust/docs/queues#models-in-jobs)

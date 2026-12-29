---
id: "tip-increment-in-sql"
slug: "tip-increment-in-sql"
locale: "en"
translation_key: "tip-increment-in-sql"
title_bn: "এক কোয়েরিতেই অনেক রো-এর কলাম অ্যাটমিকভাবে বাড়াও"
title_en: "Bump a column on many rows in one SQL query"
summary_bn: "রো মেমোরিতে লোড না করেই update! ম্যাক্রো ও += অপারেটর দিয়ে এক SQL কোয়েরিতে শত শত পার্সেলের কাউন্টার বাড়ানোর উপায়।"
summary_en: "Update rows without loading them into memory! Use the update! macro and the += operator to increment counters for hundreds of parcels in a single SQL query."
content_type: "quick-tip"
track: "laravel-rust"
category: "models"
tags: ["models","queries","atomic","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Models"
    url: "https://laravel.com/rust/docs/models"
    kind: "official-docs"
---

# Bump a column on many rows in one SQL query

**The Problem:** Due to rain at the Dhaka hub, you need to increase the `eta_delay_hours` for all pending parcels by 2 hours, without loading every row into memory.

```rust
use laravel::model::update;
use crate::models::{Parcel, ParcelStatus};

update!(Parcel::query().filter(Parcel::status.eq(ParcelStatus::InTransit)) {
    eta_delay_hours += 2,
})
.await?;
```

**Why it works:** When you use `+=` or `-=` inside the `update!` macro, Laravel executes an atomic SQL statement directly (`eta_delay_hours = eta_delay_hours + 2`). This prevents race conditions during concurrent requests and keeps memory usage near zero.

> [!WARNING]
> The bulk `update!` query executes SQL directly, so individual model hooks or events will not be triggered.

**Official Docs:** [Models - Incrementing a column](https://laravel.com/rust/docs/models)

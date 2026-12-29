---
id: "tip-no-lazy-loading"
slug: "tip-no-lazy-loading"
locale: "en"
translation_key: "tip-no-lazy-loading"
title_bn: "রিলেশনশিপ কখনো lazy-load হয় না - আগে .with() দাও"
title_en: "Relationships never lazy-load"
summary_bn: "Laravel Rust-এ N+1 কোয়েরি পুরোপুরি বন্ধ করতে রিলেশনশিপ পড়া মাত্র প্যানিক করে; আগে .with() দিয়ে eager load করার নিয়ম।"
summary_en: "Laravel Rust panics when you access a relationship without eager loading to completely prevent N+1 queries; you must use .with() to eager load data."
content_type: "quick-tip"
track: "laravel-rust"
category: "models"
tags: ["models","relationships","n+1","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Model Relationships"
    url: "https://laravel.com/rust/docs/model-relationships"
    kind: "official-docs"
---

# Relationships never lazy-load

**Problem:** Accessing `parcel.merchant` causes a runtime panic, with an error message suggesting that you need to add eager loading.

```rust
let parcels = Parcel::query()
    .with(Parcel::merchant)
    .get()
    .await?;

for parcel in &parcels {
    println!("{}: {}", parcel.tracking_code, parcel.merchant.name);
}
```

**Why this works:** Laravel Rust is designed to not support lazy loading. If you try to access a relationship without using `.with(Parcel::merchant)`, the application will throw an explicit error during your first development request. This ensures that silent N+1 queries never make it into production.

> [!TIP]
> If you need to add a relationship to a list of models that have already been loaded, use the `.load(...)` method from `laravel::prelude::*`.

**Official Docs:** [Model Relationships - Eager loading](https://laravel.com/rust/docs/model-relationships)

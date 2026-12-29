---
id: "tip-get-errors-on-old-shape"
slug: "tip-get-errors-on-old-shape"
locale: "en"
translation_key: "tip-get-errors-on-old-shape"
title_bn: "স্ট্রাক্টের ফিল্ড বদলালে cache::get এরর দেয়, কিন্তু cache::remember নিরাপদে রিকম্পিউট করে"
title_en: "cache::get errors when a cached struct shape changes"
summary_bn: "ডিপ্লয়ে ক্যাশড স্ট্রাক্টে নতুন ফিল্ড যোগ করলে cache::get ডিকোড এরর দেয়, অথচ cache::remember ও cache::flexible সেটিকে মিস ধরে নতুন করে ডেটা সেভ করে।"
summary_en: "Adding new fields to a cached struct during deployment causes cache::get to throw decoding errors, whereas cache::remember and cache::flexible treat this as a cache miss and recompute the data."
content_type: "quick-tip"
track: "laravel-rust"
category: "cache"
tags: ["cache", "serialization", "deployment", "laravel-rust", "quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Cache (Retrieve and store)"
    url: "https://laravel.com/rust/docs/cache#retrieve-and-store"
    kind: "official-docs"
---

# cache::get errors when a cached struct shape changes

**The Problem:** You added a `cod_fee_percent` field to your `DistrictRateCard` struct in a new deployment. Immediately, `cache::get` starts throwing 500 errors because it cannot deserialize the old JSON stored in Redis into your new struct shape.

```rust
use laravel::cache;
use laravel::prelude::*;

// Use remember or flexible instead of cache::get
let card: DistrictRateCard = cache::remember(
    "deshcourier:rate:dhaka",
    10.minutes(),
    async || DistrictRateCard::load_for("dhaka").await,
)
.await?;
```

**Why this works:** Cached values are stored as JSON. If the old JSON fails to deserialize into your updated Rust struct, `cache::get` returns an `Err` immediately. However, `cache::remember` and `cache::flexible` treat a decoding error as a cache miss, triggering the closure to recompute the data and update the cache with the new schema.

> [!TIP]
> For deployment-safe caching, always use `remember` or `flexible` when retrieving structs, or include a version suffix (e.g., `v2`) in your cache keys.

**Official Docs:** [Cache - Retrieve and store](https://laravel.com/rust/docs/cache#retrieve-and-store)

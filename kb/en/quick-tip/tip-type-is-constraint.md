---
id: "tip-type-is-constraint"
slug: "tip-type-is-constraint"
locale: "en"
translation_key: "tip-type-is-constraint"
title_bn: "whereNumber() লাগবে না, প্যারামিটারের টাইপই ভ্যালিডেশন"
title_en: "Let the parameter type do the validation"
summary_bn: "Laravel Rust-এ Params<u64> ব্যবহার করলে নন-নিউমেরিক URL সেগমেন্টে হ্যান্ডলার রান হওয়ার আগেই অটোমেটিক 404 রিটার্ন হয়।"
summary_en: "In Laravel Rust, using Params<u64> automatically returns a 404 for non-numeric URL segments before your handler even runs."
content_type: "quick-tip"
track: "laravel-rust"
category: "routing"
tags: ["routing","params","types","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Routing"
    url: "https://laravel.com/rust/docs/routing"
    kind: "official-docs"
---

# Let the parameter type do the validation

**The Problem:** You want to restrict a URL parameter to numbers only, without having to write `->whereNumber('id')` like you do in Laravel PHP.

```rust
use laravel::prelude::*;

// route.get("/parcels/batch/{batch_id}", parcels::batch);
pub async fn batch(Params(batch_id): Params<u64>) -> String {
    format!("DeshCourier ব্যাচ #{batch_id}")
}
```

**Why this works:** The `Params<u64>` extractor attempts to parse the segment into a `u64` as soon as the request arrives. If someone visits `/parcels/batch/dhaka`, the parsing fails, and the system automatically returns a `404 Not Found` before your handler is even executed.

> [!TIP]
> If you have multiple parameters, use a tuple (`Params<(u64, u32)>`) or a `#[derive(Deserialize)]` struct to avoid confusion with parameter order.

**Official Docs:** [Routing - Route parameters](https://laravel.com/rust/docs/routing)

---
id: "tip-type-is-constraint"
slug: "tip-type-is-constraint"
locale: "bn"
translation_key: "tip-type-is-constraint"
title_bn: "whereNumber() লাগবে না, প্যারামিটারের টাইপই ভ্যালিডেশন"
title_en: "Let the parameter type do the validation"
summary_bn: "Laravel Rust-এ Params<u64> ব্যবহার করলে নন-নিউমেরিক URL সেগমেন্টে হ্যান্ডলার রান হওয়ার আগেই অটোমেটিক 404 রিটার্ন হয়।"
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

# whereNumber() লাগবে না, প্যারামিটারের টাইপই ভ্যালিডেশন

**সমস্যা:** Laravel PHP-এর মতো `->whereNumber('id')` না লিখে URL প্যারামিটারকে শুধু সংখ্যায় সীমাবদ্ধ করতে চাও।

```rust
use laravel::prelude::*;

// route.get("/parcels/batch/{batch_id}", parcels::batch);
pub async fn batch(Params(batch_id): Params<u64>) -> String {
    format!("DeshCourier ব্যাচ #{batch_id}")
}
```

**কেন এটি কাজ করে:** `Params<u64>` এক্সট্র্যাক্টর রিকোয়েস্ট আসার সাথে সাথেই সেগমেন্টটি `u64`-এ পার্স করে। কেউ `/parcels/batch/dhaka` দিলে পার্স ব্যর্থ হয়ে অটোমেটিক `404 Not Found` যায়, তোমার হ্যান্ডলার রানই হয় না।

> [!TIP]
> একাধিক প্যারামিটার থাকলে টাপল (`Params<(u64, u32)>`) অথবা `#[derive(Deserialize)]` স্ট্রাক্ট ব্যবহার করো যাতে ক্রম গুলিয়ে না যায়।

**অফিশিয়াল ডক্স:** [Routing - Route parameters](https://laravel.com/rust/docs/routing)

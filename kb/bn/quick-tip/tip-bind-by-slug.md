---
id: "tip-bind-by-slug"
slug: "tip-bind-by-slug"
locale: "bn"
translation_key: "tip-bind-by-slug"
title_bn: "এক জায়গাতেই ট্র্যাকিং কোড বা স্লাগ দিয়ে মডেল বাইন্ড করো"
title_en: "Bind models by slug or tracking code in one place"
summary_bn: "একটি রাউটের জন্য {parcel:tracking_code} অথবা পুরো অ্যাপের জন্য #[model(route_key = 'tracking_code')] ব্যবহারের কৌশল।"
content_type: "quick-tip"
track: "laravel-rust"
category: "models"
tags: ["models","routing","model-binding","quick-tip"]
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

# এক জায়গাতেই ট্র্যাকিং কোড বা স্লাগ দিয়ে মডেল বাইন্ড করো

**সমস্যা:** `/parcels/42` এর বদলে ইউজার-ফ্রেন্ডলি `/parcels/DC-2026-8841` দিয়ে মডেল বাইন্ড করতে চাও।

```rust
use laravel::model::model;

// অপশন ১: পুরো অ্যাপের সব রাউটের জন্য ডিফল্ট route_key
#[model(route_key = "tracking_code")]
pub struct Parcel {
    pub id: i64,
    pub tracking_code: String,
}

// অপশন ২: শুধু একটি নির্দিষ্ট রাউটের জন্য
// route.get("/track/{parcel:tracking_code}", parcels::track);
```

**কেন এটি কাজ করে:** `route_key` সেট করলে `{parcel}` বাইন্ডিং এবং `route!(parcels::track, &parcel)?` উভয়ই স্বয়ংক্রিয়ভাবে `id`-এর বদলে `tracking_code` ব্যবহার করে।

> [!WARNING]
> `route_key` হিসেবে ব্যবহৃত কলামে ডেটাবেস `UNIQUE` ইনডেক্স অবশ্যই দেবে, নইলে বড় টেবিলে প্রতিটি রিকোয়েস্টে ফুল টেবিল স্ক্যান হবে।

**অফিশিয়াল ডক্স:** [Models - Table and column names](https://laravel.com/rust/docs/models)

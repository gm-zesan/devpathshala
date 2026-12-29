---
id: "tip-enum-params"
slug: "tip-enum-params"
locale: "bn"
translation_key: "tip-enum-params"
title_bn: "URL সেগমেন্ট নির্দিষ্ট কয়েকটি শব্দে সীমাবদ্ধ করো enum দিয়ে"
title_en: "Limit a URL segment to a few words with an enum"
summary_bn: "রেজেক্স বা whereIn()-এর বদলে Deserialize enum প্যারামিটার দিয়ে অবৈধ URL সেগমেন্টে অটো 404 রিটার্ন করার কৌশল।"
content_type: "quick-tip"
track: "laravel-rust"
category: "routing"
tags: ["routing","enum","params","quick-tip"]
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

# URL সেগমেন্ট নির্দিষ্ট কয়েকটি শব্দে সীমাবদ্ধ করো enum দিয়ে

**সমস্যা:** `/hubs/{zone}` রাউটে শুধু `dhaka`, `chattogram` ও `sylhet` গ্রহণ করতে চাও, অন্য কিছু দিলে যেন 404 হয়।

```rust
use laravel::prelude::*;
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DeliveryZone {
    Dhaka,
    Chattogram,
    Sylhet,
}

pub async fn by_zone(Params(zone): Params<DeliveryZone>) -> String {
    format!("জোন হাব তালিকা লোড হয়েছে")
}
```

**কেন এটি কাজ করে:** `serde`-এর `rename_all = "lowercase"` প্রতিটি ভ্যারিয়েন্টকে ছোট হাতের URL সেগমেন্টের সাথে মেলায়। তালিকার বাইরের যেকোনো শব্দ (`/hubs/london`) হ্যান্ডলারে পৌঁছানোর আগেই `404` হয়ে যায়।

> [!WARNING]
> `#[serde(rename_all = "lowercase")]` না দিলে URL-এ `/hubs/Dhaka` (বড় হাতের D) লাগবে, `/hubs/dhaka` তখন 404 দেখাবে।

**অফিশিয়াল ডক্স:** [Routing - Restricting parameter values](https://laravel.com/rust/docs/routing)

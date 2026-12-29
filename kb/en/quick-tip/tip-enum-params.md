---
id: "tip-enum-params"
slug: "tip-enum-params"
locale: "en"
translation_key: "tip-enum-params"
title_bn: "URL সেগমেন্ট নির্দিষ্ট কয়েকটি শব্দে সীমাবদ্ধ করো enum দিয়ে"
title_en: "Limit a URL segment to a few words with an enum"
summary_bn: "রেজেক্স বা whereIn()-এর বদলে Deserialize enum প্যারামিটার দিয়ে অবৈধ URL সেগমেন্টে অটো 404 রিটার্ন করার কৌশল।"
summary_en: "A technique to automatically return a 404 for invalid URL segments by using deserialized enum parameters instead of regex or whereIn()."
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

# Limit a URL segment to a few words with an enum

**The Problem:** You want your `/hubs/{zone}` route to only accept `dhaka`, `chattogram`, or `sylhet`. Anything else should trigger a 404 error.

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

**Why this works:** The `serde` attribute `rename_all = "lowercase"` maps each variant to its lowercase URL segment equivalent. Any value outside of this list (e.g., `/hubs/london`) will automatically result in a `404` before it ever reaches your handler.

> [!WARNING]
> If you omit `#[serde(rename_all = "lowercase")]`, the URL will require `/hubs/Dhaka` (with a capital D). In that case, `/hubs/dhaka` would return a 404.

**Official Docs:** [Routing - Restricting parameter values](https://laravel.com/rust/docs/routing)

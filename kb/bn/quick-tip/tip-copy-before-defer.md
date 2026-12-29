---
id: "tip-copy-before-defer"
slug: "tip-copy-before-defer"
locale: "bn"
translation_key: "tip-copy-before-defer"
title_bn: "inertia::defer ব্যবহারের আগে মডেল ID লোকাল ভেরিয়েবলে কপি করে নাও"
title_en: "Copy IDs before deferring an Inertia prop"
summary_bn: "inertia::defer(async move || ...) হ্যান্ডলার রিটার্ন হওয়ার পর চলে, তাই parcel বোরো করতে পারে না; আগে let parcel_id = parcel.id; কপি করে মুভ করো।"
content_type: "quick-tip"
track: "laravel-rust"
category: "frontend"
tags: ["inertia", "defer", "borrow-checker", "laravel-rust", "quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Inertia (Deferred props)"
    url: "https://laravel.com/rust/docs/inertia#deferred-props"
    kind: "official-docs"
---

# inertia::defer ব্যবহারের আগে মডেল ID লোকাল ভেরিয়েবলে কপি করে নাও

**সমস্যা:** `inertia::defer(async move || ...)`-এর ভেতর `parcel.id` ব্যবহার করতেই Rust কম্পাইলার `borrow of moved value: parcel` এরর দিচ্ছে।

```rust
use laravel::inertia::{self, Page, props};
use crate::models::{Parcel, ShipmentEvent};

pub async fn show(parcel: Parcel) -> Page {
    let parcel_id = parcel.id; // আগে কপি করে নাও

    inertia::render("Parcels/Show", props! {
        parcel,
        events => inertia::defer(async move || {
            ShipmentEvent::query()
                .filter(ShipmentEvent::parcel_id.eq(parcel_id))
                .get()
                .await
        }),
    })
}
```

**কেন এটি কাজ করে:** ডেফার্ড প্রপসের ক্লোজার তোমার হ্যান্ডলার ফাংশন রিটার্ন হয়ে যাওয়ার পর রান করে, তাই এটি হ্যান্ডলারের লোকাল ভেরিয়েবল রেফারেন্স হিসেবে বোরো করতে পারে না। `parcel` নিজেই `props!`-এ মুভ হয়ে যাওয়ায় `i64` বা `String`-এর মতো ওউনড কপি (`parcel_id`) আগেই বের করে `async move`-এ পাস করতে হয়।

> [!TIP]
> স্ট্রিং ফিল্ড লাগলে ক্লোজারের আগে `let code = parcel.tracking_code.clone();` করে নাও।

**অফিশিয়াল ডক্স:** [Inertia - Deferred props](https://laravel.com/rust/docs/inertia#deferred-props)

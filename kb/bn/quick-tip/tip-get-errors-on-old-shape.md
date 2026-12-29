---
id: "tip-get-errors-on-old-shape"
slug: "tip-get-errors-on-old-shape"
locale: "bn"
translation_key: "tip-get-errors-on-old-shape"
title_bn: "স্ট্রাক্টের ফিল্ড বদলালে cache::get এরর দেয়, কিন্তু cache::remember নিরাপদে রিকম্পিউট করে"
title_en: "cache::get errors when a cached struct shape changes"
summary_bn: "ডিপ্লয়ে ক্যাশড স্ট্রাক্টে নতুন ফিল্ড যোগ করলে cache::get ডিকোড এরর দেয়, অথচ cache::remember ও cache::flexible সেটিকে মিস ধরে নতুন করে ডেটা সেভ করে।"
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

# স্ট্রাক্টের ফিল্ড বদলালে cache::get এরর দেয়, কিন্তু cache::remember নিরাপদে রিকম্পিউট করে

**সমস্যা:** নতুন ডিপ্লয়ে `DistrictRateCard` স্ট্রাক্টে `cod_fee_percent` ফিল্ড যোগ করেছ, আর সাথে সাথেই Redis-এ থাকা পুরনো JSON পড়তে গিয়ে `cache::get` ৫০০ এরর দিচ্ছে!

```rust
use laravel::cache;
use laravel::prelude::*;

// cache::get-এর বদলে remember বা flexible ব্যবহার করো
let card: DistrictRateCard = cache::remember(
    "deshcourier:rate:dhaka",
    10.minutes(),
    async || DistrictRateCard::load_for("dhaka").await,
)
.await?;
```

**কেন এটি কাজ করে:** ক্যাশড ভ্যালু JSON আকারে স্টোর থাকে। পুরনো JSON নতুন Rust স্ট্রাক্টে ডিসিরিয়ালাইজ না হলে `cache::get` সরাসরি `Err` রিটার্ন করে। কিন্তু `cache::remember` এবং `cache::flexible` ডিকোড এররকে ক্যাশ মিস হিসেবে ধরে ক্লোজার চালিয়ে নতুন স্কিমায় ক্যাশ আপডেট করে নেয়।

> [!TIP]
> ডিপ্লয়-সেফ ক্যাশ চাইলে স্ট্রাক্ট পড়ার জন্য সবসময় `remember` / `flexible` ব্যবহার করো, অথবা ক্যাশ কী-তে ভার্সন সাফিক্স (`v2`) রাখো।

**অফিশিয়াল ডক্স:** [Cache - Retrieve and store](https://laravel.com/rust/docs/cache#retrieve-and-store)

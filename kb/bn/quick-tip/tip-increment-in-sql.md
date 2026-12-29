---
id: "tip-increment-in-sql"
slug: "tip-increment-in-sql"
locale: "bn"
translation_key: "tip-increment-in-sql"
title_bn: "এক কোয়েরিতেই অনেক রো-এর কলাম অ্যাটমিকভাবে বাড়াও"
title_en: "Bump a column on many rows in one SQL query"
summary_bn: "রো মেমোরিতে লোড না করেই update! ম্যাক্রো ও += অপারেটর দিয়ে এক SQL কোয়েরিতে শত শত পার্সেলের কাউন্টার বাড়ানোর উপায়।"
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

# এক কোয়েরিতেই অনেক রো-এর কলাম অ্যাটমিকভাবে বাড়াও

**সমস্যা:** ঢাকা হাবে বৃষ্টির কারণে ডেলিভারি বাকি থাকা সব পার্সেলের `eta_delay_hours` একসাথে ২ ঘণ্টা বাড়াতে চাও, কোনো রো লোড না করে।

```rust
use laravel::model::update;
use crate::models::{Parcel, ParcelStatus};

update!(Parcel::query().filter(Parcel::status.eq(ParcelStatus::InTransit)) {
    eta_delay_hours += 2,
})
.await?;
```

**কেন এটি কাজ করে:** `update!` ম্যাক্রোর ভেতর `+=` বা `-=` লিখলে Laravel সরাসরি অ্যাটমিক SQL (`eta_delay_hours = eta_delay_hours + 2`) চালায়। এতে কনকারেন্ট রিকোয়েস্টে রেস কন্ডিশন হয় না এবং মেমোরি খরচ প্রায় শূন্য থাকে।

> [!WARNING]
> বাল্ক কোয়েরি `update!` সরাসরি SQL চালায়, তাই প্রতিটি মডেলের আলাদা হুক বা ইভেন্ট এতে ফায়ার হয় না।

**অফিশিয়াল ডক্স:** [Models - Incrementing a column](https://laravel.com/rust/docs/models)

---
id: "tip-ids-keep-climbing"
slug: "tip-ids-keep-climbing"
locale: "bn"
translation_key: "tip-ids-keep-climbing"
title_bn: "টেস্টে হার্ডকোডেড ID 1 নয়, ফ্যাক্টরি থেকে পাওয়া parcel.id তুলনা করো"
title_en: "Assert against factory model IDs instead of hard-coded 1"
summary_bn: "প্রতিটি টেস্টের ডেটা রোলব্যাক হলেও ডেটাবেসের auto-increment সিকোয়েন্স বাড়তেই থাকে, তাই সবসময় ফ্যাক্টরি মডেলের id ব্যবহার করো।"
content_type: "quick-tip"
track: "laravel-rust"
category: "testing"
tags: ["testing", "factories", "database", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Testing"
    url: "https://laravel.com/rust/docs/testing"
    kind: "official-docs"
---

# টেস্টে হার্ডকোডেড ID 1 নয়, ফ্যাক্টরি থেকে পাওয়া parcel.id তুলনা করো

**সমস্যা:** একা চালালে তোমার টেস্ট পাস করে, কিন্তু পুরো `cargo test` একসাথে চালালে `assert_eq!(id, 1)` ফেইল হচ্ছে।

```rust
use app::models::Parcel;
use laravel::testing::prelude::*;

#[laravel::test]
async fn shows_parcel_by_id(app: Application) -> laravel::Result<()> {
    let parcel = Parcel::factory().create().await?;

    // ভালো: ফ্যাক্টরি থেকে পাওয়া আসল parcel.id ব্যবহার করো
    app.get(&format!("/parcels/{}", parcel.id))
        .await
        .assert_ok();

    Ok(())
}
```

**কেন এটি কাজ করে:** Laravel Rust প্রতিটি টেস্ট শেষে ডেটাবেস ট্রানজ্যাকশন রোলব্যাক করে রো মুছে দেয়, কিন্তু PostgreSQL/SQLite-এর auto-increment সিকোয়েন্স রিসেট হয় না। তাই প্রতিটি টেস্টে নতুন মডেলের আইডি বাড়তে থাকে।

> [!TIP]
> ইউআরএল তৈরি করতে `format!("/parcels/{}", parcel.id)`-এর পাশাপাশি `route!(parcels::show, &parcel)?`-ও ব্যবহার করতে পারো।

**অফিশিয়াল ডক্স:** [Testing - Testing the database](https://laravel.com/rust/docs/testing#testing-the-database)

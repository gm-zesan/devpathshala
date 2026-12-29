---
id: "tip-ids-keep-climbing"
slug: "tip-ids-keep-climbing"
locale: "en"
translation_key: "tip-ids-keep-climbing"
title_bn: "টেস্টে হার্ডকোডেড ID 1 নয়, ফ্যাক্টরি থেকে পাওয়া parcel.id তুলনা করো"
title_en: "Assert against factory model IDs instead of hard-coded 1"
summary_bn: "প্রতিটি টেস্টের ডেটা রোলব্যাক হলেও ডেটাবেসের auto-increment সিকোয়েন্স বাড়তেই থাকে, তাই সবসময় ফ্যাক্টরি মডেলের id ব্যবহার করো।"
summary_en: "Even though test data is rolled back, the database auto-increment sequence keeps increasing, so always use the factory model's id."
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

# Assert against factory model IDs instead of hard-coded 1

**The Problem:** Your test passes when run in isolation, but fails with `assert_eq!(id, 1)` when you run the entire `cargo test` suite.

```rust
use app::models::Parcel;
use laravel::testing::prelude::*;

#[laravel::test]
async fn shows_parcel_by_id(app: Application) -> laravel::Result<()> {
    let parcel = Parcel::factory().create().await?;

    // Good: Use the actual parcel.id returned by the factory
    app.get(&format!("/parcels/{}", parcel.id))
        .await
        .assert_ok();

    Ok(())
}
```

**Why this works:** Laravel Rust rolls back database transactions after each test to clean up rows, but the auto-increment sequence in PostgreSQL or SQLite does not reset. Consequently, the ID for new models will keep increasing with every test run.

> [!TIP]
> Instead of using `format!("/parcels/{}", parcel.id)` to build URLs, you can also use `route!(parcels::show, &parcel)?`.

**Official Docs:** [Testing - Testing the database](https://laravel.com/rust/docs/testing#testing-the-database)

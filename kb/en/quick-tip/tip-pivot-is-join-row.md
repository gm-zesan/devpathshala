---
id: "tip-pivot-is-join-row"
slug: "tip-pivot-is-join-row"
locale: "en"
translation_key: "tip-pivot-is-join-row"
title_bn: "পিভট টেবিলের অতিরিক্ত কলাম পায় টাইপড #[join_row] স্ট্রাক্ট"
title_en: "Pivot columns get a typed #[join_row] struct"
summary_bn: "Eloquent-এর স্ট্রিং-ভিত্তিক withPivot()-এর বদলে #[join_row] স্ট্রাক্ট ও BelongsToMany<Model, JoinRow> দিয়ে কম্পাইল-টাইম সেফ পিভট ডেটা পড়া।"
summary_en: "Read pivot data with compile-time safety using the #[join_row] struct and BelongsToMany<Model, JoinRow> instead of Eloquent's string-based withPivot()."
content_type: "quick-tip"
track: "laravel-rust"
category: "models"
tags: ["models","relationships","pivot","quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Model Relationships"
    url: "https://laravel.com/rust/docs/model-relationships"
    kind: "official-docs"
---

# Pivot columns get a typed #[join_row] struct

**Problem:** You have `priority` and `assigned_at` columns in your `hub_parcel` pivot table and want to access them in a type-safe way.

```rust
use laravel::model::{BelongsToMany, join_row, model};
use laravel::time::Timestamp;

#[join_row(table = "hub_parcel")]
pub struct HubAssignment {
    pub priority: i32,
    pub assigned_at: Timestamp,
}

#[model]
pub struct Parcel {
    pub id: i64,
    #[belongs_to_many]
    pub hubs: BelongsToMany<Hub, HubAssignment>,
}

// Compile-time checked access: hub.join.priority
```

**Why it works:** The `#[join_row]` macro automatically derives `Clone`, `Debug`, and `Serialize`, and serializes the data under the `join` key in JSON. By passing `HubAssignment` as the second type parameter to the relationship, it automatically handles the table name mapping.

> [!TIP]
> You only need to include the specific pivot table columns you actually need in your `#[join_row]` struct.

**Official Docs:** [Model Relationships - Pivot tables](https://laravel.com/rust/docs/model-relationships)

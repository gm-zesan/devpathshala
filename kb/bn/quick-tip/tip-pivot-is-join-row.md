---
id: "tip-pivot-is-join-row"
slug: "tip-pivot-is-join-row"
locale: "bn"
translation_key: "tip-pivot-is-join-row"
title_bn: "পিভট টেবিলের অতিরিক্ত কলাম পায় টাইপড #[join_row] স্ট্রাক্ট"
title_en: "Pivot columns get a typed #[join_row] struct"
summary_bn: "Eloquent-এর স্ট্রিং-ভিত্তিক withPivot()-এর বদলে #[join_row] স্ট্রাক্ট ও BelongsToMany<Model, JoinRow> দিয়ে কম্পাইল-টাইম সেফ পিভট ডেটা পড়া।"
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

# পিভট টেবিলের অতিরিক্ত কলাম পায় টাইপড #[join_row] স্ট্রাক্ট

**সমস্যা:** `hub_parcel` পিভট টেবিলে `priority` ও `assigned_at` কলাম আছে, সেগুলো টাইপ-সেফভাবে পড়তে চাও।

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

// পড়ার সময় কম্পাইল-টাইমে চেক হয়: hub.join.priority
```

**কেন এটি কাজ করে:** `#[join_row]` স্বয়ংক্রিয়ভাবে `Clone`, `Debug` ও `Serialize` ডিরাইভ করে এবং JSON-এ `join` কী-এর নিচে সিরিয়ালাইজ হয়। রিলেশনশিপের দুই পাশেই দ্বিতীয় টাইপ প্যারামিটার হিসেবে `HubAssignment` পাস করলে টেবিলের নামও অটোমেটিক নিয়ে নেয়।

> [!TIP]
> পিভট টেবিলের যে কলামগুলো তোমার দরকার, `#[join_row]` স্ট্রাক্টে শুধু সেগুলো লিখলেই চলবে।

**অফিশিয়াল ডক্স:** [Model Relationships - Pivot tables](https://laravel.com/rust/docs/model-relationships)

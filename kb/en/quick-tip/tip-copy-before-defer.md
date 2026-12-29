---
id: "tip-copy-before-defer"
slug: "tip-copy-before-defer"
locale: "en"
translation_key: "tip-copy-before-defer"
title_bn: "inertia::defer ব্যবহারের আগে মডেল ID লোকাল ভেরিয়েবলে কপি করে নাও"
title_en: "Copy IDs before deferring an Inertia prop"
summary_bn: "inertia::defer(async move || ...) হ্যান্ডলার রিটার্ন হওয়ার পর চলে, তাই parcel বোরো করতে পারে না; আগে let parcel_id = parcel.id; কপি করে মুভ করো।"
summary_en: "Since inertia::defer(async move || ...) executes after the handler returns, it cannot borrow the parcel object. Copy the ID to a local variable like let parcel_id = parcel.id; and move that instead."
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

# Copy IDs before deferring an Inertia prop

**The Problem:** When you try to use `parcel.id` inside `inertia::defer(async move || ...)`, the Rust compiler throws a "borrow of moved value: parcel" error.

```rust
use laravel::inertia::{self, Page, props};
use crate::models::{Parcel, ShipmentEvent};

pub async fn show(parcel: Parcel) -> Page {
    let parcel_id = parcel.id; // Copy it first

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

**Why this works:** The closure for a deferred prop executes after your handler function has already returned, so it cannot borrow references from the handler's scope. Since `parcel` is moved into the `props!` macro, you must extract owned copies of primitive types (like `i64` or `String`) into a local variable (like `parcel_id`) before passing them into the `async move` block.

> [!TIP]
> If you need a string field, use `let code = parcel.tracking_code.clone();` before the closure.

**Official Docs:** [Inertia - Deferred props](https://laravel.com/rust/docs/inertia#deferred-props)

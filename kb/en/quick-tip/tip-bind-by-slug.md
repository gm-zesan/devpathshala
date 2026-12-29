---
id: "tip-bind-by-slug"
slug: "tip-bind-by-slug"
locale: "en"
translation_key: "tip-bind-by-slug"
title_bn: "এক জায়গাতেই ট্র্যাকিং কোড বা স্লাগ দিয়ে মডেল বাইন্ড করো"
title_en: "Bind models by slug or tracking code in one place"
summary_bn: "একটি রাউটের জন্য {parcel:tracking_code} অথবা পুরো অ্যাপের জন্য #[model(route_key = 'tracking_code')] ব্যবহারের কৌশল।"
summary_en: "A technique for using {parcel:tracking_code} for a single route or #[model(route_key = 'tracking_code')] for the entire application."
content_type: "quick-tip"
track: "laravel-rust"
category: "models"
tags: ["models","routing","model-binding","quick-tip"]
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

# Bind models by slug or tracking code in one place

**Problem:** You want to bind models using a user friendly path like `/parcels/DC-2026-8841` instead of `/parcels/42`.

```rust
use laravel::model::model;

// Option 1: Default route_key for all routes across the app
#[model(route_key = "tracking_code")]
pub struct Parcel {
    pub id: i64,
    pub tracking_code: String,
}

// Option 2: For a specific route only
// route.get("/track/{parcel:tracking_code}", parcels::track);
```

**Why it works:** Setting `route_key` automatically makes both `{parcel}` implicit binding and `route!(parcels::track, &parcel)?` use `tracking_code` instead of `id`.

> [!WARNING]
> Always add a `UNIQUE` database index to the column used as `route_key`. Otherwise, every request will perform a full table scan on large tables.

**Official Docs:** [Models - Table and column names](https://laravel.com/rust/docs/models)

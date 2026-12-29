---
id: "tip-crate-is-app"
slug: "tip-crate-is-app"
locale: "en"
translation_key: "tip-crate-is-app"
title_bn: "প্রজেক্ট ফোল্ডারের নামে নয়, সবসময় app:: থেকে ইমপোর্ট করো"
title_en: "Import from app::, not your folder name"
summary_bn: "প্রজেক্টের নাম desh-courier হলেও লাইব্রেরি crate সবসময় app নামে থাকে, তাই এক্সটার্নাল ও টেস্ট ইমপোর্টে app:: ব্যবহার করো।"
summary_en: "Even if your project is named desh-courier, the library crate is always named app. Use app:: for external and test imports."
content_type: "quick-tip"
track: "laravel-rust"
category: "cli"
tags: ["cli","project-structure","imports","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Installation"
    url: "https://laravel.com/rust/docs/installation"
    kind: "official-docs"
---

# Import from app::, not your folder name

**The Problem:** If you have a project named `desh-courier` and try to write `use desh_courier::models::Parcel;`, the compiler will throw an `unresolved import` error.

```rust
// tests/parcels_test.rs (outside the library)
use app::models::Parcel;

// src/http/handlers/parcels.rs (inside the library)
use crate::models::Parcel;
```

**Why this works:** Regardless of what you name your project folder, the library crate in Laravel Rust is always named `app`. While the folder or binary name is defined in the `[package] name` section of your `Cargo.toml`, the root for code imports is always `app::`.

> [!TIP]
> If you want to change your binary name, simply update the `name` field in the `[package]` section of your `Cargo.toml`. You do not need to touch your `app::` imports.

**Official Docs:** [Installation - Creating your application](https://laravel.com/rust/docs/installation)

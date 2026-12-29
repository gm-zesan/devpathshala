---
id: "tip-crate-is-app"
slug: "tip-crate-is-app"
locale: "bn"
translation_key: "tip-crate-is-app"
title_bn: "প্রজেক্ট ফোল্ডারের নামে নয়, সবসময় app:: থেকে ইমপোর্ট করো"
title_en: "Import from app::, not your folder name"
summary_bn: "প্রজেক্টের নাম desh-courier হলেও লাইব্রেরি crate সবসময় app নামে থাকে, তাই এক্সটার্নাল ও টেস্ট ইমপোর্টে app:: ব্যবহার করো।"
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

# প্রজেক্ট ফোল্ডারের নামে নয়, সবসময় app:: থেকে ইমপোর্ট করো

**সমস্যা:** `desh-courier` নামের প্রজেক্টে `use desh_courier::models::Parcel;` লিখলে কম্পাইলার `unresolved import` এরর দেয়।

```rust
// tests/parcels_test.rs (লাইব্রেরির বাইরে থেকে)
use app::models::Parcel;

// src/http/handlers/parcels.rs (লাইব্রেরির ভেতরে)
use crate::models::Parcel;
```

**কেন এটি কাজ করে:** তুমি প্রজেক্ট ফোল্ডারের নাম যাই দাও না কেন, Laravel Rust-এ লাইব্রেরি crate-এর নাম সবসময় `app`। ফোল্ডার বা বাইনারির নাম থাকে `Cargo.toml`-এর `[package] name` অংশে, কিন্তু কোড ইমপোর্টের রুট থাকে `app::`।

> [!TIP]
> বাইনারি নাম বদলাতে চাইলে শুধু `Cargo.toml`-এর `[package]` সেকশনে `name` বদলাও, `app::` ইমপোর্টগুলোতে হাত দিতে হবে না।

**অফিশিয়াল ডক্স:** [Installation - Creating your application](https://laravel.com/rust/docs/installation)

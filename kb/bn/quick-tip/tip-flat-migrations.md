---
id: "tip-flat-migrations"
slug: "tip-flat-migrations"
locale: "bn"
translation_key: "tip-flat-migrations"
title_bn: "সব মাইগ্রেশন ফাইল একটি ফ্ল্যাট ফোল্ডারে রাখো"
title_en: "Keep migrations in one flat folder"
summary_bn: "laravel::db::migrations! ম্যাক্রো সাবফোল্ডারের ফাইল কম্পাইল করে না, তাই সব মাইগ্রেশন সরাসরি database/migrations ফোল্ডারে রাখো।"
content_type: "quick-tip"
track: "laravel-rust"
category: "database"
tags: ["database","migrations","gotcha","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Migrations"
    url: "https://laravel.com/rust/docs/migrations"
    kind: "official-docs"
---

# সব মাইগ্রেশন ফাইল একটি ফ্ল্যাট ফোল্ডারে রাখো

**সমস্যা:** `database/migrations/2026/` বা `archive/` সাবফোল্ডারে রাখা মাইগ্রেশন ফাইলগুলো `laravel migrate`-এ রান হচ্ছে না।

```rust
// src/app.rs (মডিউল লেভেলে ডিক্লেয়ার করতে হবে, v0.2.0+)
laravel::db::migrations!(fn migrations = "database/migrations");
```

**কেন এটি কাজ করে:** `migrations!` ম্যাক্রো কম্পাইল-টাইমে শুধু `database/migrations` ফোল্ডারের সরাসরি ভেতরের `.rs` ফাইলগুলোকে বাইনারিতে এমবেড করে। সাবফোল্ডারের কোনো ফাইল স্ক্যান বা কম্পাইল হয় না।

> [!TIP]
> ফোল্ডারে অনেক মাইগ্রেশন জমে গেলে সাবফোল্ডার না বানিয়ে `laravel schema:dump --prune` দিয়ে একটি SQL স্কিমা ফাইলে স্কোয়াশ করে ফেলো।

**অফিশিয়াল ডক্স:** [Migrations - Squashing migrations](https://laravel.com/rust/docs/migrations)

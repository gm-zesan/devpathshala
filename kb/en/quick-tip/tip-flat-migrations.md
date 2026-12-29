---
id: "tip-flat-migrations"
slug: "tip-flat-migrations"
locale: "en"
translation_key: "tip-flat-migrations"
title_bn: "সব মাইগ্রেশন ফাইল একটি ফ্ল্যাট ফোল্ডারে রাখো"
title_en: "Keep migrations in one flat folder"
summary_bn: "laravel::db::migrations! ম্যাক্রো সাবফোল্ডারের ফাইল কম্পাইল করে না, তাই সব মাইগ্রেশন সরাসরি database/migrations ফোল্ডারে রাখো।"
summary_en: "The laravel::db::migrations! macro does not compile files inside subfolders, so keep all your migrations directly in the database/migrations folder."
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

# Keep migrations in one flat folder

**Problem:** Migration files placed in subfolders like `database/migrations/2026/` or `archive/` are not being executed by `laravel migrate`.

```rust
// src/app.rs (must be declared at the module level, v0.2.0+)
laravel::db::migrations!(fn migrations = "database/migrations");
```

**Why this works:** The `migrations!` macro only embeds `.rs` files located directly within the `database/migrations` folder into your binary at compile-time. It does not scan or compile files inside any subfolders.

> [!TIP]
> If your folder is getting cluttered with too many migrations, do not create subfolders. Instead, squash them into a single SQL schema file using `laravel schema:dump --prune`.

**Official Docs:** [Migrations - Squashing migrations](https://laravel.com/rust/docs/migrations)

---
id: "tip-no-rollback"
slug: "tip-no-rollback"
locale: "bn"
translation_key: "tip-no-rollback"
title_bn: "Laravel Rust-এ কোনো migrate:rollback নেই - সবসময় ফরওয়ার্ড যাও"
title_en: "There is no migrate:rollback"
summary_bn: "down() মেথডের বদলে প্রোডাকশনে নতুন ফরওয়ার্ড মাইগ্রেশন এবং লোকালে migrate:fresh ব্যবহার করার নিয়ম।"
content_type: "quick-tip"
track: "laravel-rust"
category: "database"
tags: ["database","migrations","quick-tip"]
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

# Laravel Rust-এ কোনো migrate:rollback নেই - সবসময় ফরওয়ার্ড যাও

**সমস্যা:** ভুল করে যোগ করা কলাম সরাতে `laravel migrate:rollback` চালালে কমান্ড পাওয়া যাচ্ছে না।

```bash
# প্রোডাকশনে ডিপ্লয় হয়ে গেলে নতুন ফরওয়ার্ড মাইগ্রেশন বানাও:
laravel make:migration drop_legacy_note_from_parcels

# আর এখনো ডিপ্লয় না হয়ে থাকলে (শুধু লোকাল ডেভে):
laravel migrate:fresh --seed
```

**কেন এটি কাজ করে:** বাস্তব প্রোডাকশনে `down()` মেথড প্রায়ই ডেটা লস বা অর্ধেক-রোলব্যাকের জন্ম দেয়। তাই Laravel Rust-এ মাইগ্রেশন শুধু সামনের দিকে যায় (forward-only)।

> [!WARNING]
> `laravel migrate:fresh` সব টেবিল ড্রপ করে দেয় - এটি শুধু লোকাল ডেভেলপমেন্ট ও টেস্ট ডেটাবেসে চালাবে, প্রোডাকশনে কখনোই নয়।

**অফিশিয়াল ডক্স:** [Migrations - Writing migrations](https://laravel.com/rust/docs/migrations)

---
id: "tip-no-rollback"
slug: "tip-no-rollback"
locale: "en"
translation_key: "tip-no-rollback"
title_bn: "Laravel Rust-এ কোনো migrate:rollback নেই - সবসময় ফরওয়ার্ড যাও"
title_en: "There is no migrate:rollback"
summary_bn: "down() মেথডের বদলে প্রোডাকশনে নতুন ফরওয়ার্ড মাইগ্রেশন এবং লোকালে migrate:fresh ব্যবহার করার নিয়ম।"
summary_en: "Instead of using the down() method, follow the practice of creating new forward migrations for production and using migrate:fresh for local development."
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

# There is no migrate:rollback

**Problem:** You tried to run `laravel migrate:rollback` to remove a column you added by mistake, but the command does not exist.

```bash
# If you have already deployed to production, create a new forward migration:
laravel make:migration drop_legacy_note_from_parcels

# If you have not deployed yet (local development only):
laravel migrate:fresh --seed
```

**Why this works:** In real-world production environments, the `down()` method often leads to data loss or partial rollbacks. Because of this, migrations in Laravel Rust are strictly forward-only.

> [!WARNING]
> `laravel migrate:fresh` drops all tables. Only run this in local development or test databases, never in production.

**Official Docs:** [Migrations - Writing migrations](https://laravel.com/rust/docs/migrations)

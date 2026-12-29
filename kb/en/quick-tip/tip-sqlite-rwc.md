---
id: "tip-sqlite-rwc"
slug: "tip-sqlite-rwc"
locale: "en"
translation_key: "tip-sqlite-rwc"
title_bn: "SQLite যেন নিজেই ফাইল তৈরি করে, শেষে ?mode=rwc দাও"
title_en: "Let SQLite create its own file with ?mode=rwc"
summary_bn: "নতুন মেশিনে SQLite ডেটাবেস ফাইল না থাকার এরর এড়াতে DATABASE_URL-এর শেষে ?mode=rwc যোগ করার নিয়ম।"
summary_en: "How to append ?mode=rwc to your DATABASE_URL to avoid errors when the SQLite database file is missing on a new machine."
content_type: "quick-tip"
track: "laravel-rust"
category: "database"
tags: ["database","sqlite","env","quick-tip"]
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

# Let SQLite create its own file with ?mode=rwc

**The Problem:** When you run `laravel migrate` on a new machine, SQLite throws an `unable to open database file` error because the database file does not exist yet.

```ini
DB_CONNECTION=sqlite
DATABASE_URL=sqlite://storage/app/desh_courier.sqlite?mode=rwc
```

**Why this works:** `mode=rwc` stands for Read, Write, Create. By adding this, SQLite automatically creates the `desh_courier.sqlite` file during the initial connection, so you do not need to run `touch` manually.

> [!WARNING]
> Ensure that the parent directory where the file will reside (e.g., `storage/app`) already exists.

**Official Docs:** [Installation - Databases and migrations](https://laravel.com/rust/docs/installation)

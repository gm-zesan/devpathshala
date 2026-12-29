---
id: "tip-sqlite-rwc"
slug: "tip-sqlite-rwc"
locale: "bn"
translation_key: "tip-sqlite-rwc"
title_bn: "SQLite যেন নিজেই ফাইল তৈরি করে, শেষে ?mode=rwc দাও"
title_en: "Let SQLite create its own file with ?mode=rwc"
summary_bn: "নতুন মেশিনে SQLite ডেটাবেস ফাইল না থাকার এরর এড়াতে DATABASE_URL-এর শেষে ?mode=rwc যোগ করার নিয়ম।"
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

# SQLite যেন নিজেই ফাইল তৈরি করে, শেষে ?mode=rwc দাও

**সমস্যা:** নতুন মেশিনে `laravel migrate` চালালে SQLite `unable to open database file` এরর দিচ্ছে কারণ ফাইলটি আগে থেকে বানানো নেই।

```ini
DB_CONNECTION=sqlite
DATABASE_URL=sqlite://storage/app/desh_courier.sqlite?mode=rwc
```

**কেন এটি কাজ করে:** `mode=rwc` মানে Read, Write, Create। এটি দিলে প্রথম কানেকশনের সময়ই SQLite নিজে থেকে `desh_courier.sqlite` ফাইলটি তৈরি করে নেয়, হাতে `touch` করতে হয় না।

> [!WARNING]
> ফাইলটি যে ফোল্ডারে থাকবে (যেমন `storage/app`), সেই প্যারেন্ট ডিরেক্টরি যেন আগে থেকেই বিদ্যমান থাকে।

**অফিশিয়াল ডক্স:** [Installation - Databases and migrations](https://laravel.com/rust/docs/installation)

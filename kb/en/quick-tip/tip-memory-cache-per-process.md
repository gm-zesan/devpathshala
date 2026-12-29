---
id: "tip-memory-cache-per-process"
slug: "tip-memory-cache-per-process"
locale: "en"
translation_key: "tip-memory-cache-per-process"
title_bn: "Memory ক্যাশ প্রসেস-লোকাল: মাল্টি-সার্ভারে লক ও cache:clear কাজ করে না"
title_en: "The memory cache is isolated per process"
summary_bn: "CACHE_STORE সেট না থাকলে প্রতিটি প্রসেস আলাদা মেমোরি ক্যাশ রাখে, ফলে লক শেয়ার হয় না এবং laravel cache:clear রানিং সার্ভারের RAM পরিষ্কার করতে পারে না।"
summary_en: "If CACHE_STORE is not configured, each process maintains its own memory cache. This prevents locks from being shared and means laravel cache:clear cannot clear the RAM of a running server."
content_type: "quick-tip"
track: "laravel-rust"
category: "cache"
tags: ["cache", "locks", "deployment", "laravel-rust", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Cache (Configuration)"
    url: "https://laravel.com/rust/docs/cache#configuration"
    kind: "official-docs"
---

# The memory cache is isolated per process

**The Problem:** You run `./deshcourier cache:clear` in production, but your web server still displays old rate cards, or your queue worker's `unique` job locks are not syncing with the web server.

```env
# Use a shared cache store across your web server, queue workers, and CLI
CACHE_STORE=database
# Or for high-throughput production environments:
# CACHE_STORE=redis
```

**Why this works:** The `memory` cache driver resides strictly within the RAM of a single OS process. Since your web server, `queue:work` worker, and the `cache:clear` CLI command are three separate processes, they cannot see each other's memory. This is why new Laravel Rust applications default to `CACHE_STORE=database`.

> [!WARNING]
> To ensure `unique` jobs, `debounce_for`, `on_one_runner()`, and `cache::lock` function correctly, you must use a shared `database` or `redis` store.

**Official Docs:** [Cache - Configuration](https://laravel.com/rust/docs/cache#configuration)

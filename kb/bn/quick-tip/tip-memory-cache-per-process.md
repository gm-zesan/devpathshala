---
id: "tip-memory-cache-per-process"
slug: "tip-memory-cache-per-process"
locale: "bn"
translation_key: "tip-memory-cache-per-process"
title_bn: "Memory ক্যাশ প্রসেস-লোকাল: মাল্টি-সার্ভারে লক ও cache:clear কাজ করে না"
title_en: "The memory cache is isolated per process"
summary_bn: "CACHE_STORE সেট না থাকলে প্রতিটি প্রসেস আলাদা মেমোরি ক্যাশ রাখে, ফলে লক শেয়ার হয় না এবং laravel cache:clear রানিং সার্ভারের RAM পরিষ্কার করতে পারে না।"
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

# Memory ক্যাশ প্রসেস-লোকাল: মাল্টি-সার্ভারে লক ও cache:clear কাজ করে না

**সমস্যা:** প্রোডাকশনে `./deshcourier cache:clear` চালালে, কিন্তু ওয়েব সার্ভারে পুরনো রেট কার্ডই দেখাচ্ছে, আর কিউ ওয়ার্কারের `unique` জব লক ওয়েব সার্ভারের সাথে মিলছে না।

```env
# ওয়েব সার্ভার, কিউ ওয়ার্কার ও CLI-এর মধ্যে শেয়ার্ড ক্যাশ স্টোর ব্যবহার করো
CACHE_STORE=database
# অথবা হাই-থ্রুপুট প্রোডাকশনে:
# CACHE_STORE=redis
```

**কেন এটি কাজ করে:** `memory` ক্যাশ ড্রাইভার শুধুমাত্র একটি OS প্রসেসের নিজস্ব RAM-এ থাকে। ওয়েব সার্ভার, `queue:work` ওয়ার্কার এবং `cache:clear` CLI তিনটি আলাদা প্রসেস হওয়ায় তারা একে অপরের মেমোরি দেখতে পায় না। এই কারণেই নতুন Laravel Rust অ্যাপে ডিফল্টভাবে `CACHE_STORE=database` সেট করা থাকে।

> [!WARNING]
> `unique` জব, `debounce_for`, `on_one_runner()` এবং `cache::lock` সঠিকভাবে কাজ করতে অবশ্যই শেয়ার্ড `database` বা `redis` স্টোর দরকার।

**অফিশিয়াল ডক্স:** [Cache - Configuration](https://laravel.com/rust/docs/cache#configuration)

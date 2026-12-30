---
id: "tip-go-failover-locks-stay-primary"
slug: "tip-go-failover-locks-stay-primary"
translation_key: "tip-go-failover-locks-stay-primary"
title_bn: "CACHE_STORE=failover-এ Atomic Lock কখনো ফেইলওভার হয় না"
title_en: "Atomic locks never fail over when using CACHE_STORE=failover"
summary_bn: "failover ক্যাশ স্টোরে সাধারণ Get/Put পরের স্টোরে চলে যায়, কিন্তু cache.Lock সবসময় লিস্টের প্রথম স্টোরই ব্যবহার করে যাতে স্প্লিট-ব্রেইন না ঘটে।"
content_type: "quick-tip"
track: "laravel-go"
category: "cache"
tags: ["cache","failover","atomic-locks","quick-tip","laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Cache"
    url: "https://laravel.com/go/docs/cache"
    kind: "official-docs"
locale: "en"
summary_en: "With CACHE_STORE=failover, regular cache reads and writes fall back to secondary stores, but cache.Lock always targets the first store in the list to prevent split-brain locking."
---

With `CACHE_STORE=failover`, regular cache reads and writes move to the next store if the primary fails, but **atomic locks never fail over**:

```ini
CACHE_STORE=failover
CACHE_FAILOVER_STORES=redis,database
```

If Redis is down, `cache.Lock(...).Run(...)` fails cleanly instead of acquiring a lock on `database`. Failing over locks would let two servers hold the same lock on different stores and cause double charges.

> [!TIP]
> For critical financial locks such as COD settlements, always check the error from `lock.Run` and abort the operation instead of proceeding unlocked.

**Official Docs:** [Cache - The failover store](https://laravel.com/go/docs/cache)

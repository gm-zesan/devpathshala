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
locale: "bn"
---

`CACHE_STORE=failover` ব্যবহার করলে প্রাইমারি স্টোর ডাউন হলে রিড-রাইট পরের স্টোরে চলে যায়, কিন্তু **Atomic Lock কখনো ফেইলওভার হয় না**:

```ini
CACHE_STORE=failover
CACHE_FAILOVER_STORES=redis,database
```

যদি Redis ডাউন থাকে, `cache.Lock(...).Run(...)` `database`-এ লক নেবে না বরং পরিষ্কারভাবে error দেবে। কারণ দুটি সার্ভার ভিন্ন স্টোরে একই লক নিলে ডাবল পেমেন্ট বা রেস কন্ডিশন তৈরি হতো।

> [!TIP]
> ক্রিটিক্যাল ফিন্যান্সিয়াল লকের (যেমন COD সেটেলমেন্ট) ক্ষেত্রে `lock.Run` থেকে পাওয়া `err` সবসময় চেক করে অপারেশন থামিয়ে দাও।

**অফিশিয়াল ডক্স:** [Cache - The failover store](https://laravel.com/go/docs/cache)

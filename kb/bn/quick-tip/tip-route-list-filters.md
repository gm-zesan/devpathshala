---
id: "tip-route-list-filters"
slug: "tip-route-list-filters"
locale: "bn"
translation_key: "tip-route-list-filters"
title_bn: "হ্যান্ডলার, পাথ ও মিডলওয়্যার অনুযায়ী route:list ফিল্টার করো"
title_en: "Filter route:list by handler and inspect middleware"
summary_bn: "বড় অ্যাপে নির্দিষ্ট মডিউলের রাউট, মিডলওয়্যার এবং স্ক্রিপ্টের জন্য JSON আউটপুট দেখতে laravel route:list-এর ফ্ল্যাগ ব্যবহার করো।"
content_type: "quick-tip"
track: "laravel-rust"
category: "routing"
tags: ["routing","cli","debugging","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Routing"
    url: "https://laravel.com/rust/docs/routing"
    kind: "official-docs"
---

# হ্যান্ডলার, পাথ ও মিডলওয়্যার অনুযায়ী route:list ফিল্টার করো

**সমস্যা:** DeshCourier অ্যাপে শতাধিক রাউট জমে গেছে, তুমি শুধু `parcels` হ্যান্ডলারের রাউট ও তাদের মিডলওয়্যার দেখতে চাও।

```bash
laravel route:list --handler=parcels -v
laravel route:list --path=webhooks --json
```

**কেন এটি কাজ করে:** `--handler` ফ্ল্যাগ হ্যান্ডলার মডিউল বা ফাংশনের নাম দিয়ে ফিল্টার করে, `-v` প্রতিটি রাউটে লাগানো মিডলওয়্যার লিস্ট দেখায়, আর `--json` দিলে `jq` বা CI স্ক্রিপ্টে সহজে পার্স করা যায়।

> [!TIP]
> v0.3.0+ এ API রাউট থাকলে তালিকায় `/api/{fallback}` দেখতে পাবে - এটি অজানা API URL-এ অটোমেটিক JSON 404 দেওয়ার জন্য Laravel নিজে যোগ করে।

**অফিশিয়াল ডক্স:** [Routing - Listing your routes](https://laravel.com/rust/docs/routing)

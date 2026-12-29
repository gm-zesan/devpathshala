---
id: "tip-health-route"
slug: "tip-health-route"
locale: "bn"
translation_key: "tip-health-route"
title_bn: "লোড ব্যালেন্সার ও আপটাইম মনিটরের Health Check /up-এ পয়েন্ট করো"
title_en: "Point health checks at /up"
summary_bn: "Laravel Rust-এ /up রুট বিল্ট-ইন থাকে এবং অ্যাপ বুট হলেই HTTP 200 দেয়; প্রয়োজনে src/app.rs থেকে পাথ বদলানো বা রিমুভ করা যায়।"
content_type: "quick-tip"
track: "laravel-rust"
category: "deployment"
tags: ["deployment", "health-check", "docker", "laravel-rust", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Deployment (Health checks)"
    url: "https://laravel.com/rust/docs/deployment#health-checks"
    kind: "official-docs"
---

# লোড ব্যালেন্সার ও আপটাইম মনিটরের Health Check /up-এ পয়েন্ট করো

**সমস্যা:** Caddy, Nginx, Docker বা Uptime Kuma-র জন্য আলাদা করে হেলথ চেক কন্ট্রোলার লেখার দরকার আছে কি না ভাবছ।

```bash
# কন্টেইনার বা VPS বুট হওয়ার পর হেলথ যাচাই
curl -fsS http://127.0.0.1:8000/up
```

**কেন এটি কাজ করে:** Laravel Rust-এ `GET /up` রুটটি ডিফল্টভাবে বিল্ট-ইন থাকে এবং অ্যাপ্লিকেশন সম্পূর্ণ বুট হওয়ার সাথে সাথে HTTP `200` রিটার্ন করে। কোনো ডেটাবেস বা ভারী মিডলওয়্যার ছাড়াই এটি দ্রুত সার্ভিস লাইভনেস জানায়।

> [!TIP]
> তোমার অ্যাপের কোনো রাউট `/up`-এর সাথে কনফ্লিক্ট করলে বা লোড ব্যালেন্সার অন্য পাথ (যেমন `/healthz`) চাইলে `src/app.rs` থেকে সহজেই পাথটি বদলে নেওয়া যায়।

**অফিশিয়াল ডক্স:** [Deployment - Health checks](https://laravel.com/rust/docs/deployment#health-checks)

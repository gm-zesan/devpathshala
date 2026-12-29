---
id: "tip-binary-on-servers"
slug: "tip-binary-on-servers"
locale: "bn"
translation_key: "tip-binary-on-servers"
title_bn: "প্রোডাকশন সার্ভারে laravel CLI নয়, সরাসরি কম্পাইলড বাইনারি চালাও"
title_en: "On a server, run the compiled binary directly"
summary_bn: "সার্ভারে Cargo বা laravel CLI ইনস্টল করার দরকার নেই; ./deshcourier বাইনারিই HTTP সার্ভার ও migrate/queue:work/schedule:run সব কমান্ড চালায়।"
content_type: "quick-tip"
track: "laravel-rust"
category: "deployment"
tags: ["deployment", "cli", "binary", "vps", "laravel-rust", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Deployment (Running the server)"
    url: "https://laravel.com/rust/docs/deployment#running-the-server"
    kind: "official-docs"
---

# প্রোডাকশন সার্ভারে laravel CLI নয়, সরাসরি কম্পাইলড বাইনারি চালাও

**সমস্যা:** Ubuntu VPS-এ মাইগ্রেশন আর কিউ ওয়ার্কার চালানোর জন্য কি Rust, Cargo আর `laravel` CLI ইনস্টল করতে হবে?

```bash
# কোনো সাবকমান্ড ছাড়া HTTP সার্ভার শুরু হয়
./deshcourier

# একই বাইনারি দিয়েই মাইগ্রেশন, ওয়ার্কার ও শিডিউলার
./deshcourier migrate --force
./deshcourier queue:work --queue=labels,default
./deshcourier schedule:run
```

**কেন এটি কাজ করে:** `cargo build --release` তোমার অ্যাপের সব রাউট, মাইগ্রেশন ও কনসোল কমান্ড একটিমাত্র স্ট্যান্ডঅ্যালোন বাইনারিতে বান্ডল করে দেয়। ফলে প্রোডাকশন সার্ভার বা Docker রানটাইম ইমেজ খুবই ছোট, নিরাপদ ও দ্রুত থাকে।

> [!TIP]
> বাইনারির পাশে শুধু `public/`, `resources/views/` আর `.env` (অথবা env vars) রাখলেই সার্ভার চলার জন্য যথেষ্ট।

**অফিশিয়াল ডক্স:** [Deployment - Running the server](https://laravel.com/rust/docs/deployment#running-the-server)

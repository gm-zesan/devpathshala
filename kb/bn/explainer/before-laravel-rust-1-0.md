---
id: "before-laravel-rust-1-0"
slug: "before-laravel-rust-1-0"
locale: "bn"
translation_key: "before-laravel-rust-1-0"
title_bn: "Laravel Rust 1.0-এর আগে যে ১২টি বিষয় জানা দরকার (PHP ও Go ডেভেলপারদের গাইড)"
title_en: "Before Laravel Rust 1.0: 12 Things to Know"
summary_bn: "Laravel Rust 1.0 আসার আগে ১২টি বাস্তব ফ্যাক্ট: অফিসিয়াল স্ট্যাটাস, PHP-র সাথে সহাবস্থান, কোনো লেজি লোডিং নেই, ইউনিফায়েড DB লেয়ার, Inertia/Reverb, সিঙ্গল বাইনারি, Cargo ডিস্ক স্পেস ও Laravel Go-এর সাথে তুলনা।"
content_type: "explainer"
track: "shared"
category: "ecosystem"
tags: ["ecosystem", "1.0", "laravel-rust", "laravel-go", "php-to-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs"
    url: "https://laravel.com/rust/docs"
    kind: "official-docs"
  - label: "Laravel Go Official Docs"
    url: "https://laravel.com/go/docs"
    kind: "official-docs"
---

## কী শিখবে

- Laravel Rust `v0.7.0` -> `1.0` যাত্রায় একজন Laravel PHP ডেভেলপারের যে ১২টি মূল সত্য আগে জানা উচিত।
- কোন মিথগুলো ভুল (যেমন "PHP মরে যাচ্ছে" বা "Laravel Rust মানেই শূন্য থেকে সব লেখা")।

## ১২টি জরুরি বিষয়

1. **এটি Laravel PHP-কে প্রতিস্থাপন করছে না:** Laravel PHP, Laravel Rust এবং Laravel Go তিনটিই একই Laravel পরিবারের অংশ, আলাদা ওয়ার্কলোডের জন্য।
2. **দুটোই `v0.7.0`-এ সমান্তরালে এগোচ্ছে:** ডিসেম্বর 2026 পর্যন্ত `laravel/rust-framework` ও `laravel/go-framework` দুটোই `v0.7.0` ট্যাগে।
3. **কোনো লেজি লোডিং নেই:** Rust ও Go দুই ফ্রেমওয়ার্কেই N+1 বাগ আটকাতে রিলেশন স্পষ্টভাবে ইগার-লোড (`.with()` / `With()`) করতে হয়।
4. **কোনো মাইগ্রেশন `down()` রোলব্যাক নেই:** মাইগ্রেশন ফ্ল্যাট এবং ফরওয়ার্ড-অনলি; প্রোডাকশনে স্কিমা বদলাতে নতুন ফরওয়ার্ড মাইগ্রেশন লেখাই নিয়ম।
5. **সিঙ্গল রিলিজ বাইনারি ডিপ্লয়:** সার্ভারে PHP-FPM বা Composer লাগে না; একটি কম্পাইল্ড বাইনারি আর `public/build` অ্যাসেটই যথেষ্ট।
6. **প্রথম-পার্টি Inertia, Reverb, Queues ও Workflows:** আধুনিক ফুল-স্ট্যাক অ্যাপ বানানোর প্রায় সব কোর ফিচার প্রথম-পার্টি হিসেবেই আছে।
7. **Rust-এ `sqlx` আর নেই:** `v0.3.0` থেকে Laravel Rust নিজস্ব ইউনিফায়েড ডাটাবেস ড্রাইভার লেয়ার ব্যবহার করে।
8. **CSRF মিসম্যাচে `419` নয়, `403`:** Rust ও Go দুটোতেই `v0.3.0` থেকে `403 Forbidden` + `X-CSRF-Error: token-mismatch` হেডার ব্যবহৃত হয়।
9. **Rust-এ `target/` ফোল্ডার বড় হয়:** শেয়ার্ড `build-dir` ও `debug = "line-tables-only"` ব্যবহার না করলে লোকাল ডিস্কে কয়েক গিগাবাইট জায়গা জমতে পারে।
10. **কম্পাইলারই তোমার প্রথম রিভিউয়ার:** রাউট প্যারামিটার, পলিসি মেথড, ভ্যালিডেশন ও মডেল ফিল্ডের ভুল রানটাইমে নয়, কম্পাইল টাইমেই ধরা পড়ে।
11. **হাইব্রিড আর্কিটেকচার একদম স্বাভাবিক:** অনেক টিম অ্যাডমিন রাখে Laravel PHP-তে আর হট API/ওয়ার্কার বানায় Laravel Rust বা Go-তে।
12. **অফলাইন ভার্সন-ম্যাচড ডক্স:** ফ্রেমওয়ার্কের `docs/` ফোল্ডার ক্রেট/মডিউলের সাথেই আসে, ফলে AI এজেন্ট ও ডেভেলপাররা সঠিক ভার্সনের ডক্স পড়তে পারে।

## দ্রুত সিদ্ধান্ত টেবিল

| তুমি যা চাও | প্রথম ধাপ |
| --- | --- |
| সবচেয়ে দ্রুত প্রোডাকশন MVP ও Filament | Laravel PHP 12 |
| সহজ লার্নিং কার্ভ ও দ্রুত কম্পাইল | [Laravel Go শুরু করা](/laravel-go/getting-started-with-laravel-go) |
| সর্বোচ্চ কম্পাইল-টাইম টাইপ সেফটি ও জিরো-GC | [Laravel Rust শুরু করা](/laravel-rust/getting-started-with-laravel-rust) |

## পরবর্তী ধাপ

- এই স্ট্যাকগুলো দিয়ে কী কী রিয়েল প্রোজেক্ট বানানো যায় দেখো: [১২টি Laravel Rust ও Go প্রোজেক্ট আইডিয়া](/shared/laravel-rust-and-go-project-ideas)
- অফিসিয়াল GitHub রিপোজিটরিগুলো চিনে নাও: [GitHub-এ Laravel Rust ও Go রিপো ম্যাপ](/shared/laravel-rust-on-github)

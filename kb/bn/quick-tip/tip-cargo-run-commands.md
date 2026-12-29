---
id: "tip-cargo-run-commands"
slug: "tip-cargo-run-commands"
locale: "bn"
translation_key: "tip-cargo-run-commands"
title_bn: "CI বা সার্ভারে laravel CLI না থাকলে cargo run -- ব্যবহার করো"
title_en: "No laravel CLI? Use cargo run --"
summary_bn: "GitHub Actions বা Docker কনটেইনারে laravel CLI ইনস্টল না থাকলেও cargo run -- দিয়ে একই অ্যাপ কমান্ড চালানোর উপায়।"
content_type: "quick-tip"
track: "laravel-rust"
category: "cli"
tags: ["cli","cargo","ci","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Development"
    url: "https://laravel.com/rust/docs/development"
    kind: "official-docs"
---

# CI বা সার্ভারে laravel CLI না থাকলে cargo run -- ব্যবহার করো

**সমস্যা:** CI পাইপলাইন বা নতুন Docker ইমেজে `laravel route:list` বা `laravel migrate` চালালে `laravel: command not found` আসে।

```bash
cargo run -- route:list
cargo run -- migrate --force
```

**কেন এটি কাজ করে:** `laravel` CLI মূলত তোমার অ্যাপেরই কমান্ডগুলোকে Cargo দিয়ে চালায়। `--` এর পর তুমি যেকোনো অ্যাপ কমান্ড ও তার ফ্ল্যাগ দিলে Cargo সরাসরি তোমার বাইনারির ভেতরে সেগুলো পাস করে দেয়।

> [!TIP]
> প্রোডাকশন সার্ভারে Cargo-ও রাখার দরকার নেই - একবার `cargo build --release` করে নেওয়া বাইনারি সরাসরি `./desh-courier migrate --force` হিসেবে চালাও।

**অফিশিয়াল ডক্স:** [Development - Running your application locally](https://laravel.com/rust/docs/development)

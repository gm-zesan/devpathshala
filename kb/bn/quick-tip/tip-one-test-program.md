---
id: "tip-one-test-program"
slug: "tip-one-test-program"
locale: "bn"
translation_key: "tip-one-test-program"
title_bn: "সব ফিচার টেস্ট একটি বাইনারিতে (tests/feature/main.rs) রাখো"
title_en: "Put all feature tests in one Cargo test binary"
summary_bn: "tests/ ফোল্ডারের প্রতিটি .rs ফাইল Cargo আলাদা বাইনারি হিসেবে কম্পাইল করে; tests/feature/main.rs প্যাটার্ন ব্যবহার করলে ডিস্ক ও কম্পাইল টাইম অনেক বাঁচে।"
content_type: "quick-tip"
track: "laravel-rust"
category: "testing"
tags: ["testing", "cargo", "performance", "disk-space", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Testing"
    url: "https://laravel.com/rust/docs/testing"
    kind: "official-docs"
---

# সব ফিচার টেস্ট একটি বাইনারিতে (tests/feature/main.rs) রাখো

**সমস্যা:** মাত্র ৮-১০টি ছোট ফিচার টেস্ট ফাইল লেখার পরই `target/` ফোল্ডার গিগাবাইট ছাড়িয়ে গেছে আর `cargo test` লিংক হতে অনেক সময় নিচ্ছে।

```rust
// tests/feature/main.rs
mod auth;
mod middleware;
mod parcels;
mod relationships;
```

**কেন এটি কাজ করে:** Cargo সরাসরি `tests/*.rs`-এর প্রতিটি ফাইলকে আলাদা এক্সিকিউটেবল প্রোগ্রাম হিসেবে বিল্ড করে এবং প্রতিটিতে পুরো ফ্রেমওয়ার্ক লিংক করে। সব টেস্ট `tests/feature/` সাবফোল্ডারে রেখে একটি `main.rs` থেকে `mod` করলে পুরো স্যুট একটিমাত্র বাইনারিতে কম্পাইল হয় (৮টি ফাইলে ~1.1 GB থেকে কমে ~143 MB হয়ে যায়)।

> [!TIP]
> আলাদা একটি মডিউল চালাতে চাইলে `cargo test --test feature parcels` কমান্ড দাও।

**অফিশিয়াল ডক্স:** [Testing - Writing tests](https://laravel.com/rust/docs/testing)

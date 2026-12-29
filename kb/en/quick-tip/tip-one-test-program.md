---
id: "tip-one-test-program"
slug: "tip-one-test-program"
locale: "en"
translation_key: "tip-one-test-program"
title_bn: "সব ফিচার টেস্ট একটি বাইনারিতে (tests/feature/main.rs) রাখো"
title_en: "Put all feature tests in one Cargo test binary"
summary_bn: "tests/ ফোল্ডারের প্রতিটি .rs ফাইল Cargo আলাদা বাইনারি হিসেবে কম্পাইল করে; tests/feature/main.rs প্যাটার্ন ব্যবহার করলে ডিস্ক ও কম্পাইল টাইম অনেক বাঁচে।"
summary_en: "Cargo compiles every .rs file in the tests/ folder as a separate binary. Using the tests/feature/main.rs pattern significantly saves disk space and compile time."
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

# Put all feature tests in one Cargo test binary

**The Problem:** After writing just 8-10 small feature test files, your `target/` folder exceeds a gigabyte, and `cargo test` takes forever to link.

```rust
// tests/feature/main.rs
mod auth;
mod middleware;
mod parcels;
mod relationships;
```

**Why this works:** Cargo builds every file in `tests/*.rs` as a separate executable program, linking the entire framework into each one. By keeping all tests in a `tests/feature/` subdirectory and using `mod` declarations from a single `main.rs`, the entire suite compiles into one binary (reducing size from ~1.1 GB for 8 files down to ~143 MB).

> [!TIP]
> If you want to run a specific module, use the command `cargo test --test feature parcels`.

**Official Docs:** [Testing - Writing tests](https://laravel.com/rust/docs/testing)

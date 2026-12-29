---
id: "laravel-rust-target-folder-disk-space"
slug: "laravel-rust-target-folder-disk-space"
locale: "bn"
translation_key: "laravel-rust-target-folder-disk-space"
title_bn: "Laravel Rust-এ target ফোল্ডার 10 GB নিচ্ছে? Cargo বিল্ড ক্যাশ ও ডিস্ক স্পেস কমানোর উপায়"
title_en: "Shrinking Your Laravel Rust Target Folder and Cargo Build Cache"
summary_bn: "Laravel Rust (v0.7.0)-এ শেয়ার্ড build-dir ক্যাশ, debug = line-tables-only প্রোফাইল টিউনিং, এবং cargo clean --workspace বনাম cargo clean-এর পার্থক্য জেনে গিগাবাইট ডিস্ক স্পেস বাঁচাও।"
content_type: "guide"
track: "laravel-rust"
category: "tooling"
tags: ["cargo", "disk-space", "tooling", "development", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 6
prerequisites: ["getting-started-with-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Development & Build Artifacts"
    url: "https://laravel.com/rust/docs/development"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/development.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/development.md"
    kind: "github"
---

## কী শিখবে

- কেন PHP-এর `vendor/` ফোল্ডারের (50-150 MB) তুলনায় Rust-এর `target/` ফোল্ডার কয়েক গিগাবাইট জায়গা নেয়।
- Laravel Rust v0.7.0-এর শেয়ার্ড বিল্ড ক্যাশ (`build-dir = "{cargo-cache-home}/build/laravel-rust"`) কীভাবে একাধিক প্রোজেক্টের ডুপ্লিকেট কম্পাইলেশন বাঁচায়।
- `[profile.dev]`-এ `debug = "line-tables-only"` এবং ডিপেন্ডেন্সির `debug = false` সেট করে ডিস্ক ও লিংক টাইম কমানো।
- কখন `cargo clean --workspace` আর কখন `cargo clean --release` চালাবে, এবং কেন সাধারণ `cargo clean` সাবধানে চালাতে হয়।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust ডিস্ক ব্যবহার)

| বিষয় | Laravel PHP (`vendor/`) | Laravel Rust (`target/` ও Cargo ক্যাশ) |
| --- | --- | --- |
| সাধারণ সাইজ | 60 MB - 150 MB প্রতি প্রোজেক্ট | 2 GB - 10 GB (ডিবাগ সিম্বল + ইনক্রিমেন্টাল বিল্ডসহ) |
| একাধিক প্রোজেক্টে ডুপ্লিকেশন | প্রতি প্রোজেক্টে আলাদা `vendor/` | শেয়ার্ড `build-dir` দিয়ে সব Laravel Rust অ্যাপে এক ক্যাশ |
| ক্লিন কমান্ড | `rm -rf vendor && composer install` | `cargo clean --workspace` বা `cargo clean --release` |
| ডিবাগ ইনফো ওজন | নেই (ইন্টারপ্রিটেড) | ফুল DWARF ডিবাগ সিম্বল সবচেয়ে বেশি জায়গা নেয় |

```mermaid
flowchart TD
    A["3 Laravel Rust Projects on Laptop"] --> B[".cargo/config.toml build-dir"]
    B --> C["~/.cargo/build/laravel-rust (Shared Deps Cache)"]
    C --> D["cargo clean --workspace -> Cleans ONLY current app"]
    C --> E["cargo clean (no flags) -> Wipes ALL shared deps!"]
```

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. শেয়ার্ড বিল্ড ক্যাশ (`.cargo/config.toml`) যাচাই করো

Laravel Rust-এর নতুন প্রোজেক্টগুলো `.cargo/config.toml`-এ শেয়ার্ড `build-dir` কনফিগার করে দেয়, যাতে DeshCourier-এর প্রধান অ্যাপ, অ্যাডমিন সার্ভিস এবং ওয়েবহুক ওয়ার্কার একই কম্পাইল্ড ডিপেন্ডেন্সি ভাগাভাগি করে:

```toml
# .cargo/config.toml
[build]
build-dir = "{cargo-cache-home}/build/laravel-rust"
```

এতে প্রতিটি প্রোজেক্টের ভেতরে আলাদা করে 5-8 GB ডিপেন্ডেন্সি জমতে পারে না।

### ২. ডেভ প্রোফাইলে ডিবাগ সিম্বল ছোট রাখা (`Cargo.toml`)

ডেভ বিল্ডে সবচেয়ে বেশি ডিস্ক জায়গা খায় থার্ড-পার্টি ক্রেটের ফুল ডিবাগ সিম্বল। `Cargo.toml`-এ নিচের সেটিং থাকলে ব্যাকট্রেসে তোমার নিজের কোডের লাইন নম্বর ঠিকই দেখাবে, কিন্তু ডিস্ক ও লিংকিং সময় নাটকীয়ভাবে কমবে:

```toml
# Cargo.toml
[profile.dev]
debug = "line-tables-only"

[profile.dev.package."*"]
debug = false
```

### ৩. নিরাপদ ক্লিনআপ কমান্ড

ডিলিট করার আগে কী কী মুছবে তা দেখতে সবসময় `--dry-run` চালাও:

```bash
# Preview what would be removed without deleting anything
cargo clean --dry-run

# Clean ONLY the current project's artifacts (keeps shared dependency cache)
cargo clean --workspace

# Remove only release build artifacts after testing a production build
cargo clean --release
```

## কখন ব্যবহার করবে, কখন করবে না

| কমান্ড | কখন চালাবে | কী মুছবে |
| --- | --- | --- |
| `cargo clean --dry-run` | যেকোনো ক্লিনের আগে | কিছুই মুছবে না, শুধু সম্ভাব্য ফ্রি স্পেস দেখাবে |
| `cargo clean --workspace` | একটি প্রোজেক্টের পুরনো বিল্ড সরাতে | শুধু বর্তমান ওয়ার্কস্পেস, শেয়ার্ড ডিপেন্ডেন্সি অক্ষত থাকে |
| `cargo clean --release` | লোকালি `cargo build --release` চালানোর পর | শুধু রিলিজ আর্টিফ্যাক্ট |
| `cargo clean` (ফ্ল্যাগ ছাড়া) | শুধু যখন পুরো ক্যাশ রিসেট করা জরুরি | সব Laravel Rust অ্যাপের শেয়ার্ড বিল্ড ক্যাশ |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!WARNING]
> যেহেতু `.cargo/config.toml`-এ `build-dir` পয়েন্ট করে `~/.cargo/build/laravel-rust`-এ, তাই ফ্ল্যাগ ছাড়া `cargo clean` চালালে তোমার মেশিনের সব Laravel Rust অ্যাপের শেয়ার্ড ক্যাশ মুছে যাবে এবং পরের বিল্ডে সব ডিপেন্ডেন্সি আবার শূন্য থেকে কম্পাইল হবে। শুধু বর্তমান প্রোজেক্ট ক্লিন করতে `cargo clean --workspace` ব্যবহার করো।

- **পুরনো প্রোজেক্ট আর্কাইভ করার সময় `target/` রেখে দেওয়া:** ক্লাউড ব্যাকআপ (iCloud, Dropbox) বা জিপ করার আগে `target/` বাদ দাও, নাহলে অযথা গিগাবাইট আপলোড হবে।
- **ভিন্ন Rust টুলচেইন ভার্সন জমা হওয়া:** নতুন Rust ভার্সনে আপগ্রেড করলে পুরনো ভার্সনের বিল্ড ক্যাশ জমে থাকে; কয়েক মাস পরপর `cargo clean --dry-run` চালিয়ে সাইজ দেখে নাও।

## নিজে চেষ্টা করো (Mini Challenge)

তোমার লোকাল Laravel Rust প্রোজেক্টে:
1. `.cargo/config.toml` এবং `Cargo.toml` খুলে দেখো `build-dir` ও `debug = "line-tables-only"` আছে কিনা।
2. টার্মিনালে `cargo clean --dry-run` চালিয়ে দেখো কত MB/GB আর্টিফ্যাক্ট জমা আছে।

## পরবর্তী ধাপ

- Laravel Rust দিয়ে সম্পূর্ণ একটি রিয়েল-ওয়ার্ল্ড অ্যাপ বানাতে পড়ো: [Laravel Rust দিয়ে Uptime Monitor তৈরি](/laravel-rust/build-an-uptime-monitor-with-laravel-rust)
- PHP অ্যাপকে ধাপে ধাপে Laravel Rust-এ মাইগ্রেট করতে পড়ো: [Laravel PHP অ্যাপকে Laravel Rust-এ মাইগ্রেট করা](/laravel-rust/migrating-a-laravel-php-app-to-laravel-rust)

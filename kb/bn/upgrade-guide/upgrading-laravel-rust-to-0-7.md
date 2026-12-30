---
id: "upgrading-laravel-rust-to-0-7"
slug: "upgrading-laravel-rust-to-0-7"
locale: "bn"
translation_key: "upgrading-laravel-rust-to-0-7"
title_bn: "Laravel Rust 0.5 থেকে 0.7 আপগ্রেড গাইড: সব ব্রেকিং চেঞ্জ ও AI আপগ্রেড ওয়ার্কফ্লো"
title_en: "Upgrading Laravel Rust to 0.7 (Covering v0.5, v0.6, and v0.7)"
summary_bn: "Laravel Rust v0.5.0, v0.6.0 এবং v0.7.0-এর সব ব্রেকিং চেঞ্জ, বিহেভিয়রাল আপডেট (ASSET_URL, প্লুরাল টেবিল নাম, Option জব ডিসপ্যাচ) এবং অফিসিয়াল upgrading-laravel-rust স্কিল শেখো।"
content_type: "upgrade-guide"
track: "laravel-rust"
category: "upgrading"
tags: ["upgrading", "breaking-changes", "v0.5.0", "v0.6.0", "v0.7.0", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["upgrading-laravel-rust-to-0-4"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "laravel/rust-framework v0.7.0 - docs/upgrade.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/upgrade.md"
    kind: "release-notes"
  - label: "Laravel Rust Official Docs - Upgrading"
    url: "https://laravel.com/rust/docs/upgrading"
    kind: "official-docs"
---

## কী শিখবে

- `v0.4.0` থেকে `v0.5.0`, `v0.6.0` এবং সর্বশেষ `v0.7.0` পর্যন্ত প্রতিটি ভার্সনের ব্রেকিং চেঞ্জ ও সঠিক সমাধান।
- কোন পরিবর্তনগুলো কম্পাইল এরর দেয় আর কোনগুলো (যেমন প্লুরাল টেবিল নাম ও `ASSET_URL`) কম্পাইল হয়েও রানটাইমে আচরণ বদলে দেয়।
- অফিসিয়াল `upgrading-laravel-rust` এজেন্ট স্কিল দিয়ে স্বয়ংক্রিয়ভাবে আপগ্রেড ও ভেরিফিকেশন চালানো।

## ভার্সন অনুযায়ী সব ব্রেকিং চেঞ্জ এক নজরে

| ভার্সন | ব্রেকিং চেঞ্জ | কী সার্চ করবে | সঠিক সমাধান |
|---|---|---|---|
| **v0.5.0** | জব ডিসপ্যাচ এখন `Option` রিটার্ন করে | `dispatch(` | কন্ডিশনাল বা ক্যানসেলড ডিসপ্যাচের জন্য `Option` হ্যান্ডেল করো |
| **v0.5.0** | `retry_on_lost_connection` সরানো হয়েছে | `retry_on_lost_connection` | ডাটাবেস কনফিগ থেকে ফিল্ডটি মুছে দাও |
| **v0.5.0** | `config::app::App`-এ `locale` ও `fallback_locale` যোগ হয়েছে | `App {` | `..App::from_env(env)` ব্যবহার করো |
| **v0.6.0** | ইংরেজি প্লুরাল নিয়ম বদলেছে (`Feedback` -> `feedback`, `Medium` -> `media`, `Schema` -> `schemas`) | `#[model]` | পুরনো টেবিল নাম রাখতে `#[model(table = "feedbacks")]` বসাও |
| **v0.6.0** | `isolation_lock_expires_at` এখন `isolated_for` | `isolation_lock_expires_at` | মেথডটি `isolated_for(...)`-এ রিনেম করো |
| **v0.6.0** | `RelationCount` এখন `RelationAggregate<u64>` | `RelationCount` | টাইপ অ্যানোটেশন `RelationAggregate<u64>` করো |
| **v0.6.0** | `distinct` ভ্যালিডেশন রুল এখন লিস্টের ওপর দরকার | `distinct` | স্কেলার ফিল্ড থেকে সরিয়ে `Vec<T>` ফিল্ডে বসাও |
| **v0.7.0** | `config::app::App`-এ `asset_url: Option<String>` যোগ হয়েছে | `App {` | `asset_url: None` বা `..App::from_env(env)` যোগ করো |

## v0.7.0-এ যে বিহেভিয়রাল পরিবর্তনগুলো ডিপ্লয়ের আগে চেক করবে

কম্পাইল পাস করলেও v0.7.0-এ নিচের ৫টি পরিবর্তন রানটাইম আচরণ বদলাতে পারে:

1. **`ASSET_URL` এখন সত্যিই কাজ করে:** আগে `ASSET_URL` রানটাইমে ইগনোর হতো। এখন এটি সেট থাকলে Vite অ্যাসেট ওই CDN URL থেকে লোড হবে। ডিপ্লয়ের আগে `public/build` CDN-এ আপলোড করো অথবা `.env` থেকে `ASSET_URL` সরিয়ে দাও।
2. **AI কথোপকথনে ফাইল রেফারেন্স:** স্টোর করা AI কনভারসেশন এখন ডিস্ক বা লোকাল পাথের ফাইল রেফারেন্স রেখে দেয় এবং পরের টার্নে আবার পড়ে। প্রথম উত্তরের পর ফাইল ডিলিট করে দিলে পরের টার্ন ফেইল করবে।
3. **Gemini-তে `web_search()` ডোমেইন ফিল্টার:** OpenAI ও xAI ডোমেইন allow/block সাপোর্ট করে, কিন্তু Gemini করে না। v0.7.0-এ Gemini-তে ডোমেইন ফিল্টার দিলে এখন নীরবে ইগনোর না হয়ে এরর দেবে।
4. **Typesense-এ `null` ফিল্টার:** Typesense-এ `null` ফিল্টার এখন এরর দেয়। এর বদলে `has_author`-এর মতো বুলিয়ান ফিল্ড ইনডেক্স করে ফিল্টার করো।
5. **`workflow:recover`-এ ১৫ মিনিট ওয়েট:** ব্যস্ত কিউয়ে থাকা জব যেন ডুপ্লিকেট না হয়, তাই এখন ১৫ মিনিট ওভারডিউ না হলে `workflow:recover` রিকোয়েস্ট রিকিউ করে না।

## আপগ্রেড ফ্লো ও চেকলিস্ট

```mermaid
flowchart LR
    A["Cargo.toml আপডেট + cargo update -p laravel-rust"] --> B["v0.5 -> v0.6 -> v0.7 ক্রমানুসারে চেঞ্জ অ্যাপ্লাই"]
    B --> C["cargo fmt && cargo clippy --all-targets"]
    C --> D["cargo test && cargo run -- route:list"]
    D --> E[".env (ASSET_URL, SQS_REGION) ও প্লুরাল টেবিল নাম যাচাই"]
```

### `config::app::App` ফিক্স উদাহরণ (v0.5 -> v0.7)

```rust
use laravel::config::app::App;

pub fn app_config(env: &laravel::config::Env) -> App {
    App {
        name: "DeshCourier".to_owned(),
        ..App::from_env(env)
    }
}
```

### অফিসিয়াল AI আপগ্রেড স্কিল ব্যবহার

Laravel Rust স্টার্টার কিটে `.agents/skills/upgrading-laravel-rust/SKILL.md` স্কিল যুক্ত থাকে। তোমার কোডিং এজেন্টকে শুধু `Upgrade Laravel to the latest version.` বললেই সে `Cargo.toml` আপডেট করে, নতুন ক্রেটের `docs/upgrade.md` পড়ে সব ব্রেকিং চেঞ্জ অ্যাপ্লাই করে এবং `cargo clippy` ও `cargo test` চালিয়ে রিপোর্ট দেয়।

## পরবর্তী ধাপ

- আগের ভার্সনের পরিবর্তন দেখতে পড়ো: [Laravel Rust 0.4 আপগ্রেড গাইড](/laravel-rust/upgrading-laravel-rust-to-0-4)
- সম্পূর্ণ সার্ভিস কন্টেইনার ও লাইফসাইকেল পড়ো: [Laravel Rust-এ সার্ভিস কন্টেইনার ও লাইফসাইকেল](/laravel-rust/service-container-and-lifecycle-in-laravel-rust)

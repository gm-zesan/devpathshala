---
id: "laravel-rust-1-0-release-date"
slug: "laravel-rust-1-0-release-date"
locale: "bn"
translation_key: "laravel-rust-1-0-release-date"
title_bn: "Laravel Rust 1.0 রিলিজ রোডম্যাপ: v0.7.0-এর অবস্থান ও 1.0-এর আগে কী প্রস্তুতি নেবে"
title_en: "Laravel Rust 1.0 Release Timeline and Roadmap"
summary_bn: "ডিসেম্বর 2026 পর্যন্ত Laravel Rust v0.7.0-এ পৌঁছেছে। 1.0 স্টেবল রিলিজের লক্ষ্যমাত্রা, v0.2 থেকে v0.7 পর্যন্ত কী কী বড় পরিবর্তন এসেছে এবং তোমার টিমের প্রস্তুতি প্ল্যান জেনে নাও।"
content_type: "news-release"
track: "laravel-rust"
category: "releases"
tags: ["releases", "roadmap", "v0.7.0", "1.0", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 6
prerequisites: ["is-laravel-rust-production-ready"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "laravel/rust-framework Releases & Tags"
    url: "https://github.com/laravel/rust-framework/releases"
    kind: "release-notes"
  - label: "laravel/rust-framework v0.7.0 - docs/upgrade.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/upgrade.md"
    kind: "release-notes"
---

## কী শিখবে

- Laravel Rust-এর বর্তমান ভার্সন (`v0.7.0`, রিলিজ: ডিসেম্বর 2026) এবং `1.0.0`-এর দিকে রিলিজ ক্যাডেন্স।
- `v0.3.0` থেকে `v0.7.0` পর্যন্ত কোন বড় আর্কিটেকচারাল মাইলস্টোনগুলো ইতিমধ্যেই লক হয়ে গেছে।
- 1.0 আসার জন্য অপেক্ষা না করে এখনই কীভাবে ছোট পাইলট সার্ভিস বা লার্নিং প্রোজেক্ট শুরু করবে।

## সহজ তুলনা (রিলিজ টাইমলাইন: v0.3.0 থেকে 1.0)

| ভার্সন | মূল পরিবর্তন ও মাইলস্টোন | বর্তমান অবস্থা |
| --- | --- | --- |
| `v0.3.0` | নিজস্ব DB ড্রাইভার লেয়ার (sqlx অপসারণ), CSRF `403 TokenMismatch` | প্রকাশিত |
| `v0.4.0` | ভ্যালিডেশন ব্র্যাকেট সিনট্যাক্স, `load_where`, লোয়ারকেস `Ulid`, S3 অপশন | প্রকাশিত |
| `v0.5.0` - `v0.6.0` | বিল্ট-ইন লগইন থ্রটলিং, API পরিমার্জন ও স্টেবিলিটি | প্রকাশিত |
| `v0.7.0` | `App.asset_url`, CDN Vite অ্যাসেট, AI ফাইল কনভারসেশন আপডেট | বর্তমান লেটেস্ট (2026-12-27) |
| `v1.0.0` | সেমান্টিক ভার্সনিং স্টেবিলিটি গ্যারান্টি (অফিশিয়াল তারিখ এখনো ঘোষণা হয়নি) | আসন্ন |

```mermaid
flowchart LR
    A["v0.3.0 Unified DB API"] --> B["v0.4.0 Validation & ULID"]
    B --> C["v0.5.0 - v0.6.0 Auth & Stability"]
    C --> D["v0.7.0 Latest (Dec 2026)"]
    D --> E["v1.0.0 Stable SemVer (date not announced)"]
```

## 1.0 রিলিজের আগে তুমি কী করবে

1. **`v0.7.0` দিয়ে এখনই শেখা শুরু করো:** রাউটিং, `#[model]`, `#[laravel::input]`, `#[policy]`, Queues, Scheduler এবং Inertia-র কোর ডিজাইন এখন স্থিতিশীল। আজকে যা শিখবে তা 1.0-এ সরাসরি কাজে লাগবে।
2. **অফিশিয়াল `docs/upgrade.md` ফলো করো:** প্রতিটি মাইনর রিলিজে কী বদলেছে তার সার্চ-অ্যান্ড-রিপ্লেস গাইড রিপোতেই থাকে।
3. **`Cargo.lock` পিন করে রাখো:** প্রি-1.0 প্রোজেক্টে সবসময় `Cargo.lock` ভার্সন কন্ট্রোলে কমিট রাখো।

## কখন অপেক্ষা করবে, কখন শুরু করবে

| তোমার লক্ষ্য | এখনই শুরু নাকি 1.0-এর জন্য অপেক্ষা | কেন |
| --- | --- | --- |
| শেখা, প্রোটোটাইপ, ইন্টারনাল সার্ভিস | এখনই `v0.7.0` দিয়ে শুরু করো | কোর এপিআই প্রায় চূড়ান্ত, সময় বাঁচবে |
| মাল্টি-ইয়ার এন্টারপ্রাইজ LTS প্রোজেক্ট | `v1.0.0` ট্যাগের জন্য অপেক্ষা করো | 1.0-এর পর মাইনর ভার্সনে ব্রেকিং চেঞ্জ থাকবে না |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!NOTE]
> ওপেন-সোর্স রিলিজের তারিখ সবসময় চূড়ান্ত স্টেবিলিটি ও বাগ ফিক্সের ওপর নির্ভর করে। প্রোডাকশন রোডম্যাপের জন্য সবসময় `github.com/laravel/rust-framework/releases` পাতাটি প্রাথমিক সূত্র হিসেবে যাচাই করো।

## নিজে চেষ্টা করো (Mini Challenge)

তোমার লোকাল প্রোজেক্টে `Cargo.toml`-এ `laravel-rust` ভার্সন চেক করো এবং `docs/upgrade.md`-এ `v0.7.0` সেকশনের সব পয়েন্ট তোমার কোডবেসে প্রযোজ্য কিনা মিলিয়ে নাও।

## পরবর্তী ধাপ

- 1.0-এর আগে ১২টি জরুরি বিষয় জানতে পড়ো: [Laravel Rust 1.0-এর আগে যে ১২টি বিষয় জানা দরকার](/shared/before-laravel-rust-1-0)
- অফিসিয়াল ডকুমেন্টেশন সহজে নেভিগেট করতে পড়ো: [Laravel Rust ডকুমেন্টেশন ম্যাপ](/laravel-rust/laravel-rust-docs-explained)

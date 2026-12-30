---
id: "feature-flags-in-laravel-rust"
slug: "feature-flags-in-laravel-rust"
locale: "bn"
translation_key: "feature-flags-in-laravel-rust"
title_bn: "Laravel Rust-এ ফিচার ফ্ল্যাগ: #[flag], স্কোপড রোলআউট ও Lottery পার্সেন্টেজ"
title_en: "Feature Flags in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::feature::table!(), #[flag] ম্যাক্রো, মার্চেন্ট-স্কোপড রোলআউট, Lottery::odds() পার্সেন্টেজ এবং টেস্টে ফ্ল্যাগ ওভাররাইড শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "tooling"
tags: ["feature-flags", "pennant", "rollout", "lottery", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: ["migrations-and-the-database-in-laravel-rust", "typed-models-for-eloquent-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Feature Flags"
    url: "https://laravel.com/rust/docs/feature-flags"
    kind: "official-docs"
---

## কী শিখবে

- `laravel::feature::table!()` দিয়ে `features` টেবিল তৈরি করে ডাটাবেসে স্থায়ী স্কোপড ফিচার ফ্ল্যাগ রাখা।
- `#[flag]` ও `Lottery::odds(1, 10)` দিয়ে ধাপে ধাপে (যেমন ১০% মার্চেন্টের জন্য) নতুন ফিচার রোলআউট করা যাতে একই মার্চেন্ট বারবার ভিন্ন অভিজ্ঞতা না পায়।
- কনসোল বা হ্যান্ডলার থেকে নির্দিষ্ট মার্চেন্টের জন্য ফ্ল্যাগ অ্যাক্টিভেট/ডিঅ্যাক্টিভেট করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP (Pennant) | Laravel Rust (v0.7.0 বিল্ট-ইন) |
|---|---|---|
| টেবিল মাইগ্রেশন | `vendor:publish --tag=pennant-migrations` | `laravel::feature::table!();` |
| ফ্ল্যাগ ডিফাইন | `Feature::define('same-day', fn (User $u) => ...)` | `#[flag] pub fn same_day(user: &User) -> bool { ... }` |
| পার্সেন্টেজ রোলআউট | `Lottery::odds(1, 10)` | `Lottery::odds(1, 10).draw()` |

## ফিচার ফ্ল্যাগ রেজোলিউশন ফ্লো

```mermaid
flowchart LR
    A["মার্চেন্টের জন্য ফ্ল্যাগ চেক"] --> B{"features টেবিলে (name, scope) আছে?"}
    B -->|"হ্যাঁ"| C["সংরক্ষিত মান ফেরত (কনসিস্টেন্ট)"]
    B -->|"না"| D["#[flag] ফাংশন রান (যেমন Lottery::odds)"]
    D --> E["মানটি DB-তে সেভ করে ফেরত দাও"]
```

## কখন ব্যবহার করবে, কখন করবে না

| ব্যবহার | উপযুক্ত? | কারণ |
|---|---|---|
| নতুন Same-Day Delivery বিটা ১০% মার্চেন্টে রোলআউট | হ্যাঁ | ডাটাবেসে স্কোপ সেভ থাকায় একই মার্চেন্ট সবসময় একই ভার্সন দেখে |
| অ্যাডমিন প্যানেল থেকে কোনো মার্চেন্টের প্রিমিয়াম ফিচার অন/অফ করা | হ্যাঁ | ডিপ্লয় ছাড়াই রানটাইমে কন্ট্রোল করা যায় |
| স্থায়ী রোল-ভিত্তিক পারমিশন (RBAC) | না | তার জন্য `#[policy]` ও অথরাইজেশন ব্যবহার করো |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `features` টেবিল মাইগ্রেশন

```rust
// database/migrations/2026_12_29_000000_create_features_table.rs
laravel::feature::table!();
```

### ধাপ ২: `#[flag]` দিয়ে রোলআউট ডিফাইন করা

`src/features.rs` ফাইলে DeshCourier-এর নতুন ইনস্ট্যান্ট COD সেটেলমেন্ট ফিচারটি স্টাফ এবং ১০% মার্চেন্টের জন্য চালু করো:

```rust
// src/features.rs
use laravel::feature::flag;
use laravel::lottery::Lottery;

use crate::models::User;

#[flag]
pub fn instant_cod_settlement(user: &User) -> bool {
    user.is_staff || Lottery::odds(1, 10).draw()
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **ফ্ল্যাগ রিনেম করলে পুরনো রো:** ফাংশনের নাম বদলালে ডাটাবেসের পুরনো `name` কলাম ম্যাচ করবে না। রিনেম করতে চাইলে অ্যাট্রিবিউটে স্টোরড নাম পিন করে রাখো।
- **`src/lib.rs`-এ ডিক্লেয়ার করা:** `pub mod features;` ডিক্লেয়ার না করলে `#[flag]` রেজিস্টার হবে না।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য `#[flag] pub fn ai_parcel_support(user: &User) -> bool` তৈরি করো যা স্টাফদের জন্য `true` এবং বাকিদের জন্য `Lottery::odds(1, 20).draw()` রিটার্ন করবে।

## পরবর্তী ধাপ

- কনকারেন্ট টাস্ক ও এক্সটার্নাল প্রসেস শিখতে পড়ো: [Laravel Rust-এ কনকারেন্সি, টাস্ক ও প্রসেস](/laravel-rust/concurrency-tasks-and-processes-in-laravel-rust)
- `Lottery`, `Time` ও `Strings` ইউটিলিটি দেখো: [Laravel Rust ইউটিলিটি: Time, Strings ও Lottery](/laravel-rust/utilities-time-strings-and-lottery-in-laravel-rust)

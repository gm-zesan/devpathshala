---
id: "upgrading-laravel-rust-to-0-4"
slug: "upgrading-laravel-rust-to-0-4"
locale: "bn"
translation_key: "upgrading-laravel-rust-to-0-4"
title_bn: "Laravel Rust 0.4 আপগ্রেড গাইড: ভ্যালিডেশন ব্র্যাকেট, load_where, লোয়ারকেস Ulid ও S3Disk"
title_en: "Upgrading Laravel Rust to 0.4: Every Breaking Change and Its Fix"
summary_bn: "Laravel Rust v0.4.0-এর ৭টি ব্রেকিং চেঞ্জ ও সমাধান: one_of([...]) ব্র্যাকেট সিনট্যাক্স, load_where রিজার্ভড মেথড, লোয়ারকেস Ulid, RequestGuard &mut Request, স্কোপড বাইন্ডিং ও S3Disk ফিল্ড।"
content_type: "upgrade-guide"
track: "laravel-rust"
category: "upgrading"
tags: ["upgrading", "breaking-changes", "v0.4.0", "validation", "ulid", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: ["upgrading-laravel-rust-to-0-3"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "laravel/rust-framework v0.7.0 - docs/upgrade.md (v0.4.0)"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/upgrade.md#v0-4-0"
    kind: "release-notes"
---

## কী শিখবে

- `v0.4.0`-এ আসা ৭টি ব্রেকিং API পরিবর্তনের সম্পূর্ণ তালিকা ও প্রতিটির সঠিক সমাধান।
- কীভাবে `#[validate(one_of([...]))]`, `laravel::str::Ulid`, `RequestGuard::user(&mut Request)` এবং `S3Disk` স্ট্রাক্ট আপডেট করবে।

## সব ৭টি ব্রেকিং চেঞ্জ এক নজরে

| # | পরিবর্তিত অংশ | কী বদলেছে (`v0.4.0+`) | সমাধান |
| --- | --- | --- | --- |
| ১ | `#[validate]` চয়েস রুল | `one_of`, `not_one_of`, `contains`, `doesnt_contain` এখন ব্র্যাকেট অ্যারে নেয় | `one_of("a", "b")` -> `one_of(["a", "b"])` |
| ২ | `#[model]` মেথড নাম | মডেলে নতুন `load_where` মেথড যুক্ত হয়েছে | মডেলে `load_where` নামে ফিল্ড/মেথড থাকলে রিনেম করো |
| ৩ | `laravel::str::Ulid` | নিজস্ব লোয়ারকেস টাইপ (আগের `ulid` ক্রেট রি-এক্সপোর্ট নয়) | আপারকেস তুলনা বা ক্রেট-স্পেসিফিক মেথড আপডেট করো |
| ৪ | `TypesenseEngine` | নতুন `embedding_api_key` ফিল্ড যুক্ত হয়েছে | স্ট্রাক্ট লিটারেলে `..TypesenseEngine::from_env(env)` ব্যবহার করো |
| ৫ | স্কোপড নেস্টেড রাউট বাইন্ডিং | চাইল্ড মডেলে কাস্টম কী থাকলে প্যারেন্ট রিলেশন থাকা বাধ্যতামূলক | মডেলের মাঝে `has_many` / `belongs_to` রিলেশন ডিফাইন করো |
| ৬ | `RequestGuard::user` | এখন `&Request`-এর বদলে `&mut Request` নেয় | কাস্টম গার্ড ইমপ্লিমেন্টেশনে প্যারামিটার `&mut Request` করো |
| ৭ | `S3Disk` কনফিগ স্ট্রাক্ট | `prefix`, `connect_timeout`, `timeout` ফিল্ড যুক্ত হয়েছে | `S3Disk::new(...)` বিল্ডার অথবা `..S3Disk::from_env(env)` ব্যবহার করো |

## কোড ফিক্স উদাহরণ

### ১. ভ্যালিডেশন ব্র্যাকেট সিনট্যাক্স

```rust
use laravel::prelude::*;

#[laravel::input]
pub struct UpdateParcelStatus {
    // Before (v0.3): #[validate(one_of("pending", "picked_up", "delivered"))]
    // After (v0.4+ / v0.7.0):
    #[validate(required, one_of(["pending", "picked_up", "delivered"]))]
    pub status: String,
}
```

### ২. কাস্টম `RequestGuard` সিগনেচার

```rust
// Change request: &Request -> request: &mut Request
// async fn user(&self, request: &mut Request) -> laravel::Result<Option<Self::User>>
```

> [!TIP]
> কনফিগ স্ট্রাক্ট (`S3Disk`, `TypesenseEngine`, `App`) কখনো ম্যানুয়ালি সব ফিল্ড লিখে বানাবে না। সবসময় `..Struct::from_env(env)` অথবা বিল্ডার মেথড ব্যবহার করলে ভবিষ্যতের মাইনর রিলিজে নতুন ফিল্ড এলেও কোড ভাঙবে না।

## পরবর্তী ধাপ

- Laravel Rust বনাম Laravel Go-এর তুলনা পড়ো: [Laravel Rust বনাম Laravel Go](/shared/laravel-rust-vs-laravel-go)
- `v0.7.0` পর্যন্ত সব ডকুমেন্টেশন ম্যাপ দেখতে পড়ো: [Laravel Rust ডকুমেন্টেশন ম্যাপ](/laravel-rust/laravel-rust-docs-explained)

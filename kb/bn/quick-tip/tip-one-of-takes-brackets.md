---
id: "tip-one-of-takes-brackets"
slug: "tip-one-of-takes-brackets"
locale: "bn"
translation_key: "tip-one-of-takes-brackets"
title_bn: "one_of ও লিস্ট রুলে অপশনগুলো ব্র্যাকেটে দাও (v0.4.0+)"
title_en: "Wrap one_of and list validation choices in brackets"
summary_bn: "v0.4.0 থেকে one_of, not_one_of, contains এবং doesnt_contain রুলে অ্যারে ব্র্যাকেট [...] ব্যবহার করা বাধ্যতামূলক।"
content_type: "quick-tip"
track: "laravel-rust"
category: "validation"
tags: ["validation", "breaking-change", "one-of", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Upgrade Guide - v0.4.0"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md#v0-4-0"
    kind: "release-notes"
---

# one_of ও লিস্ট রুলে অপশনগুলো ব্র্যাকেটে দাও (v0.4.0+)

**সমস্যা:** পুরোনো টিউটোরিয়াল দেখে `#[validate(one_of("pending", "dispatched"))]` লিখেছ, কিন্তু v0.7.0-এ কম্পাইল এরর আসছে।

```rust
use laravel::prelude::*;

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateParcelStatus {
    // v0.4.0+ থেকে ব্র্যাকেট [...] বাধ্যতামূলক
    #[validate(required, one_of(["pending", "in_transit", "delivered"]))]
    pub status: String,
}
```

**কেন এটি কাজ করে:** v0.4.0 থেকে `one_of`, `not_one_of`, `contains` এবং `doesnt_contain` রুলগুলো Rust অ্যারে সিনট্যাক্স নেয়। এতে কনস্ট্যান্ট বা স্লাইসের সাথে সিনট্যাক্স সামঞ্জস্যপূর্ণ থাকে।

> [!NOTE]
> কন্ডিশনাল রুলে (যেমন `required_if(status, ["pending", "in_transit"])`) অ্যারে দিলে সেটি তালিকাভুক্ত যেকোনো একটি ভ্যালু ম্যাচ করে।

**অফিশিয়াল ডক্স:** [Upgrade Guide - v0.4.0](https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md#v0-4-0)

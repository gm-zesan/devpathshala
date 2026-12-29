---
id: "tip-one-of-takes-brackets"
slug: "tip-one-of-takes-brackets"
locale: "en"
translation_key: "tip-one-of-takes-brackets"
title_bn: "one_of ও লিস্ট রুলে অপশনগুলো ব্র্যাকেটে দাও (v0.4.0+)"
title_en: "Wrap one_of and list validation choices in brackets"
summary_bn: "v0.4.0 থেকে one_of, not_one_of, contains এবং doesnt_contain রুলে অ্যারে ব্র্যাকেট [...] ব্যবহার করা বাধ্যতামূলক।"
summary_en: "Starting from v0.4.0, using array brackets [...] is mandatory for one_of, not_one_of, contains, and doesnt_contain rules."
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

# Wrap one_of and list validation choices in brackets (v0.4.0+)

**The Problem:** You followed an older tutorial and wrote `#[validate(one_of("pending", "dispatched"))]`, but you are getting a compilation error in v0.7.0.

```rust
use laravel::prelude::*;

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateParcelStatus {
    // Brackets [...] are mandatory from v0.4.0+
    #[validate(required, one_of(["pending", "in_transit", "delivered"]))]
    pub status: String,
}
```

**Why this works:** Since v0.4.0, the `one_of`, `not_one_of`, `contains`, and `doesnt_contain` rules expect Rust array syntax. This ensures consistency with constants and slices.

> [!NOTE]
> When using an array in conditional rules (e.g., `required_if(status, ["pending", "in_transit"])`), it will match if the value matches any of the items in the list.

**Official Docs:** [Upgrade Guide - v0.4.0](https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md#v0-4-0)

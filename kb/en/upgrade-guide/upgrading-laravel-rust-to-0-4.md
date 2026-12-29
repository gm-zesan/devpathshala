---
id: "upgrading-laravel-rust-to-0-4"
slug: "upgrading-laravel-rust-to-0-4"
locale: "en"
translation_key: "upgrading-laravel-rust-to-0-4"
title_bn: "Laravel Rust 0.4 আপগ্রেড গাইড: ভ্যালিডেশন ব্র্যাকেট, load_where, লোয়ারকেস Ulid ও S3Disk"
title_en: "Upgrading Laravel Rust to 0.4: Every Breaking Change and Its Fix"
summary_bn: "Laravel Rust v0.4.0-এর ৭টি ব্রেকিং চেঞ্জ ও সমাধান: one_of([...]) ব্র্যাকেট সিনট্যাক্স, load_where রিজার্ভড মেথড, লোয়ারকেস Ulid, RequestGuard &mut Request, স্কোপড বাইন্ডিং ও S3Disk ফিল্ড।"
summary_en: "Every breaking change in Laravel Rust v0.4.0 and its exact fix: bracketed validation choice arrays, reserved load_where on models, lowercase Ulid, RequestGuard &mut Request, scoped bindings, and new S3Disk/TypesenseEngine fields."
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

## What You'll Learn

- All 7 breaking API changes introduced in `v0.4.0` and how to fix each one cleanly.
- Updating `#[validate(one_of([...]))]`, `laravel::str::Ulid`, `RequestGuard::user(&mut Request)`, and config struct literals.

## All 7 Breaking Changes at a Glance

| # | Area | What Changed (`v0.4.0+`) | Fix |
| --- | --- | --- | --- |
| 1 | `#[validate]` choice rules | `one_of`, `not_one_of`, `contains`, `doesnt_contain` require bracketed arrays | `one_of("a", "b")` -> `one_of(["a", "b"])` |
| 2 | `#[model]` method name | Models gained a built-in `load_where` relationship loader | Rename any model field or method named `load_where` |
| 3 | `laravel::str::Ulid` | Now its own lowercase type instead of re-exporting `ulid::Ulid` | Update uppercase string comparisons or crate-specific calls |
| 4 | `TypesenseEngine` | Added `embedding_api_key` field | Use `..TypesenseEngine::from_env(env)` in struct literals |
| 5 | Scoped nested route bindings | Custom child keys require an explicit model relationship to the parent | Define `has_many` / `belongs_to` between parent and child |
| 6 | `RequestGuard::user` | Signature changed from `&Request` to `&mut Request` | Update custom guard implementations to `request: &mut Request` |
| 7 | `S3Disk` config struct | Added `prefix`, `connect_timeout`, and `timeout` fields | Prefer `S3Disk::new(...)` builders or `..S3Disk::from_env(env)` |

## Code Fix Examples

### 1. Validation Choice Brackets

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

### 2. Custom `RequestGuard` Signature

```rust
// Change request: &Request -> request: &mut Request
// async fn user(&self, request: &mut Request) -> laravel::Result<Option<Self::User>>
```

> [!TIP]
> Avoid exhaustive struct literals on framework config structs (`S3Disk`, `TypesenseEngine`, `App`). Use builder methods or `..Struct::from_env(env)` so new fields added in future releases do not break your config files.

## Next Steps

- Compare Laravel Rust and Laravel Go: [Laravel Rust vs Laravel Go](/shared/laravel-rust-vs-laravel-go)
- Browse the full docs map for `v0.7.0`: [Laravel Rust Docs Explained](/laravel-rust/laravel-rust-docs-explained)

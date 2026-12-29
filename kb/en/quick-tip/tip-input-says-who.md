---
id: "tip-input-says-who"
slug: "tip-input-says-who"
locale: "en"
translation_key: "tip-input-says-who"
title_bn: "প্রতিটি #[laravel::input] স্ট্রাক্টে অথরাইজেশন ঘোষণা বাধ্যতামূলক"
title_en: "Every input struct must declare who may submit it"
summary_bn: "#[laravel::input] স্ট্রাক্টে #[validate(anyone)], #[validate(authenticated)] অথবা ValidatesRequest না দিলে কম্পাইল হবে না।"
summary_en: "The #[laravel::input] struct will fail to compile if you do not include #[validate(anyone)], #[validate(authenticated)], or ValidatesRequest."
content_type: "quick-tip"
track: "laravel-rust"
category: "validation"
tags: ["validation", "authorization", "input", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Validation"
    url: "https://laravel.com/rust/docs/validation#typed-input"
    kind: "official-docs"
---

# Every input struct must declare who may submit it

**The Problem:** You have created a public parcel tracking feedback form and are trying to pass it to a `Valid<TrackFeedback>` handler, but the project refuses to compile.

```rust
use laravel::prelude::*;

#[laravel::input]
#[validate(anyone)] // Mandatory even for public forms
pub struct TrackFeedback {
    #[validate(required, max_length(32))]
    pub tracking_code: String,
    #[validate(required, max_length(500))]
    pub comment: String,
}
```

**Why this works:** To prevent security vulnerabilities, Laravel Rust enforces at compile-time that every input type must explicitly declare who is authorized to submit it. You must use either `#[validate(anyone)]`, `#[validate(authenticated)]`, or implement `ValidatesRequest`.

> [!TIP]
> Never copy-paste `#[validate(anyone)]` into private forms by mistake. Always use `#[validate(authenticated)]` or `ValidatesRequest` for forms intended for logged-in merchants.

**Official Docs:** [Validation - Defining the input](https://laravel.com/rust/docs/validation#typed-input)

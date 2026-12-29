---
id: "tip-lowercase-emails"
slug: "tip-lowercase-emails"
locale: "en"
translation_key: "tip-lowercase-emails"
title_bn: "সাইন-আপ ও লগইন দুজায়গাতেই ইমেইল লোয়ারকেস করে নাও"
title_en: "Lowercase emails on both signup and login inputs"
summary_bn: "PostgreSQL ও SQLite কেস-সেন্সিটিভ হওয়ায় সাইন-আপ এবং লগইন দুটো ইনপুট স্ট্রাক্টেই #[transform(lowercase)] ব্যবহার করো।"
summary_en: "Since PostgreSQL and SQLite are case-sensitive, use #[transform(lowercase)] in both your signup and login input structs."
content_type: "quick-tip"
track: "laravel-rust"
category: "authentication"
tags: ["authentication", "validation", "email", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Authentication"
    url: "https://laravel.com/rust/docs/authentication"
    kind: "official-docs"
---

# Lowercase emails on both signup and login inputs

**The Problem:** A user signs up with `Zesan@deshcourier.bd` because their mobile keyboard auto-capitalized the first letter. Now, they cannot log in using `zesan@deshcourier.bd`.

```rust
use laravel::hash::Password;
use laravel::prelude::*;

#[laravel::input]
#[validate(anyone)]
pub struct MerchantLogin {
    #[transform(lowercase)]
    #[validate(required, email)]
    pub email: String,
    #[validate(required)]
    pub password: Password,
}
```

**Why this works:** String comparisons in PostgreSQL and SQLite are case-sensitive. The `#[transform(lowercase)]` attribute converts the email to lowercase before validation and the `unique` check occur.

> [!WARNING]
> Do not forget to include `#[transform(lowercase)]` in your **login and password-reset** input structs, not just during signup.

**Official Docs:** [Authentication - Logging users in](https://laravel.com/rust/docs/authentication)

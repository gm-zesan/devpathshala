---
id: "tip-lowercase-emails"
slug: "tip-lowercase-emails"
locale: "bn"
translation_key: "tip-lowercase-emails"
title_bn: "সাইন-আপ ও লগইন দুজায়গাতেই ইমেইল লোয়ারকেস করে নাও"
title_en: "Lowercase emails on both signup and login inputs"
summary_bn: "PostgreSQL ও SQLite কেস-সেন্সিটিভ হওয়ায় সাইন-আপ এবং লগইন দুটো ইনপুট স্ট্রাক্টেই #[transform(lowercase)] ব্যবহার করো।"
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

# সাইন-আপ ও লগইন দুজায়গাতেই ইমেইল লোয়ারকেস করে নাও

**সমস্যা:** মোবাইল কীবোর্ডে অটো-ক্যাপিটালাইজ হয়ে মার্চেন্ট `Zesan@deshcourier.bd` দিয়ে সাইন-আপ করেছে, এখন `zesan@deshcourier.bd` দিয়ে লগইন করতে পারছে না।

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

**কেন এটি কাজ করে:** PostgreSQL ও SQLite-এ স্ট্রিং তুলনা কেস-সেন্সিটিভ। `#[transform(lowercase)]` ভ্যালিডেশন ও `unique` চেকের আগেই ইমেইল ছোট হাতের অক্ষরে রূপান্তর করে দেয়।

> [!WARNING]
> শুধু সাইন-আপে নয়, **লগইন ও পাসওয়ার্ড-রিসেট** ইনপুট স্ট্রাক্টেও `#[transform(lowercase)]` দিতে ভুলো না।

**অফিশিয়াল ডক্স:** [Authentication - Logging users in](https://laravel.com/rust/docs/authentication)

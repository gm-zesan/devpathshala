---
id: "tip-input-says-who"
slug: "tip-input-says-who"
locale: "bn"
translation_key: "tip-input-says-who"
title_bn: "প্রতিটি #[laravel::input] স্ট্রাক্টে অথরাইজেশন ঘোষণা বাধ্যতামূলক"
title_en: "Every input struct must declare who may submit it"
summary_bn: "#[laravel::input] স্ট্রাক্টে #[validate(anyone)], #[validate(authenticated)] অথবা ValidatesRequest না দিলে কম্পাইল হবে না।"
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

# প্রতিটি #[laravel::input] স্ট্রাক্টে অথরাইজেশন ঘোষণা বাধ্যতামূলক

**সমস্যা:** পাবলিক পার্সেল ট্র্যাকিং ফিডব্যাক ফর্ম বানিয়ে `Valid<TrackFeedback>` হ্যান্ডলারে নিলে, কিন্তু প্রজেক্ট কম্পাইল হচ্ছে না।

```rust
use laravel::prelude::*;

#[laravel::input]
#[validate(anyone)] // পাবলিক ফর্ম হলেও এটি লেখা বাধ্যতামূলক
pub struct TrackFeedback {
    #[validate(required, max_length(32))]
    pub tracking_code: String,
    #[validate(required, max_length(500))]
    pub comment: String,
}
```

**কেন এটি কাজ করে:** Laravel Rust সিকিউরিটি ফাঁক আটকাতে কম্পাইল-টাইমে বাধ্য করে যে প্রতিটি ইনপুট টাইপ স্পষ্টভাবে জানাবে কে এটি সাবমিট করতে পারবে: `#[validate(anyone)]`, `#[validate(authenticated)]`, অথবা `impl ValidatesRequest`।

> [!TIP]
> ভুলে কখনো প্রাইভেট ফর্মে `#[validate(anyone)]` কপি-পেস্ট কোরো না; লগইন করা মার্চেন্টের ফর্মে সবসময় `#[validate(authenticated)]` বা `ValidatesRequest` দাও।

**অফিশিয়াল ডক্স:** [Validation - Defining the input](https://laravel.com/rust/docs/validation#typed-input)

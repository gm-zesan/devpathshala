---
id: "tip-travel-needs-now"
slug: "tip-travel-needs-now"
locale: "bn"
translation_key: "tip-travel-needs-now"
title_bn: "app.travel() কাজ করাতে কোডে সবসময় laravel::now() ব্যবহার করো"
title_en: "Read the clock with laravel::now() so app.travel() works"
summary_bn: "টেস্টে app.travel(2.hours()) শুধু laravel::now()-এর ঘড়ি এগিয়ে নেয়; সিস্টেম ক্লক পড়লে টাইম ট্রাভেল কাজ করবে না।"
content_type: "quick-tip"
track: "laravel-rust"
category: "testing"
tags: ["testing", "time-travel", "clock", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Time travel"
    url: "https://laravel.com/rust/docs/testing#time-travel"
    kind: "official-docs"
---

# app.travel() কাজ করাতে কোডে সবসময় laravel::now() ব্যবহার করো

**সমস্যা:** টেস্টে `app.travel(2.hours())` চালানোর পরও DeshCourier-এর ২-ঘণ্টার এক্সপ্রেস পিকআপ কুপন এক্সপায়ার হচ্ছে না।

```rust
// অ্যাপ কোডে সবসময় laravel::now() ব্যবহার করো
pub fn is_expired(&self) -> bool {
    laravel::now() > self.expires_at
}

// টেস্টে:
#[laravel::test]
async fn express_coupon_expires_after_two_hours(app: Application) {
    // ... coupon create
    app.travel(2.hours());
    app.post("/coupons/apply").await.assert_forbidden();
}
```

**কেন এটি কাজ করে:** `app.travel(...)` অ্যাপ্লিকেশনের ভার্চুয়াল ঘড়ি নিয়ন্ত্রণ করে, যা শুধু `laravel::now()` দেখতে পায়। `std::time::SystemTime::now()` সরাসরি OS-এর ঘড়ি পড়ে, তাই টেস্টের টাইম ট্রাভেল তাতে কোনো প্রভাব ফেলে না।

> [!TIP]
> টেস্টের শেষে আবার স্বাভাবিক সময়ে ফিরতে চাইলে `app.travel_back()` কল করো।

**অফিশিয়াল ডক্স:** [Testing - Time travel](https://laravel.com/rust/docs/testing#time-travel)

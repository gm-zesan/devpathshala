---
id: "tip-travel-needs-now"
slug: "tip-travel-needs-now"
locale: "en"
translation_key: "tip-travel-needs-now"
title_bn: "app.travel() কাজ করাতে কোডে সবসময় laravel::now() ব্যবহার করো"
title_en: "Read the clock with laravel::now() so app.travel() works"
summary_bn: "টেস্টে app.travel(2.hours()) শুধু laravel::now()-এর ঘড়ি এগিয়ে নেয়; সিস্টেম ক্লক পড়লে টাইম ট্রাভেল কাজ করবে না।"
summary_en: "In tests, app.travel(2.hours()) only advances the clock for laravel::now(); time travel will not work if you read the system clock directly."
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

# Always use laravel::now() in your code to make app.travel() work

**The Problem:** Even after running `app.travel(2.hours())` in your test, the 2-hour express pickup coupon for DeshCourier is not expiring.

```rust
// Always use laravel::now() in your application code
pub fn is_expired(&self) -> bool {
    laravel::now() > self.expires_at
}

// In your test:
#[laravel::test]
async fn express_coupon_expires_after_two_hours(app: Application) {
    // ... coupon create
    app.travel(2.hours());
    app.post("/coupons/apply").await.assert_forbidden();
}
```

**Why this works:** `app.travel(...)` controls the application's virtual clock, which is only visible to `laravel::now()`. If you use `std::time::SystemTime::now()`, it reads the OS clock directly, meaning your test's time travel has no effect on it.

> [!TIP]
> If you need to return to the actual current time at the end of a test, call `app.travel_back()`.

**Official Docs:** [Testing - Time travel](https://laravel.com/rust/docs/testing#time-travel)

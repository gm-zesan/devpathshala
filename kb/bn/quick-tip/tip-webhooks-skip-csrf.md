---
id: "tip-webhooks-skip-csrf"
slug: "tip-webhooks-skip-csrf"
locale: "bn"
translation_key: "tip-webhooks-skip-csrf"
title_bn: "পুরো ওয়েবহুক গ্রুপ থেকে এক লাইনে CSRF বাদ দাও"
title_en: "Skip CSRF for a whole webhooks group"
summary_bn: "without_middleware::<PreventRequestForgery>() ব্যবহার করে পেমেন্ট ও কুরিয়ার ওয়েবহুক গ্রুপ (নেস্টেড গ্রুপসহ) থেকে CSRF বাদ দেওয়ার নিরাপদ উপায়।"
content_type: "quick-tip"
track: "laravel-rust"
category: "routing"
tags: ["routing","middleware","csrf","webhooks","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Middleware"
    url: "https://laravel.com/rust/docs/middleware"
    kind: "official-docs"
---

# পুরো ওয়েবহুক গ্রুপ থেকে এক লাইনে CSRF বাদ দাও

**সমস্যা:** bKash বা SSLCommerz থেকে আসা `POST /webhooks/...` রিকোয়েস্টে CSRF টোকেন না থাকায় 403 `TokenMismatch` আসছে।

```rust
use laravel::http::middleware::PreventRequestForgery;
use laravel::prelude::*;

route
    .prefix("/webhooks")
    .without_middleware::<PreventRequestForgery>()
    .group(|route| {
        route.post("/bkash", webhooks::bkash);
        route.post("/sslcommerz", webhooks::sslcommerz);
    });
```

**কেন এটি কাজ করে:** `group`-এর আগে `without_middleware::<PreventRequestForgery>()` দিলে গ্রুপের সব রাউট (এবং ভেতরের নেস্টেড গ্রুপও) CSRF চেক এড়িয়ে যায়। এরপর প্রতিটি ওয়েবহুক হ্যান্ডলারে প্রোভাইডারের HMAC সিগনেচার যাচাই করো।

> [!WARNING]
> CSRF বাদ দেওয়ার পর অবশ্যই প্রোভাইডারের ক্রিপ্টোগ্রাফিক সিগনেচার ভেরিফাই করবে। এছাড়া `without_middleware` গ্লোবাল মিডলওয়্যারে কাজ করে না, শুধু গ্রুপ/রাউট মিডলওয়্যারে কাজ করে।

**অফিশিয়াল ডক্স:** [Middleware - Excluding middleware](https://laravel.com/rust/docs/middleware)

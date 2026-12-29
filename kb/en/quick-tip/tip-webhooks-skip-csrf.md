---
id: "tip-webhooks-skip-csrf"
slug: "tip-webhooks-skip-csrf"
locale: "en"
translation_key: "tip-webhooks-skip-csrf"
title_bn: "পুরো ওয়েবহুক গ্রুপ থেকে এক লাইনে CSRF বাদ দাও"
title_en: "Skip CSRF for a whole webhooks group"
summary_bn: "without_middleware::<PreventRequestForgery>() ব্যবহার করে পেমেন্ট ও কুরিয়ার ওয়েবহুক গ্রুপ (নেস্টেড গ্রুপসহ) থেকে CSRF বাদ দেওয়ার নিরাপদ উপায়।"
summary_en: "A secure way to exclude CSRF protection for payment and courier webhook groups (including nested groups) using without_middleware::<PreventRequestForgery>()."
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

# Skip CSRF for a whole webhooks group

**Problem:** You are getting a 403 `TokenMismatch` error on `POST /webhooks/...` requests from providers like bKash or SSLCommerz because they do not include a CSRF token.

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

**Why this works:** By calling `without_middleware::<PreventRequestForgery>()` before the `group` definition, all routes within that group (including any nested groups) will bypass the CSRF check. Always remember to verify the provider's HMAC signature inside each individual webhook handler.

> [!WARNING]
> After disabling CSRF, you must verify the provider's cryptographic signature. Also, note that `without_middleware` does not work on global middleware; it only applies to group or route-level middleware.

**Official Docs:** [Middleware - Excluding middleware](https://laravel.com/rust/docs/middleware)

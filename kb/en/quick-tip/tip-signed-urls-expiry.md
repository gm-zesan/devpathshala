---
id: "tip-signed-urls-expiry"
slug: "tip-signed-urls-expiry"
locale: "en"
translation_key: "tip-signed-urls-expiry"
title_bn: "ইমেইল ট্র্যাকিং প্যারাম ও প্রক্সি TLS-এর কারণে সাইন্ড URL 403 আটকাও"
title_en: "Prevent 403s on signed URLs from email UTM params and reverse-proxy TLS"
summary_bn: "ইমেইল প্রোভাইডার utm_source যোগ করলে বা প্রক্সি ট্রাস্ট না করলে ValidateSignature 403 দেয়; ValidateSignature::ignore বা APP_SIGNED_URL_IGNORE ব্যবহার করো।"
summary_en: "Avoid unexpected 403s on signed email links by ignoring tracking parameters via ValidateSignature::ignore or APP_SIGNED_URL_IGNORE and trusting TLS-terminating proxies."
content_type: "quick-tip"
track: "laravel-rust"
category: "routing"
tags: ["urls", "signed-urls", "security", "quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - URL Generation"
    url: "https://laravel.com/rust/docs/urls"
    kind: "official-docs"
---

# Prevent 403s on signed URLs from email UTM params and reverse-proxy TLS

**Problem:** Signed invoice or unsubscribe links work locally, yet return 403 in production when clicked from outgoing emails.

```rust
use laravel::http::middleware::ValidateSignature;

route
    .get("/invoices/{invoice}/download", invoices::download)
    .middleware(ValidateSignature::ignore(["utm_source", "utm_campaign"]));
```

**Why it works:** Email providers often append `utm_source` or `utm_campaign`, which alters the query string and invalidates the HMAC signature. `ValidateSignature::ignore([...])` (or `APP_SIGNED_URL_IGNORE=utm_source,fbclid` in `.env`) excludes those tracking parameters from verification.

> [!WARNING]
> Behind Nginx or Cloudflare, configure trusted proxies; otherwise requests arrive as `http` and fail checks against URLs signed for `https`.

**Official Docs:** [URL Generation - Signed URLs](https://laravel.com/rust/docs/urls)

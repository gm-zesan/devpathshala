---
id: "tip-signed-urls-expiry"
slug: "tip-signed-urls-expiry"
locale: "bn"
translation_key: "tip-signed-urls-expiry"
title_bn: "ইমেইল ট্র্যাকিং প্যারাম ও প্রক্সি TLS-এর কারণে সাইন্ড URL 403 আটকাও"
title_en: "Prevent 403s on signed URLs from email UTM params and reverse-proxy TLS"
summary_bn: "ইমেইল প্রোভাইডার utm_source যোগ করলে বা প্রক্সি ট্রাস্ট না করলে ValidateSignature 403 দেয়; ValidateSignature::ignore বা APP_SIGNED_URL_IGNORE ব্যবহার করো।"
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

# ইমেইল ট্র্যাকিং প্যারাম ও প্রক্সি TLS-এর কারণে সাইন্ড URL 403 আটকাও

**সমস্যা:** ইনভয়েস ডাউনলোড বা আনসাবস্ক্রাইব লিংক লোকালহোস্টে কাজ করে, কিন্তু প্রোডাকশনে ইমেইল থেকে ক্লিক করলেই 403 আসে।

```rust
use laravel::http::middleware::ValidateSignature;

route
    .get("/invoices/{invoice}/download", invoices::download)
    .middleware(ValidateSignature::ignore(["utm_source", "utm_campaign"]));
```

**কেন কাজ করে:** ইমেইল প্রোভাইডার লিংকে `utm_source` যোগ করলে মূল URL বদলে যায় এবং HMAC সিগনেচার মেলে না। `ValidateSignature::ignore([...])` (অথবা `.env`-এ `APP_SIGNED_URL_IGNORE=utm_source,fbclid`) ওই প্যারামগুলো বাদ দিয়ে সিগনেচার যাচাই করে।

> [!WARNING]
> Nginx বা Cloudflare-এর পেছনে TLS টার্মিনেট হলে অবশ্যই trusted proxy কনফিগার করো, নইলে `https` সাইন্ড URL-কে `http` মনে করে 403 দেবে।

**Official Docs:** [URL Generation - Signed URLs](https://laravel.com/rust/docs/urls)

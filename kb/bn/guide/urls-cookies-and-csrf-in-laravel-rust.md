---
id: "urls-cookies-and-csrf-in-laravel-rust"
slug: "urls-cookies-and-csrf-in-laravel-rust"
locale: "bn"
translation_key: "urls-cookies-and-csrf-in-laravel-rust"
title_bn: "Laravel Rust-এ URL জেনারেশন, সাইন্ড URL, কুকি ও CSRF সুরক্ষা"
title_en: "URL Generation, Signed URLs, Cookies, and CSRF Protection in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ route! ম্যাক্রো, url::temporary_signed_route ও ValidateSignature, এনক্রিপ্টেড কুকি (EncryptCookies) এবং PreventRequestForgery CSRF সুরক্ষা শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "routing"
tags: ["urls", "signed-urls", "cookies", "csrf", "security", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["routing-for-laravel-developers", "sessions-and-stateless-routes-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - URL Generation"
    url: "https://laravel.com/rust/docs/urls"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Cookies"
    url: "https://laravel.com/rust/docs/cookies"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - CSRF Protection"
    url: "https://laravel.com/rust/docs/csrf"
    kind: "official-docs"
---

## কী শিখবে

- `route!(parcels::show, &parcel)?` দিয়ে টাইপ-সেফ URL, কোয়েরি প্যারামিটার এবং সাবডোমেইন লিংক তৈরি করা।
- `url::signed_route`, `url::temporary_signed_route`, `ValidateSignature::ignore()` এবং `InvalidSignature::Expired` এরর রেন্ডারিং।
- `Cookie::new()`, `.with_cookie()`, `EncryptCookies::except()` এবং টেস্টে `assert_cookie()` ব্যবহার করা।
- `PreventRequestForgery` দিয়ে CSRF সুরক্ষা, ওয়েবহুক এক্সেম্পশন এবং সাবডোমেইন সাপোর্ট (`allow_same_site()`)।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| রাউট URL | `route('parcels.show', $parcel)` | `route!(parcels::show, &parcel)?` |
| অস্থায়ী সাইন্ড URL | `URL::temporarySignedRoute(..., now()->addMinutes(30), ...)` | `url::temporary_signed_route(invoices::download, 30.minutes(), 42)?` |
| সিগনেচার যাচাই | `middleware('signed')` | `.middleware(ValidateSignature)` |
| কুকি এনক্রিপশন বাদ | `$except = ['theme']` | `EncryptCookies::except(["theme"])` |
| CSRF ওয়েবহুক বাদ | `validateCsrfTokens(except: ['webhooks/*'])` | `.without_middleware::<PreventRequestForgery>()` বা `.except(["webhooks/*"])` |

## সাইন্ড URL ভেরিফিকেশন ফ্লো

```mermaid
flowchart LR
    A["url::temporary_signed_route(handler, 30.minutes(), id)"] --> B["APP_KEY দিয়ে HMAC signature + expires যুক্ত"]
    B --> C["কাস্টমার লিংক খোলে"]
    C --> D["ValidateSignature Middleware"]
    D --> E{"সিগনেচার ও মেয়াদ বৈধ?"}
    E -->|"হ্যাঁ"| F["Handler রান (লগইন ছাড়াই নিরাপদ)"]
    E -->|"না"| G["403 InvalidSignature (Expired / Incorrect)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| ফিচার | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `url::temporary_signed_route` | কাস্টমারের জন্য ৩০ মিনিটের ইনভয়েস/লেবেল ডাউনলোড লিংক বা নিউজলেটার আনসাবস্ক্রাইব লিংক | স্থায়ী সংবেদনশীল অ্যাকাউন্ট সেটিংস (ওখানে পুরো লগইন দরকার) |
| `EncryptCookies::except` | যে কুকি ব্রাউজার JavaScript-এর পড়া দরকার (যেমন `theme=dark`) | ইউজার আইডি বা পারমিশন কুকি (ওগুলো সবসময় এনক্রিপ্টেড থাকবে) |
| `without_middleware::<PreventRequestForgery>` | থার্ড-পার্টি পেমেন্ট বা কুরিয়ার ওয়েবহুক (যেখানে নিজস্ব HMAC সিগনেচার ভেরিফিকেশন আছে) | ব্রাউজার থেকে সাবমিট হওয়া যেকোনো সাধারণ POST ফর্মে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `url::temporary_signed_route` ও `ValidateSignature`

মার্চেন্টকে ইমেইলে ৩০ মিনিটের মেয়াদসহ COD ইনভয়েস ডাউনলোড লিংক পাঠাও এবং ইমেইল প্রোভাইডারের যোগ করা `utm_source` ইগনোর করো:

```rust
use laravel::http::middleware::ValidateSignature;
use laravel::prelude::*;
use laravel::url;

use crate::http::handlers::invoices;

pub fn routes(route: &mut Router) {
    route
        .get("/invoices/{invoice}/download", invoices::download)
        .middleware(ValidateSignature::ignore(["utm_source", "utm_campaign"]));
}

pub fn build_invoice_link(invoice_id: i64) -> laravel::Result<String> {
    url::temporary_signed_route(invoices::download, 30.minutes(), invoice_id)
}
```

### ধাপ ২: মেয়াদোত্তীর্ণ সাইন্ড লিংকে কাস্টম এরর মেসেজ

```rust
use laravel::url::InvalidSignature;

// src/app.rs-এর .with_errors() ব্লকে:
.with_errors(|errors, _| {
    errors.render(|invalid: &InvalidSignature, _request, status| {
        if *invalid == InvalidSignature::Expired {
            return Some((status, "This download link has expired. Please request a new one."));
        }
        None
    });
})
```

### ধাপ ৩: এনক্রিপ্টেড কুকি ও CSRF এক্সেম্পশন

```rust
use laravel::http::Cookie;
use laravel::http::middleware::{EncryptCookies, PreventRequestForgery};
use laravel::prelude::*;

// src/app.rs-এ:
.with_middleware(|middleware, _| {
    middleware.replace(EncryptCookies::except(["theme"]));
    middleware.replace(
        PreventRequestForgery::new().except(["webhooks/*"]),
    );
})

pub async fn set_dark_theme() -> Response {
    Response::new("Saved").with_cookie(Cookie::new("theme", "dark").http_only(false))
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **লোড ব্যালেন্সারের পেছনে সাইন্ড URL ফেইল:** প্রক্সি TLS টার্মিনেট করলে ট্রাস্টেড প্রক্সি কনফিগার না করলে রিকোয়েস্ট `http` হিসেবে আসে, অথচ লিংক সাইন করা হয়েছিল `https` দিয়ে। ফলে সব সাইন্ড লিংক 403 দেবে।
- **`signature` বা `expires` প্যারামিটার নাম ব্যবহার:** সাইন্ড URL এই দুটি কোয়েরি প্যারামিটার রিজার্ভ করে; নিজের রাউটে এই নাম ব্যবহার কোরো না।
- **`ValidateSignature::ignore()`-এ থাকা প্যারামিটার বিশ্বাস করা:** ইগনোর করা প্যারামিটার সিগনেচারের বাইরে থাকে, যে কেউ ওটা বদলাতে পারে।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য `GET /parcels/{id}/pod-receipt` রাউটে `ValidateSignature` বসাও এবং একটি `#[laravel::test]` লিখে প্রমাণ করো যে টেম্পার করা লিংক 403 দেয় কিন্তু `url::temporary_signed_route` দিয়ে বানানো লিংক 200 দেয়।

## পরবর্তী ধাপ

- Laravel Rust v0.5, v0.6 ও v0.7-এর সব ব্রেকিং চেঞ্জ জানতে পড়ো: [Laravel Rust 0.5 থেকে 0.7 আপগ্রেড গাইড](/laravel-rust/upgrading-laravel-rust-to-0-7)
- ওয়েবহুক CSRF স্কিপ করার কুইক টিপ: [ওয়েবহুক গ্রুপের জন্য CSRF স্কিপ করো](/laravel-rust/tip-webhooks-skip-csrf)

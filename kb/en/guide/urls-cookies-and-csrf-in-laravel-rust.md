---
id: "urls-cookies-and-csrf-in-laravel-rust"
slug: "urls-cookies-and-csrf-in-laravel-rust"
locale: "en"
translation_key: "urls-cookies-and-csrf-in-laravel-rust"
title_bn: "Laravel Rust-এ URL জেনারেশন, সাইন্ড URL, কুকি ও CSRF সুরক্ষা"
title_en: "URL Generation, Signed URLs, Cookies, and CSRF Protection in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ route! ম্যাক্রো, url::temporary_signed_route ও ValidateSignature, এনক্রিপ্টেড কুকি (EncryptCookies) এবং PreventRequestForgery CSRF সুরক্ষা শেখো।"
summary_en: "Learn route! URL generation, temporary signed URLs with ValidateSignature, encrypted cookies with EncryptCookies, and PreventRequestForgery CSRF protection in Laravel Rust (v0.7.0)."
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

## What You Will Learn

- Generating type-safe route, query, and subdomain URLs with `route!(parcels::show, &parcel)?`.
- Creating and validating signed URLs with `url::signed_route`, `url::temporary_signed_route`, `ValidateSignature::ignore()`, and custom `InvalidSignature::Expired` handling.
- Reading, writing, and selectively exempting encrypted cookies with `Cookie`, `EncryptCookies::except()`, and `assert_cookie()`.
- Configuring `PreventRequestForgery` for CSRF protection, webhook exemptions, and subdomain sharing (`allow_same_site()`).

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Route URL | `route('parcels.show', $parcel)` | `route!(parcels::show, &parcel)?` |
| Temporary signed URL | `URL::temporarySignedRoute(..., now()->addMinutes(30), ...)` | `url::temporary_signed_route(invoices::download, 30.minutes(), 42)?` |
| Signature middleware | `middleware('signed')` | `.middleware(ValidateSignature)` |
| Skip cookie encryption | `$except = ['theme']` | `EncryptCookies::except(["theme"])` |
| Skip CSRF on webhooks | `validateCsrfTokens(except: ['webhooks/*'])` | `.without_middleware::<PreventRequestForgery>()` or `.except(["webhooks/*"])` |

## Signed URL Verification Flow

```mermaid
flowchart LR
    A["url::temporary_signed_route(handler, 30.minutes(), id)"] --> B["Append HMAC signature + expires via APP_KEY"]
    B --> C["Customer opens link"]
    C --> D["ValidateSignature Middleware"]
    D --> E{"Valid signature and not expired?"}
    E -->|"Yes"| F["Run Handler (safe without login)"]
    E -->|"No"| G["403 InvalidSignature (Expired / Incorrect)"]
```

## When to Use Each Tool

| Feature | When to Use | When to Avoid |
|---|---|---|
| `url::temporary_signed_route` | 30-minute invoice/label download links or email unsubscribe links | Permanent sensitive account settings (require full login) |
| `EncryptCookies::except` | Client-readable UI preference cookies like `theme=dark` | User IDs or permission cookies (keep encrypted) |
| `without_middleware::<PreventRequestForgery>` | Third-party payment or courier webhooks verified by HMAC signatures | Browser-submitted POST forms |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: `url::temporary_signed_route` and `ValidateSignature`

Email merchants a 30-minute COD invoice link while ignoring tracking query params appended by email providers:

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

### Step 2: Custom Error Page for Expired Links

```rust
use laravel::url::InvalidSignature;

// Inside .with_errors() in src/app.rs:
.with_errors(|errors, _| {
    errors.render(|invalid: &InvalidSignature, _request, status| {
        if *invalid == InvalidSignature::Expired {
            return Some((status, "This download link has expired. Please request a new one."));
        }
        None
    });
})
```

### Step 3: Encrypted Cookies and CSRF Exemptions

```rust
use laravel::http::Cookie;
use laravel::http::middleware::{EncryptCookies, PreventRequestForgery};
use laravel::prelude::*;

// In src/app.rs:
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

## Production Gotchas & Debugging

- **Signed URLs failing behind load balancers:** If TLS terminates at your proxy and trusted proxies aren't configured, requests appear as `http` while links were signed for `https`, causing 403s.
- **Reserved query parameter names:** Signed URLs reserve `signature` and `expires`; never use them for your own parameters.
- **Trusting ignored parameters:** Anything passed to `ValidateSignature::ignore()` is unsigned and attacker-modifiable.

## Mini Challenge

Protect DeshCourier's `GET /parcels/{id}/pod-receipt` route with `ValidateSignature` and write a `#[laravel::test]` verifying that a tampered query parameter returns 403 while a link from `url::temporary_signed_route` returns 200.

## Next Steps

- Review every breaking change across v0.5, v0.6, and v0.7: [Upgrading Laravel Rust to 0.7](/laravel-rust/upgrading-laravel-rust-to-0-7)
- Quick tip on webhook CSRF exemptions: [Skip CSRF for a whole webhooks group](/laravel-rust/tip-webhooks-skip-csrf)

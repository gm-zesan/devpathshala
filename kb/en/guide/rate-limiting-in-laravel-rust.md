---
id: "rate-limiting-in-laravel-rust"
slug: "rate-limiting-in-laravel-rust"
locale: "en"
translation_key: "rate-limiting-in-laravel-rust"
title_bn: "Laravel Rust-এ রেট লিমিটিং: Throttle মিডলওয়্যার, ডায়নামিক লিমিট ও rate_limit::attempt"
title_en: "Rate Limiting in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ Throttle::per_minute(), মাল্টিপল Limit, টিয়ার-ভিত্তিক ডায়নামিক মিডলওয়্যার, কাস্টম TooManyAttempts রেসপন্স এবং ম্যানুয়াল rate_limit::check/hit/clear শেখো।"
summary_en: "Learn Throttle::per_minute(), layered Limits, dynamic per-merchant middleware, custom TooManyAttempts responses, and manual rate_limit::check/hit/clear in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "api"
tags: ["rate-limiting", "throttle", "security", "middleware", "api", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["middleware-in-laravel-rust", "caching-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Rate Limiting"
    url: "https://laravel.com/rust/docs/rate-limiting"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/rate-limiting.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/rate-limiting.md"
    kind: "github"
---

## What You Will Learn

- Attaching `Throttle::per_minute(60)`, `.bucket("...")`, `.and(Limit::per_day(100))`, and `.global()` to routes and groups.
- Building dynamic tier-based rate limits in a custom `#[middleware]` with `Throttle::per_minute(...).by(...)`.
- Customizing `TooManyAttempts` error rendering with `retry_after()` for Inertia or JSON clients.
- Counting only failed attempts (such as wrong delivery OTPs) with `rate_limit::check`, `rate_limit::hit`, and `rate_limit::clear`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Route throttling | `->middleware('throttle:60,1')` | `.middleware(Throttle::per_minute(60))` |
| Layered limits | Array returned from `RateLimiter::for` | `Throttle::per_minute(10).and(Limit::per_day(100))` |
| Global limit | `Limit::perMinute(1000)` (no key) | `Throttle::per_minute(1_000).bucket("...").global()` |
| Manual attempt | `RateLimiter::attempt($key, 5, ...)` | `rate_limit::attempt(&key, Limit::per_minute(5)).await??` |
| Reset counter | `RateLimiter::clear($key)` | `rate_limit::clear(&key).await?` |

## Rate Limiting Flow

```mermaid
flowchart LR
    A["HTTP Request"] --> B["Authenticate (optional)"]
    B --> C["Throttle Middleware (user.id or client IP)"]
    C --> D{"Quota remaining in Cache?"}
    D -->|"Yes"| E["Run Handler + X-RateLimit-* headers"]
    D -->|"No"| F["429 TooManyAttempts + Retry-After"]
```

> [!TIP]
> Always place `Throttle` **after** `Authenticate` on API routes. Authenticated users are then keyed by `user.id` instead of sharing an IP bucket with coworkers behind the same office NAT.

## When to Use Each Approach

| Strategy | When to Use | When to Avoid |
|---|---|---|
| `Throttle::per_minute(N)` | Standard API endpoints, parcel tracking, and export routes | Flows where only failed attempts (e.g., bad OTPs) should count |
| Custom `#[middleware]` + `.by()` | Free vs enterprise merchant quotas driven by DB settings | Endpoints where a single fixed limit is enough |
| `rate_limit::check` + `hit` | Coupon redemptions, OTP verification, or login brute-force protection | Ordinary read-only GET endpoints |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Routes, Buckets, and Layered Limits

Apply both a per-minute and per-day limit to DeshCourier's bulk COD export route while exempting the status endpoint:

```rust
use laravel::auth::Authenticate;
use laravel::http::middleware::Throttle;
use laravel::rate_limit::Limit;
use laravel::routing::Router;

use crate::http::handlers::{exports, status};

pub fn routes(route: &mut Router) {
    route
        .prefix("/api/exports")
        .middleware(Authenticate)
        .middleware(
            Throttle::per_minute(10)
                .and(Limit::per_day(100))
                .bucket("merchant-exports"),
        )
        .group(|route| {
            route.post("/cod-csv", exports::store);
        });

    route
        .get("/api/status", status::show)
        .without_middleware::<Throttle>();
}
```

### Step 2: Dynamic Per-Merchant Rate Limits

Read each merchant's plan quota in a custom middleware and key the bucket by merchant ID:

```rust
use laravel::auth::Auth;
use laravel::http::middleware::Throttle;
use laravel::http::{Middleware, Next, middleware};
use laravel::prelude::*;

use crate::models::{Merchant, User};

#[middleware]
pub async fn throttle_merchant_api(
    auth: Auth<User>,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    match auth.user().await? {
        Some(user) => {
            let merchant = Merchant::find_or_fail(user.merchant_id).await?;

            Throttle::per_minute(merchant.api_requests_per_minute)
                .by(format!("merchant:{}", merchant.id))
                .handle(request, next)
                .await
        }
        None => Throttle::per_minute(15).handle(request, next).await,
    }
}
```

### Step 3: Counting Only Failed OTP Attempts with `check`, `hit`, and `clear`

Avoid penalizing valid OTPs while blocking repeated wrong guesses for one hour:

```rust
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};

pub async fn verify_delivery_otp(parcel_id: i64, submitted: &str, expected: &str) -> laravel::Result<bool> {
    let key = format!("delivery-otp-fail:{parcel_id}");
    let limit = Limit::per_hour(5);

    rate_limit::check(&key, limit).await??;

    if submitted != expected {
        rate_limit::hit(&key, limit).await?;
        return Ok(false);
    }

    rate_limit::clear(&key).await?;
    Ok(true)
}
```

## Production Gotchas & Debugging

- **Using the `memory` cache driver on multiple servers:** Rate limiting uses the default cache store. Switch to Redis or a shared database cache when running more than one app instance.
- **Why `??` appears twice:** `rate_limit::attempt(...).await??` and `rate_limit::check(...).await??` unwrap the outer cache `Result` first and the inner `TooManyAttempts` error second.
- **Unconfigured trusted proxies:** Without trusted proxy headers, every guest request resolves to the proxy's IP and shares one bucket.

## Mini Challenge

Add a 30-requests-per-minute throttle to DeshCourier's public `GET /track/{code}` route, and customize `TooManyAttempts` inside `.with_errors()` in `src/app.rs` to return `retry_after().as_secs()`.

## Next Steps

- Learn API tokens and OAuth social login: [API Authentication and Social Login in Laravel Rust](/laravel-rust/api-authentication-and-social-login-in-laravel-rust)
- Review middleware composition: [Middleware in Laravel Rust](/laravel-rust/middleware-in-laravel-rust)

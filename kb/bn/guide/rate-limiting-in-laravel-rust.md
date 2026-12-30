---
id: "rate-limiting-in-laravel-rust"
slug: "rate-limiting-in-laravel-rust"
locale: "bn"
translation_key: "rate-limiting-in-laravel-rust"
title_bn: "Laravel Rust-এ রেট লিমিটিং: Throttle মিডলওয়্যার, ডায়নামিক লিমিট ও rate_limit::attempt"
title_en: "Rate Limiting in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ Throttle::per_minute(), মাল্টিপল Limit, টিয়ার-ভিত্তিক ডায়নামিক মিডলওয়্যার, কাস্টম TooManyAttempts রেসপন্স এবং ম্যানুয়াল rate_limit::check/hit/clear শেখো।"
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

## কী শিখবে

- `Throttle::per_minute(60)`, `.bucket("...")`, `.and(Limit::per_day(100))` এবং `.global()` দিয়ে রাউট ও গ্রুপে রেট লিমিট বসানো।
- মার্চেন্টের প্ল্যান বা টিম অনুযায়ী কাস্টম `#[middleware]`-এ ডায়নামিক `Throttle::per_minute(...).by(...)` চালানো।
- `TooManyAttempts` এরর কাস্টমাইজ করে Inertia বা JSON রেসপন্সে `retry_after()` দেখানো।
- হ্যান্ডলারের ভেতরে `rate_limit::attempt`, `rate_limit::check`, `rate_limit::hit` এবং `rate_limit::clear` দিয়ে শুধু ব্যর্থ চেষ্টা (যেমন ভুল কুপন বা OTP) গোনা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| রাউট থ্রটলিং | `->middleware('throttle:60,1')` | `.middleware(Throttle::per_minute(60))` |
| একাধিক লিমিট | `RateLimiter::for`-এ অ্যারে রিটার্ন | `Throttle::per_minute(10).and(Limit::per_day(100))` |
| গ্লোবাল লিমিট | `Limit::perMinute(1000)` (কী ছাড়া) | `Throttle::per_minute(1_000).bucket("...").global()` |
| ম্যানুয়াল অ্যাটেম্পট | `RateLimiter::attempt($key, 5, ...)` | `rate_limit::attempt(&key, Limit::per_minute(5)).await??` |
| কাউন্টার রিসেট | `RateLimiter::clear($key)` | `rate_limit::clear(&key).await?` |

## রেট লিমিটিং ফ্লো

```mermaid
flowchart LR
    A["HTTP Request"] --> B["Authenticate (ঐচ্ছিক)"]
    B --> C["Throttle Middleware (user.id বা client IP)"]
    C --> D{"Cache-এ সীমা বাকি?"}
    D -->|"হ্যাঁ"| E["Handler রান + X-RateLimit-* হেডার"]
    D -->|"না"| F["429 TooManyAttempts + Retry-After"]
```

> [!TIP]
> API রুটে `Throttle` সবসময় `Authenticate` মিডলওয়্যারের **পরে** বসাবে। তাহলে লগইন করা ইউজাররা তাদের `user.id` অনুযায়ী আলাদা লিমিট পাবে, এবং একই অফিস Wi-Fi বা NAT IP শেয়ার করা অন্য মার্চেন্টদের সাথে লিমিট শেয়ার হবে না।

## কখন ব্যবহার করবে, কখন করবে না

| কৌশল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `Throttle::per_minute(N)` | সাধারণ API এন্ডপয়েন্ট, পার্সেল ট্র্যাকিং ও এক্সপোর্ট রাউট | যেখানে শুধু ব্যর্থ চেষ্টা (যেমন ভুল OTP) গুনতে হবে |
| কাস্টম `#[middleware]` + `.by()` | ফ্রি বনাম এন্টারপ্রাইজ মার্চেন্টদের জন্য আলাদা API কোটা দিতে চাইলে | স্থির একটি লিমিট যথেষ্ট হলে |
| `rate_limit::check` + `hit` | কুপন রিডিম, OTP ভেরিফিকেশন বা লগইনে শুধু ভুল ইনপুট ব্লক করতে | প্রতিটি সাধারণ GET রিকোয়েস্টে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: রাউট, বাকেট ও মাল্টিপল লিমিট

DeshCourier-এর বাল্ক পার্সেল এক্সপোর্ট রাউটে প্রতি মিনিটে ১০ বার এবং প্রতি দিনে ১০০ বারের যৌথ লিমিট বসাও, আর স্ট্যাটাস পেজকে থ্রটল থেকে বাদ রাখো:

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

### ধাপ ২: মার্চেন্ট টিয়ার অনুযায়ী ডায়নামিক রেট লিমিট

প্রতিটি মার্চেন্টের সাবস্ক্রিপশন অনুযায়ী আলাদা API কোটা দিতে কাস্টম মিডলওয়্যার লেখো:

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

### ধাপ ৩: শুধু ব্যর্থ OTP চেষ্টার জন্য `check`, `hit` ও `clear`

সঠিক OTP দিলে ইউজারকে শাস্তি দেওয়া যাবে না, কিন্তু ৫ বার ভুল OTP দিলে ১ ঘণ্টার জন্য আটকে দাও:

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

## প্রোডাকশন গটচা ও ডিবাগিং

- **`memory` ক্যাশ ড্রাইভার দিয়ে মাল্টি-নোড থ্রটলিং:** রেট লিমিটার অ্যাপের ডিফল্ট ক্যাশ স্টোর ব্যবহার করে। একাধিক সার্ভার বা কন্টেইনার চালালে Redis বা শেয়ার্ড ডাটাবেস ক্যাশ না দিলে প্রতিটি নোড আলাদা করে কাউন্ট করবে।
- **`??` দুইবার কেন:** `rate_limit::attempt(...).await??` ও `rate_limit::check(...).await??` প্রথমে ক্যাশ এরর (`laravel::Error`) এবং দ্বিতীয়ত `TooManyAttempts` এরর আনর্যাপ করে।
- **প্রক্সি IP কনফিগার না করা:** রিভার্স প্রক্সির পেছনে `request.ip()` সঠিকভাবে ফরোয়ার্ড না হলে সব অ-অথেনটিকেটেড ইউজার একই IP বাকেটে পড়ে 429 পাবে।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর পাবলিক ট্র্যাকিং এন্ডপয়েন্ট `GET /track/{code}`-এ প্রতি মিনিটে ৩০ বারের থ্রটল বসাও এবং `src/app.rs`-এর `.with_errors()`-এ `TooManyAttempts` কাস্টমাইজ করে `retry_after().as_secs()` সহ JSON বা Inertia এরর পেজ দেখাও।

## পরবর্তী ধাপ

- API টোকেন ও OAuth সোশ্যাল লগইন শিখতে পড়ো: [Laravel Rust-এ API অথেনটিকেশন ও সোশ্যাল লগইন](/laravel-rust/api-authentication-and-social-login-in-laravel-rust)
- মিডলওয়্যার আর্কিটেকচার ঝালিয়ে নাও: [Laravel Rust-এ মিডলওয়্যার](/laravel-rust/middleware-in-laravel-rust)

---
id: "middleware-in-laravel-rust"
slug: "middleware-in-laravel-rust"
locale: "bn"
translation_key: "middleware-in-laravel-rust"
title_bn: "Laravel Rust-এ মিডলওয়্যার: অ্যাসিঙ্ক ফাংশন, টাইপড enum প্যারামিটার, লিমিট ও Tower লেয়ার"
title_en: "Middleware in Laravel Rust for Laravel Developers"
summary_bn: "Laravel Rust (v0.7.0)-এ #[middleware] ফাংশন, টাইপড enum প্যারামিটার, গ্লোবাল ও রাউট রেজিস্ট্রেশন, ওয়েবহুকে CSRF এড়ানো, LimitBody/LimitUploads, Throttle এবং Tower লেয়ার শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "middleware"
tags: ["middleware", "tower", "csrf", "rate-limiting", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 9
prerequisites: ["getting-started-with-laravel-rust", "routing-for-laravel-developers"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Middleware"
    url: "https://laravel.com/rust/docs/middleware"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - CSRF Protection"
    url: "https://laravel.com/rust/docs/csrf"
    kind: "official-docs"
---

# Laravel Rust-এ মিডলওয়্যার: অ্যাসিঙ্ক ফাংশন, টাইপড enum প্যারামিটার, লিমিট ও Tower লেয়ার

Laravel PHP-তে প্রতিটি মিডলওয়্যারের জন্য আলাদা ক্লাস আর `handle($request, Closure $next)` লিখতে হয়, আর রোল প্যারামিটার পাঠাতে হয় স্ট্রিং দিয়ে (`'role:manager'`), যেখানে টাইপো থাকলে রানটাইমের আগে ধরা পড়ে না।

Laravel Rust (`v0.7.0`)-এ মিডলওয়্যার মানেই সাধারণ একটি `async fn` যার ওপর `#[middleware]` অ্যাট্রিবিউট আছে। প্যারামিটারগুলো সরাসরি Rust `enum`, বডি সাইজ ও আপলোড লিমিট বিল্ট-ইন, আর Axum/Tower ইকোসিস্টেমের যেকোনো লেয়ার সরাসরি জুড়ে দেওয়া যায়।

## কী শিখবে

- `#[middleware]` অ্যাসিঙ্ক ফাংশন লেখা এবং রিকোয়েস্ট বা রেসপন্স মডিফাই করা
- হ্যান্ডলারের মতো এক্সট্র্যাক্টর (`Auth<User>`) ও `next`-এর পর টাইপড `enum` প্যারামিটার ব্যবহার
- `src/app.rs`-এ গ্লোবাল মিডলওয়্যার (`append`, `prepend`, `config.app.debug`) এবং রাউট/গ্রুপে `.middleware(...)` রেজিস্ট্রেশন
- ওয়েবহুক রাউটে CSRF স্কিপ করা ও HMAC সিগনেচার যাচাই
- `LimitBody`, `LimitUploads`, `Throttle::per_minute`, `CacheHeaders` এবং Tower `layer(...)` ব্যবহার

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| মিডলওয়্যার ডেফিনিশন | `class CheckRole { public function handle(...) }` | `#[middleware] pub async fn ensure_role(...)` |
| প্যারামিটার পাঠানো | `->middleware('role:manager')` (স্ট্রিং) | `.middleware(ensure_role(HubRole::Manager))` (টাইপড enum) |
| গ্লোবাল রেজিস্ট্রেশন | `bootstrap/app.php` `->withMiddleware()` | `src/app.rs` `.with_middleware(\|middleware, config\| ...)` |
| রেট লিমিটিং | `->middleware('throttle:60,1')` | `.middleware(Throttle::per_minute(60))` |
| আপলোড / বডি লিমিট | `php.ini` (`post_max_size`, `upload_max_filesize`) | `LimitBody` (ডিফল্ট 2 MB), `LimitUploads` (ডিফল্ট 16 MB) |
| থার্ড-পার্টি HTTP লেয়ার | কাস্টম প্যাকেজ / PSR-15 | `laravel::http::layer(CompressionLayer::new())` |

```php
// Laravel PHP - app/Http/Middleware/EnsureHubRole.php
class EnsureHubRole
{
    public function handle(Request $request, Closure $next, string $role): Response
    {
        if (! $request->user() || $request->user()->role !== $role) {
            abort(403);
        }

        return $next($request);
    }
}
```

```rust
// Laravel Rust (v0.7.0) - src/http/middleware/ensure_hub_role.rs
use laravel::auth::Auth;
use laravel::http::{Next, Request, Response, middleware};

use crate::models::{HubRole, Staff};

#[middleware]
pub async fn ensure_hub_role(
    auth: Auth<Staff>,
    request: Request,
    next: Next,
    role: HubRole,
) -> laravel::Result<Response> {
    let staff = auth.user().await?;

    laravel::abort_unless(staff.is_some_and(|s| s.role == role), 403)?;

    Ok(next.run(request).await)
}
```

## রিকোয়েস্ট-রেসপন্স পেঁয়াজ (Onion) পাইপলাইন

```mermaid
flowchart LR
    Req["Incoming Request"] --> G1["Global Middleware<br/>(Tower / Timing)"]
    G1 --> L1["Limits & Throttle<br/>(LimitBody / 429)"]
    L1 --> A1["Route Middleware<br/>(Authenticate / ensure_hub_role)"]
    A1 --> H["Handler<br/>(parcels::dispatch)"]
    H --> A2["After Middleware<br/>(Add X-Response-Time / CacheHeaders)"]
    A2 --> Res["HTTP Response"]
```

## কখন ব্যবহার করবে, কখন করবে না

| কাজ | সেরা জায়গা | কেন |
| --- | --- | --- |
| API টোকেন / HMAC ওয়েবহুক সিগনেচার চেক | `#[middleware]` | হ্যান্ডলার বা ডেটাবেস কোয়েরি চলার আগেই অবৈধ ট্রাফিক 403 দিয়ে আটকায় |
| রেসপন্স হেডার, কম্প্রেশন, রেট লিমিট | `#[middleware]` বা `layer(...)` | একাধিক রাউটে একসাথে ক্রস-কাটিং লজিক প্রয়োগ হয় |
| কোনো নির্দিষ্ট পার্সেলের মালিকানা চেক | `#[policy]` বা `ValidatesRequest` | মডেল রেকর্ড লোড করে অ্যাবিলিটি চেক করার জন্য পলিসি অনেক পরিষ্কার |
| ফর্ম ফিল্ড ভ্যালিডেশন | `#[laravel::input]` + `Valid<T>` | টাইপড এরর ব্যাগ ও ফ্ল্যাশ ইনপুট স্বয়ংক্রিয়ভাবে পাওয়া যায় |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. সাধারণ হেডার-চেক ও রেসপন্স-মডিফাই মিডলওয়্যার

**DeshCourier**-এর পার্টনার ওয়েবহুকে সিক্রেট টোকেন চেক করা এবং ডিবাগ মোডে রেসপন্স টাইমিং হেডার যোগ করার দুটো মিডলওয়্যার দেখো:

```rust
use std::time::Instant;

use laravel::http::{Next, Request, Response, middleware};

#[middleware]
pub async fn verify_partner_token(request: Request, next: Next) -> laravel::Result<Response> {
    if request.header("x-deshcourier-token") != Some("partner-secret-key") {
        laravel::abort!(403);
    }

    Ok(next.run(request).await)
}

#[middleware]
pub async fn add_timing_header(request: Request, next: Next) -> Response {
    let start = Instant::now();
    let mut response = next.run(request).await;

    let elapsed_ms = start.elapsed().as_millis();
    response
        .headers_mut()
        .insert("x-response-time-ms", elapsed_ms.to_string().parse().unwrap());

    response
}
```

লক্ষ্য করো, যে মিডলওয়্যার কখনো এরর দেয় না (যেমন `add_timing_header`), সেটি `laravel::Result<Response>`-এর বদলে সরাসরি `Response` রিটার্ন করতে পারে।

### ২. গ্লোবাল ও রাউট-লেভেল রেজিস্ট্রেশন

`src/app.rs`-এ `.with_middleware(|middleware, config| ...)` দিয়ে গ্লোবাল মিডলওয়্যার রেজিস্টার করো। দ্বিতীয় আর্গুমেন্ট `config` দিয়ে এনভায়রনমেন্ট অনুযায়ী কন্ডিশনাল রেজিস্ট্রেশনও করা যায়:

```rust
// src/app.rs
use laravel::http::layer;
use tower_http::compression::CompressionLayer;

use crate::http::middleware::add_timing_header;

Application::configure()
    .with_middleware(|middleware, config| {
        middleware.append(layer(CompressionLayer::new()));

        if config.app.debug {
            middleware.append(add_timing_header);
        }
    })
```

আর নির্দিষ্ট রাউট বা গ্রুপে `.middleware(...)` দিয়ে বসাও:

```rust
// src/routes/web.rs
use laravel::auth::Authenticate;
use laravel::http::middleware::Throttle;

use crate::http::handlers::hubs;
use crate::http::middleware::ensure_hub_role;
use crate::models::HubRole;

pub fn routes(route: &mut Router) {
    route.middleware(Authenticate).group(|route| {
        route
            .post("/hubs/{hub}/dispatch", hubs::dispatch)
            .middleware(ensure_hub_role(HubRole::Manager));
    });

    route
        .post("/track/feedback", hubs::feedback)
        .middleware(Throttle::per_minute(30));
}
```

### ৩. প্যারামিটারযুক্ত মিডলওয়্যারে `enum` ব্যবহার

প্যারামিটারগুলো সবসময় `next: Next`-এর পরে লিখতে হয়। রাউটে কল করার সময় শুধু নিজের প্যারামিটারটি দাও (`ensure_hub_role(HubRole::Manager)`), কারণ `auth`, `request` আর `next` Laravel Rust নিজেই সরবরাহ করে।

### ৪. বডি সাইজ, আপলোড লিমিট ও ক্যাশ হেডার

Laravel Rust-এ প্রতিটি রাউটে ডিফল্ট নিরাপত্তা লিমিট থাকে:
- মেমরিতে পড়া বডি (JSON / ফর্ম): **2 MB** (`LimitBody`), আর JSON-এর সব কী-এর মোট দৈর্ঘ্য `LimitBody`-এর ১০ গুণ (ডিফল্ট 20 MB)।
- মাল্টিপার্ট ফাইল আপলোড: **16 MB** (`LimitUploads`), সর্বোচ্চ ১,০০০ ফর্ম ফিল্ড (`SERVER_MAX_INPUT_VARS`) ও ২০টি ফাইল (`SERVER_MAX_FILE_UPLOADS`)।

**DeshCourier**-এ মার্চেন্টদের বড় বাল্ক CSV ম্যানিফেস্ট আপলোডের জন্য শুধু সেই রাউটে লিমিট বাড়িয়ে দাও:

```rust
use laravel::http::middleware::{CacheHeaders, LimitUploads};

route
    .post("/parcels/bulk-import", parcels::bulk_import)
    .middleware(LimitUploads::megabytes(50));

route
    .get("/pricing", pages::pricing)
    .middleware(CacheHeaders::public().max_age(300).etag());
```

> [!TIP]
> একই লিমিট গ্লোবালি এবং রাউট লেভেলে দুজায়গাতেই সেট করা থাকলে, রাউটের সবচেয়ে কাছের সেটিংসটিই প্রাধান্য পায়।

### ৫. ওয়েবহুকে CSRF এড়ানো ও Tower লেয়ার রিমুভ করা

পেমেন্ট গেটওয়ে (SSLCommerz / bKash) বা কুরিয়ার পার্টনারের ওয়েবহুক কখনো `web.rs`-এ রেখো না, কারণ `web` গ্রুপে CSRF সুরক্ষা চালু থাকে এবং ওয়েবহুক `419` পাবে। `src/app.rs`-এ আলাদা কাস্টম ওয়েবহুক রাউট ফাইল রেজিস্টার করো এবং সেখানে সিগনেচার-ভেরিফাই মিডলওয়্যার দাও।

কোনো Tower লেয়ার (`layer(CompressionLayer::new())`) পরে বাদ দিতে চাইলে টাইপের নাম দিয়েই রিমুভ করা যায়: `middleware.remove::<CompressionLayer>()`।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **মিডলওয়্যারে বডি পড়া:** Laravel Rust কোনো কিছু না চাওয়া পর্যন্ত রিকোয়েস্ট বডি পড়ে না। শুধু হেডার চেক করা জিরো-কস্ট, কিন্তু মিডলওয়্যারে ফর্ম বা JSON বডি পড়তে হলে আগে বডি লোড করতে হবে।
2. **`413 Content Too Large` হ্যান্ডলারের আগেই:** লিমিট অতিক্রম করলে রিকোয়েস্ট তোমার রাউট মিডলওয়্যার বা হ্যান্ডলার পর্যন্ত পৌঁছানোর আগেই `413` দিয়ে রিজেক্ট হয়। তাই বড় আপলোড রাউটে অবশ্যই `LimitUploads` বসাও।
3. **রিভার্স প্রক্সির পেছনে ক্লায়েন্ট IP:** Nginx বা Cloudflare-এর পেছনে `Throttle` কাজ করাতে ট্রাস্টেড প্রক্সি কনফিগার না করলে সব ইউজার একই প্রক্সি IP-র কোটা শেয়ার করে 429 পাবে।

> [!WARNING]
> কাস্টম `enum` প্যারামিটার মিডলওয়্যারে পাস করতে হলে enum-টিতে `#[derive(Clone, Copy, PartialEq)]` (অথবা অন্তত `Clone`) থাকতে হবে, নইলে রাউটারে বসাতে গেলে কম্পাইল এরর দেবে।

## নিজে চেষ্টা করো

**DeshCourier**-এর জন্য একটি `require_hub_header` মিডলওয়্যার লেখো যা:
1. রিকোয়েস্টে `x-hub-code` হেডার আছে কি না এবং সেটি অনুমোদিত `HubRegion` (`Dhaka`, `Chattogram`, `Sylhet`) enum-এর সাথে মেলে কি না চেক করবে।
2. না মিললে `403` অ্যাবর্ট করবে।
3. মিললে রেসপন্সে `x-served-by-hub` হেডার বসিয়ে রিটার্ন করবে।

**সমাধানের ইঙ্গিত:** `#[middleware] pub async fn require_hub_header(request: Request, next: Next, expected: HubRegion) -> laravel::Result<Response>` লিখে `request.header("x-hub-code")` চেক করো, তারপর `let mut res = next.run(request).await;` করে রেসপন্স হেডার বসাও।

## পরবর্তী ধাপ

রিকোয়েস্ট পাইপলাইন বুঝে নেওয়ার পর ডেটাবেস রিলেশনশিপ শিখে নাও: [Laravel Rust-এ মডেল রিলেশনশিপ](/laravel-rust/relationships-in-laravel-rust)।

---
id: "middleware-in-laravel-rust"
slug: "middleware-in-laravel-rust"
locale: "en"
translation_key: "middleware-in-laravel-rust"
title_bn: "Laravel Rust-এ মিডলওয়্যার: অ্যাসিঙ্ক ফাংশন, টাইপড enum প্যারামিটার, লিমিট ও Tower লেয়ার"
title_en: "Middleware in Laravel Rust for Laravel Developers"
summary_bn: "Laravel Rust (v0.7.0)-এ #[middleware] ফাংশন, টাইপড enum প্যারামিটার, গ্লোবাল ও রাউট রেজিস্ট্রেশন, ওয়েবহুকে CSRF এড়ানো, LimitBody/LimitUploads, Throttle এবং Tower লেয়ার শেখো।"
summary_en: "Learn about #[middleware] functions, typed enum parameters, global and route registration, skipping CSRF for webhooks, LimitBody/LimitUploads, Throttle, and Tower layers in Laravel Rust (v0.7.0)."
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

# Middleware in Laravel Rust: Async Functions, Typed Enum Parameters, Limits, and Tower Layers

In Laravel PHP, you have to write a separate class for every middleware with a `handle($request, Closure $next)` method. Passing parameters like roles requires strings (e.g., `'role:manager'`), where typos aren't caught until runtime.

In Laravel Rust (v0.7.0), middleware is simply an `async fn` annotated with the `#[middleware]` attribute. Parameters use native Rust `enums`, body size and upload limits are built-in, and you can directly plug in any layer from the Axum/Tower ecosystem.

## What You Will Learn

- Writing `#[middleware]` async functions and modifying requests or responses.
- Using extractors like `Auth<User>` and typed `enum` parameters after the `next` argument.
- Registering global middleware in `src/app.rs` (`append`, `prepend`, `config.app.debug`) and route/group registration using `.middleware(...)`.
- Skipping CSRF on webhook routes and verifying HMAC signatures.
- Using `LimitBody`, `LimitUploads`, `Throttle::per_minute`, `CacheHeaders`, and Tower `layer(...)`.

## A Quick Comparison (Laravel PHP vs. Laravel Rust)

| Feature | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| Middleware Definition | `class CheckRole { public function handle(...) }` | `#[middleware] pub async fn ensure_role(...)` |
| Passing Parameters | `->middleware('role:manager')` (String) | `.middleware(ensure_role(HubRole::Manager))` (Typed enum) |
| Global Registration | `bootstrap/app.php` `->withMiddleware()` | `src/app.rs` `.with_middleware(|middleware, config| ...)` |
| Rate Limiting | `->middleware('throttle:60,1')` | `.middleware(Throttle::per_minute(60))` |
| Upload / Body Limits | `php.ini` (`post_max_size`, `upload_max_filesize`) | `LimitBody` (Default 2 MB), `LimitUploads` (Default 16 MB) |
| Third-party HTTP Layers | Custom packages / PSR-15 | `laravel::http::layer(CompressionLayer::new())` |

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

## The Request-Response Onion Pipeline

```mermaid
flowchart LR
    Req["Incoming Request"] --> G1["Global Middleware<br/>(Tower / Timing)"]
    G1 --> L1["Limits & Throttle<br/>(LimitBody / 429)"]
    L1 --> A1["Route Middleware<br/>(Authenticate / ensure_hub_role)"]
    A1 --> H["Handler<br/>(parcels::dispatch)"]
    H --> A2["After Middleware<br/>(Add X-Response-Time / CacheHeaders)"]
    A2 --> Res["HTTP Response"]
```

## When to Use (and When Not to)

| Task | Best Place | Why |
| --- | --- | --- |
| API Token / HMAC Webhook Signature Check | `#[middleware]` | Blocks invalid traffic with a 403 before the handler or database queries run. |
| Response Headers, Compression, Rate Limits | `#[middleware]` or `layer(...)` | Applies cross-cutting logic to multiple routes simultaneously. |
| Checking ownership of a specific parcel | `#[policy]` or `ValidatesRequest` | Policies are much cleaner for loading model records and checking abilities. |
| Form Field Validation | `#[laravel::input]` + `Valid<T>` | Automatically provides typed error bags and flashed input. |

## Step-by-Step Implementation

### 1. Simple Header-Check and Response-Modification Middleware

Check out these two middlewares for **DeshCourier**: one for checking a secret token on partner webhooks and another for adding response timing headers in debug mode:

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

Note that middleware that never returns an error (like `add_timing_header`) can return `Response` directly instead of `laravel::Result<Response>`.

### 2. Global and Route-Level Registration

Register global middleware in `src/app.rs` using `.with_middleware(|middleware, config| ...)`. You can also perform conditional registration based on the environment using the `config` argument:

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

Apply it to specific routes or groups using `.middleware(...)`:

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

### 3. Using Enums in Parameterized Middleware

Parameters must always be defined after `next: Next`. When calling it in a route, only pass your custom parameter (e.g., `ensure_hub_role(HubRole::Manager)`), as Laravel Rust automatically supplies `auth`, `request`, and `next`.

### 4. Body Size, Upload Limits, and Cache Headers

In Laravel Rust, every route has default security limits:
- Body read into memory (JSON / Form): **2 MB** (`LimitBody`), and the total length of all JSON keys is 10 times the `LimitBody` (default 20 MB).
- Multipart file uploads: **16 MB** (`LimitUploads`), with a maximum of 1,000 form fields (`SERVER_MAX_INPUT_VARS`) and 20 files (`SERVER_MAX_FILE_UPLOADS`).

For large bulk CSV manifest uploads by merchants in **DeshCourier**, increase the limit for that specific route:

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
> if the same limit is set both globally and at the route level, the setting closest to the route takes precedence.

### 5. Avoiding CSRF in Webhooks and Removing Tower Layers

Never put payment gateway (SSLCommerz / bKash) or courier partner webhooks in `web.rs`, because the `web` group has CSRF protection enabled and the webhook will receive a `419` error. Register a separate custom webhook route file in `src/app.rs` and apply signature-verification middleware there.

If you want to remove a Tower layer (like `layer(CompressionLayer::new())`) later, you can do so by its type name: `middleware.remove::<CompressionLayer>()`.

## Production Gotchas and Debugging

1. **Reading the body in middleware:** Laravel Rust does not read the request body unless requested. Checking headers is zero-cost, but if you need to read form or JSON bodies in middleware, you must load the body first.
2. **`413 Content Too Large` before the handler:** If limits are exceeded, the request is rejected with a `413` before it even reaches your route middleware or handler. Therefore, always apply `LimitUploads` to large upload routes.
3. **Client IP behind a reverse proxy:** To make `Throttle` work behind Nginx or Cloudflare, you must configure trusted proxies; otherwise, all users will share the same proxy IP quota and receive 429 errors.

> [!WARNING]
> To pass a custom `enum` parameter to middleware, the enum must implement `#[derive(Clone, Copy, PartialEq)]` (or at least `Clone`), otherwise you will get a compilation error when attaching it to the router.

## Try It Yourself

Write a `require_hub_header` middleware for **DeshCourier** that:
1. Checks if the `x-hub-code` header exists and matches an allowed `HubRegion` (`Dhaka`, `Chattogram`, `Sylhet`) enum.
2. Aborts with a `403` if it does not match.
3. Returns the response with an `x-served-by-hub` header if it matches.

**Solution Hint:** Write `#[middleware] pub async fn require_hub_header(request: Request, next: Next, expected: HubRegion) -> laravel::Result<Response>`, check `request.header("x-hub-code")`, then run `let mut res = next.run(request).await;` to set the response header.

## Next Steps

Once you understand the request pipeline, learn about database relationships: [Model Relationships in Laravel Rust](/laravel-rust/relationships-in-laravel-rust).

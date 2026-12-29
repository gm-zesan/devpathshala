---
id: "routing-for-laravel-developers"
slug: "routing-for-laravel-developers"
locale: "en"
translation_key: "routing-for-laravel-developers"
title_bn: "Laravel Rust-এ রাউটিং: টাইপড প্যারামিটার, মডেল বাইন্ডিং ও হ্যান্ডলার লিংকিং"
title_en: "Routing in Laravel Rust for Laravel Developers"
summary_bn: "Laravel PHP-এর web.php/api.php অভিজ্ঞতাকে কাজে লাগিয়ে Laravel Rust (v0.7.0)-এ টাইপড Params<T>, enum প্যারামিটার, স্কোপড মডেল বাইন্ডিং, route! ম্যাক্রো এবং ওয়েবহুক গ্রুপ শেখো।"
summary_en: "Leverage your Laravel PHP web.php/api.php experience to master typed Params<T>, enum parameters, scoped model binding, the route! macro, and webhook groups in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "routing"
tags: ["routing", "handlers", "middleware", "model-binding", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 8
prerequisites: ["getting-started-with-laravel-rust", "rust-basics-for-laravel-developers"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Routing"
    url: "https://laravel.com/rust/docs/routing"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Handlers"
    url: "https://laravel.com/rust/docs/handlers"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Middleware"
    url: "https://laravel.com/rust/docs/middleware"
    kind: "official-docs"
  - label: "Laravel Rust Official Upgrade Guide (v0.2.0 - v0.7.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Routing in Laravel Rust: Typed Parameters, Model Binding, and Handler Linking

In Laravel PHP, we are used to working with `routes/web.php` and `routes/api.php`. Laravel Rust uses the same structure with `src/routes/web.rs` and `src/routes/api.rs`, but with two major improvements:

1. Route parameter validation is handled directly via **Rust types (`Params<u64>`, `enum`)** instead of regex strings like `whereNumber`.
2. Instead of string-based route names (e.g., `route('parcels.show')`), you link directly to **handler functions (`route!(parcels::show, &parcel)?`)**. This ensures that typos or broken links are caught at compile-time.

## What You Will Learn

- Registering `web`, `api`, `api_prefix`, and custom routes (like webhooks) in `src/app.rs`.
- Using `Params<u64>`, optional parameters (`{year?}`), wildcards (`{*path}`), and `enum` for automatic 404 validation.
- Route model binding, custom tracking codes (`{parcel:tracking_code}`), and v0.4.0+ scoped binding rules.
- Inspecting routes using `route!`, `redirect!`, `resource!`, and `laravel route:list` filters.

## Quick Comparison (Laravel PHP vs. Laravel Rust)

| Feature | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| Route files | `routes/web.php`, `routes/api.php` | `src/routes/web.rs`, `src/routes/api.rs` |
| Numeric params | `->whereNumber('id')` | `Params(id): Params<u64>` (auto 404 on mismatch) |
| Custom key binding | `/parcels/{parcel:tracking_code}` | `/parcels/{parcel:tracking_code}` + `parcel: Parcel` |
| URL generation | `route('parcels.show', $parcel)` | `route!(parcels::show, &parcel)?` |
| Redirect | `redirect()->route('parcels.show', $parcel)` | `redirect!(parcels::show, &parcel)` |
| Resource routes | `Route::resource('parcels', ...)` | `resource!(route, "parcels", parcels)` |
| Route list | `php artisan route:list` | `laravel route:list --handler=parcels -v` |

```php
// Laravel PHP - routes/web.php
Route::get('/parcels/{parcel:tracking_code}', [ParcelController::class, 'show'])
    ->name('parcels.show');
```

```rust
// Laravel Rust (v0.7.0) - src/routes/web.rs
use laravel::prelude::*;
use crate::http::handlers::parcels;

pub fn routes(route: &mut Router) {
    route.get("/parcels/{parcel:tracking_code}", parcels::show);
}
```

## Request Lifecycle: From Router to Handler

```mermaid
flowchart LR
    REQ["HTTP Request: GET /parcels/DC-9021"] --> MATCH["Router Segment Match (Fixed > Param > Wildcard)"]
    MATCH --> MW["Middleware Group (web / api / custom)"]
    MW --> EXT["Typed Extractors (Params<T>, Model Binding, Valid<T>)"]
    EXT -->|Parsing failed / Model not found| E404["404 Not Found (Handler never runs)"]
    EXT -->|Success| HND["Async Handler (parcels::show)"]
    HND --> RES["Response (Inertia / Json / Redirect)"]
```

## When to Use Which Method

| Routing Method | Use Case | Avoid For |
| --- | --- | --- |
| `routing.web(...)` | Web pages/dashboards requiring sessions, cookies, and CSRF | Third-party payment or courier webhooks |
| `routing.api(...)` | Stateless REST APIs (`/api` or custom `api_prefix`, auto JSON 404) | Browser forms requiring CSRF protection |
| `routing.routes(...)` | Webhooks or health endpoints where you define custom middleware | Standard user-facing pages |
| `Params<Enum>` | Fixed sets of values (e.g., `dhaka`, `chattogram`, `sylhet`) | Dynamic database slugs (use model binding instead) |

## Step-by-Step Implementation: DeshCourier Route Architecture

### Step 1: Register Route Groups in `src/app.rs`

```rust
// src/app.rs
use crate::routes;

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_routing(|routing, config| {
            routing
                .web(routes::web::routes)
                .api(routes::api::routes)
                .api_prefix("/api/v1")
                .routes(routes::webhooks::routes)
                .health("/up");

            if config.app.debug {
                routing.web(routes::debug::routes);
            }
        })
}
```

### Step 2: Typed Parameters, `enum`, and Optional Segments

In DeshCourier, we use `enum` parameters to find hubs by specific zones. If someone requests `/hubs/mars`, Laravel sends a `404` before the handler even runs!

```rust
// src/http/handlers/hubs.rs
use laravel::prelude::*;
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DeliveryZone {
    Dhaka,
    Chattogram,
    Sylhet,
    Rajshahi,
}

pub async fn by_zone(Params(zone): Params<DeliveryZone>) -> laravel::Result<Json<Vec<Hub>>> {
    let hubs = Hub::query().filter(Hub::zone.eq(zone)).get().await?;
    Ok(Json(hubs))
}
```

Optional parameters (`?`) are always placed at the end of the URI and are received as `Option<T>`:

```rust
// route.get("/reports/{year?}/{month?}", reports::monthly);
#[derive(Deserialize)]
pub struct ReportParams {
    year: Option<u16>,
    month: Option<u8>,
}

pub async fn monthly(Params(p): Params<ReportParams>) -> String {
    match p.year {
        Some(y) => format!("DeshCourier রিপোর্ট: {y}, মাস: {:?}", p.month),
        None => "সর্বমোট রিপোর্ট".to_owned(),
    }
}
```

> [!TIP]
> Don't worry about segment priority: fixed segments (`/parcels/create`) always take precedence over parameters (`/parcels/{parcel}`), which in turn take precedence over wildcards (`{*path}`).

### Step 3: Model Binding, Scoped Nested Routes, and Webhooks

```rust
// src/routes/web.rs
use laravel::prelude::*;
use laravel::http::middleware::PreventRequestForgery;
use crate::http::handlers::{hubs, merchants, parcels, webhooks};

pub fn routes(route: &mut Router) {
    // Bind parcel directly via tracking code
    route.get("/track/{parcel:tracking_code}", parcels::track);
    route.get("/hubs/{zone}", hubs::by_zone);

    // Scoped parcel routes under a merchant
    route.get(
        "/merchants/{merchant}/parcels/{parcel:tracking_code}",
        merchants::parcels::show,
    );

    // Exclude CSRF from webhook group (verify signature inside the handler)
    route
        .prefix("/webhooks")
        .without_middleware::<PreventRequestForgery>()
        .group(|route| {
            route.post("/bkash", webhooks::bkash);
            route.post("/sslcommerz", webhooks::sslcommerz);
        });
}
```

> [!NOTE]
> **Version Notes (v0.3.0, v0.4.0, and v0.6.0 updates):**
> - **v0.3.0+**: Fallback routes only handle `GET` and `HEAD`. Registering `api.rs` automatically returns JSON `404` (`{"message":"Not Found"}`) for unknown API URLs.
> - **v0.4.0+**: Nested scoped bindings like `/merchants/{merchant}/parcels/{parcel:tracking_code}` will throw a `500` error at runtime if no relationship exists between `Merchant` and `Parcel`. Use `.without_scoped_bindings()` for unrelated models.
> - **v0.6.0+**: Resource route English singularization has been updated (e.g., `media` -> `{medium}`, `caches` -> `{cache}`, `data` -> `{data}`).

### Step 4: Type-Safe Linking and Route Inspection

```rust
// Inside a handler:
let tracking_url = route!(parcels::track, &parcel)?;
let response = redirect!(parcels::track, &parcel);
```

To view routes and middleware for a specific handler in the terminal:

```bash
laravel route:list --handler=parcels -v
laravel route:list --path=webhooks --json
```

## Production Gotchas and Debugging

1. **`500 Internal Server Error` on nested routes (but code compiles):**
   - **Reason:** Since v0.4.0+, `/merchants/{merchant}/parcels/{parcel:tracking_code}` uses scoped binding, but the `#[has_many]` / `#[belongs_to]` relationship is not defined between the models.
   - **Fix:** Add the relationship to your models, or call `.without_scoped_bindings()` on the route if the models are unrelated.

2. **Cannot exclude global middleware using `without_middleware`:**
   - **Reason:** Global middleware runs before the route is matched, so `without_middleware` at the route level has no effect.
   - **Fix:** Customize global middleware configuration in `src/app.rs`.

3. **`route!(parcels::show, 1)?` fails to compile:**
   - **Reason:** You renamed the handler or forgot to import `use laravel::prelude::*;`.
   - **Fix:** Verify the function path. This is the power of Rust: broken links are caught before they ever reach production!

## Try It Yourself

Add two routes to `src/routes/api.rs` for DeshCourier:
1. `GET /zones/{zone}/rates` using the `DeliveryZone` enum parameter.
2. `POST /parcels` that creates a new parcel and returns the tracking link in JSON using `route!(parcels::track, &parcel)?`.
Finally, verify by running `laravel route:list --path=api -v`.

<details>
<summary>View Solution Hint</summary>

```rust
// src/routes/api.rs
use laravel::prelude::*;
use crate::http::handlers::{hubs, parcels};

pub fn routes(route: &mut Router) {
    route.get("/zones/{zone}/rates", hubs::rates);
    route.post("/parcels", parcels::api_store);
}
```
If `api_prefix("/api/v1")` is set, these will register as `/api/v1/zones/{zone}/rates` and `/api/v1/parcels`.

</details>

## Next Steps

Now that you've mastered route model binding, let's bring your Eloquent habits over to Laravel Rust's typed models: [Typed Models for Eloquent Developers](/content/guide/typed-models-for-eloquent-developers.md).

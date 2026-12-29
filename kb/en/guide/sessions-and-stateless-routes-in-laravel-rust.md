---
id: "sessions-and-stateless-routes-in-laravel-rust"
slug: "sessions-and-stateless-routes-in-laravel-rust"
locale: "en"
translation_key: "sessions-and-stateless-routes-in-laravel-rust"
title_bn: "Laravel Rust-এ সেশন ও স্টেটলেস রাউট: Session এক্সট্রাক্টর, ফ্ল্যাশ ডেটা ও ওয়েবহুক রাউটিং"
title_en: "Sessions and Stateless Routes in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ Session এক্সট্রাক্টর, database/redis সেশন ড্রাইভার, ডট-নোটেশন গেট/পুট, ফ্ল্যাশ ডেটা, regenerate()/invalidate() এবং routing.routes() দিয়ে স্টেটলেস রাউট শেখো।"
summary_en: "Learn how to use the Session extractor, database and Redis drivers, dot-notation reads/writes, flash data, session regeneration, and stateless webhook routes with routing.routes() in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "sessions"
tags: ["sessions", "routing", "webhooks", "csrf", "redis", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["routing-for-laravel-developers", "middleware-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Session"
    url: "https://laravel.com/rust/docs/session"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Routing"
    url: "https://laravel.com/rust/docs/routing"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/session.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/session.md"
    kind: "github"
---

## What You'll Learn

- Configuring `database` and `redis` session drivers and creating the table with `laravel::session::table!()`.
- Reading and writing typed data via the `Session` extractor (`get`, `put`, `pull`) with dot-notation nesting.
- Using `session.flash(...)`, `Redirect::to(...).with(...)`, `reflash()`, `keep(...)`, `regenerate()`, and `invalidate()`.
- Why webhooks and health checks belong in `routing.routes()` instead of `routing.web()`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| Read session value | `session('hub.active_id')` | `let id: Option<i64> = session.get("hub.active_id");` |
| Store session value | `session()->put('hub.active_id', 3)` | `session.put("hub.active_id", 3);` |
| Flash + redirect | `redirect('/parcels')->with('status', 'OK')` | `Redirect::to("/parcels").with("status", "OK")` |
| Regenerate session ID | `$request->session()->regenerate()` | `session.regenerate()?;` |
| Sessions table migration | `php artisan make:session-table` | `laravel::session::table!();` |
| Stateless route (no CSRF/session) | `Route::withoutMiddleware(['web'])` | `routing.routes(routes::webhooks::routes)` |

```mermaid
flowchart TD
    A["Incoming HTTP Request"] --> B{"Which router group?"}
    B -->|"routing.web()"| C["Start Session + Verify CSRF + Cookie"]
    B -->|"routing.api()"| D["Stateless + /api prefix"]
    B -->|"routing.routes()"| E["Zero Session, Zero CSRF, No prefix"]
    C --> F["Handler runs with Session extractor"]
    F --> G["Session saved before response body"]
    E --> H["Webhook / Health handler runs fast"]
```

## Step-by-Step Implementation (DeshCourier Domain)

In DeshCourier's hub dashboard, operators store their selected hub and dispatch filter in the session, while payment webhooks from bKash or SSLCommerz run on stateless routes so they never touch the session store or trigger CSRF errors.

### 1. Session Driver and Database Table Setup

Configure the driver in `.env`:

```ini
SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=false
```

Create the database sessions table with the one-line migration macro:

```rust
// database/migrations/2026_01_01_000000_create_sessions_table.rs
laravel::session::table!();
```

For high-traffic production workloads, enable the `redis` feature in `Cargo.toml` and set `SESSION_DRIVER=redis`.

### 2. Typed Session Data and Flash Messages with `Session`

```rust
// src/http/handlers/hub_preferences.rs
use laravel::prelude::*;
use serde::Deserialize;

#[derive(Deserialize)]
pub struct DispatchPrefs {
    pub hub_id: i64,
    pub zone: String,
}

pub async fn show_prefs(session: Session) -> String {
    let prefs: Option<DispatchPrefs> = session.get("dispatch");

    match prefs {
        Some(p) => format!("Active hub #{} ({})", p.hub_id, p.zone),
        None => "No hub selected".to_owned(),
    }
}

pub async fn switch_hub(
    session: Session,
    Params(hub_id): Params<i64>,
) -> laravel::Result<Redirect> {
    session.put("dispatch.hub_id", hub_id);
    session.put("dispatch.zone", "Dhaka-North");

    Ok(Redirect::to("/dispatch").with("status", "Active hub updated."))
}

pub async fn clear_and_logout(session: Session) -> laravel::Result<Redirect> {
    // Regenerates ID and flushes all session data safely
    session.invalidate()?;

    Ok(Redirect::to("/login"))
}
```

> [!NOTE]
> Laravel Rust persists session changes after your handler returns and right before sending the response body. If you return a streamed response, finish all session mutations before returning the stream.

### 3. Stateless Webhooks and Health Routes with `routing.routes()`

```rust
// src/app.rs
use laravel::prelude::*;

use crate::routes;

pub fn build() -> Application {
    Application::configure()
        .with_routing(|routing, _| {
            routing
                .web(routes::web::routes)
                .api(routes::api::routes)
                .routes(routes::webhooks::routes);
        })
        .build()
}
```

```rust
// src/routes/webhooks.rs
use laravel::prelude::*;

use crate::http::handlers::webhooks;
use crate::http::middleware::verify_sslcommerz_signature;

pub fn routes(route: &mut Router) {
    route.get("/up", webhooks::health);

    route.middleware(verify_sslcommerz_signature).group(|route| {
        route.post("/webhooks/sslcommerz", webhooks::sslcommerz_ipn);
    });
}
```

## When to Use It, When Not To

| Route or Workload Type | Best Router Group | Why |
| --- | --- | --- |
| Browser dashboard and Inertia pages | `routing.web()` | Needs session cookies, flash data, and CSRF protection |
| Mobile apps and partner REST APIs | `routing.api()` | Stateless with `/api` prefix, ideal for token auth |
| Payment webhooks, health checks, metrics | `routing.routes()` | Zero cookies, zero session DB writes, zero CSRF checks |

## Common Mistakes & Production Gotchas

> [!WARNING]
> Do not leave webhooks or high-frequency health endpoints inside `routing.web()` and merely skip CSRF. Every request will still allocate an empty session row in your database or Redis under load.

- **Skipping session ID regeneration:** Always call `session.regenerate()?;` after privilege elevation in custom auth flows to prevent session fixation (built-in `Auth::login` handles this automatically).
- **Flashing for the current request:** When rendering a view without redirecting, use `session.now("status", "...")` instead of `session.flash(...)`.
- **`has` vs `exists`:** Use `session.has("key")` to verify the key is present and non-null; use `session.exists("key")` when a stored `null` still counts as present.

## Try It Yourself (Mini Challenge)

Create `src/routes/public_hooks.rs` for DeshCourier and register it with `routing.routes()`:
1. Add `GET /health/ready` returning `200 OK` with no session cookie header.
2. Add a web route `POST /dispatch/filter` that stores `filter.status` and `filter.hub_id` in the session and returns `Redirect::back().with("status", "Filter saved")`.

## Next Steps

- Learn typed errors, HTTP aborts, and structured logging: [Error Handling and Logging in Laravel Rust](/laravel-rust/error-handling-and-logging-in-laravel-rust)
- Explore events, queued listeners, and Reverb broadcasting: [Events and Broadcasting in Laravel Rust](/laravel-rust/events-and-broadcasting-in-laravel-rust)

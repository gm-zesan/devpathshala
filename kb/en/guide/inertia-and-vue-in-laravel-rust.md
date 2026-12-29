---
id: "inertia-and-vue-in-laravel-rust"
slug: "inertia-and-vue-in-laravel-rust"
locale: "en"
translation_key: "inertia-and-vue-in-laravel-rust"
title_bn: "Laravel Rust-এ Inertia ও Vue: props!, Deferred Props, Shared Data, TokenMismatch ও Testing"
title_en: "Inertia and Vue in Laravel Rust"
summary_bn: "Laravel Rust v0.7.0-এ Inertia দিয়ে SPA তৈরি করো: HandleInertiaRequests, props! কেসিং, inertia::defer বোরো-চেকার রুল, v0.3.0+ CSRF TokenMismatch (403), SSR এবং assert_inertia() টেস্টিং।"
summary_en: "Build SPAs with Inertia in Laravel Rust v0.7.0: HandleInertiaRequests, props! casing, inertia::defer borrow-checker rules, v0.3.0+ CSRF TokenMismatch (403), SSR, and assert_inertia() testing."
content_type: "guide"
track: "laravel-rust"
category: "frontend"
tags: ["inertia", "vue", "frontend", "ssr", "laravel-rust", "php-to-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 12
prerequisites: ["getting-started-with-laravel-rust", "routing-for-laravel-developers", "validation-and-form-requests-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Inertia"
    url: "https://laravel.com/rust/docs/inertia"
    kind: "official-docs"
  - label: "Laravel Rust GitHub - inertia.md (0.x)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/inertia.md"
    kind: "github"
  - label: "Laravel Rust Official Upgrade Guide (v0.3.0 - v0.7.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Inertia and Vue in Laravel Rust: props!, Deferred Props, Shared Data, TokenMismatch, and Testing

When you need to show parcel tracking, bulk booking forms, and live COD summaries in **DeshCourier**'s merchant dashboard, there is no need to build a separate REST API and duplicate client-side state and routing. Just like in Laravel PHP, Laravel Rust (v0.7.0) includes **Inertia** as a first-class, built-in feature.

Your Rust handler directly returns a typed `inertia::Page`, and your Vue (or React) components receive those props to navigate like a full SPA. You also get `inertia::defer` background props, SSR, and `assert_inertia()` testing out of the box.

## What You Will Learn

- Setting up global shared data and error pages with `HandleInertiaRequests` middleware
- Using the `props!` macro, conditional props, and mapping `snake_case` to `camelCase`
- Understanding Rust borrow-checker patterns when using `inertia::defer(async move || ...)`
- **v0.3.0+ breaking change:** Handling `403` and `TokenMismatch` instead of `419` on expired forms
- Testing page file existence and dot-notation props using `assert_inertia()`

## Quick Comparison (Laravel PHP vs Laravel Rust Inertia)

| Feature | Laravel PHP + Inertia | Laravel Rust + Inertia (v0.7.0) |
| --- | --- | --- |
| Page render | `Inertia::render('Parcels/Show', [...])` | `inertia::render("Parcels/Show", props! { parcel })` |
| Shared Data | `HandleInertiaRequests::share($req)` | `impl inertia::Middleware for HandleInertiaRequests` |
| Deferred Props | `Inertia::defer(fn() => ...)` | `inertia::defer(async move || ...)` |
| Props Casing | As written in array keys | `props!` preserves exact keys (`camelCase => snake_case`) |
| CSRF Mismatch | `419 Page Expired` | `403 Forbidden` + `TokenMismatch` + `X-CSRF-Error: token-mismatch` |
| Page Testing | `$res->assertInertia(fn($p) => ...)` | `res.assert_inertia().component(...).equals(...)` |

```php
// Laravel PHP + Inertia
public function show(Parcel $parcel)
{
    return Inertia::render('Parcels/Show', [
        'parcel' => $parcel,
        'timeline' => Inertia::defer(fn () => $parcel->events()->latest()->get()),
    ]);
}
```

```rust
// Laravel Rust (v0.7.0) + Inertia
use laravel::inertia::{self, Page, props};

use crate::models::{Parcel, ShipmentEvent};

pub async fn show(parcel: Parcel) -> Page {
    // Copy the ID first because the defer closure runs after the handler returns
    let parcel_id = parcel.id;

    inertia::render("Parcels/Show", props! {
        parcel,
        timeline => inertia::defer(async move || {
            ShipmentEvent::query()
                .filter(ShipmentEvent::parcel_id.eq(parcel_id))
                .get()
                .await
        }),
    })
}
```

### Inertia Initial Load and Deferred Props Flow

```mermaid
sequenceDiagram
    participant B as Browser (Vue SPA)
    participant R as Rust Handler (Inertia)
    participant DB as PostgreSQL

    B->>R: GET /parcels/42
    R->>DB: Fetch Parcel (Fast query)
    R-->>B: Initial HTML/JSON (parcel present, timeline deferred)
    Note over B: Page renders immediately (Shows skeleton)
    B->>R: Background Partial Reload (X-Inertia-Partial-Data: timeline)
    R->>DB: Fetch heavy ShipmentEvents
    R-->>B: JSON with timeline prop
    Note over B: Timeline updates smoothly
```

## When to Use and When Not To

| Architecture | Best For | When to Avoid |
| --- | --- | --- |
| Laravel Rust + Inertia (Vue/React) | Admin panels, merchant dashboards, SaaS, learning platforms | Building an exclusive public REST API for third-party mobile apps |
| Inertia + SSR (`npm run build:ssr`) | SEO-critical public pages, fast first-paint performance | Internal tools behind login where SEO is not required |

## Step-by-Step Implementation

### 1. Registering the `HandleInertiaRequests` Middleware

```rust
// src/middleware/inertia.rs
use laravel::inertia::{self, Props, props};
use laravel::prelude::*;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, _request: &Request) -> laravel::Result<Props> {
        Ok(props! {
            appName => laravel::config().app.name.clone(),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
```

Add this to the `web` middleware group in `src/app.rs`:

```rust
.with_middleware(|middleware, _| {
    middleware.web(|web| {
        web.append(inertia::middleware(HandleInertiaRequests));
    });
})
```

### 2. Conditional `props!`, Casing, and Deferred Props

You can write `if` and `if let` blocks directly inside the `props!` macro, and use `camelCase => snake_case` syntax to keep your frontend naming conventions consistent with Vue/TypeScript:

```rust
use laravel::inertia::{self, Page, props};

pub async fn dashboard(merchant: Merchant) -> Page {
    let merchant_id = merchant.id;
    let pending_cod = merchant.pending_cod_bdt;
    let can_export = merchant.is_verified;

    inertia::render("Merchants/Dashboard", props! {
        merchant,
        pendingCod => pending_cod,
        if can_export {
            canExport => true,
        }
        recentSettlements => inertia::defer(async move || {
            CodSettlement::query()
                .filter(CodSettlement::merchant_id.eq(merchant_id))
                .limit(10)
                .get()
                .await
        }),
    })
}
```

> [!TIP]
> When using `Valid<BookParcelInput>` in validation handlers, Inertia automatically redirects back on invalid input and delivers the error bag directly to Vue's `form.errors`.

### 3. Handling CSRF `TokenMismatch` on Expired Forms (v0.3.0+)

> [!WARNING]
> Unlike Laravel PHP, Laravel Rust does not return `419 Page Expired`. Starting in v0.3.0, on a CSRF mismatch, the framework returns `403 Forbidden` along with a `laravel::http::middleware::TokenMismatch` error and an `X-CSRF-Error: token-mismatch` header. Therefore, never check for `status == 419` or blindly handle all `403` status codes in `src/app.rs`. Instead, explicitly match `TokenMismatch` so that authorization `403` responses do not trigger an unintended redirect.

### 4. Testing Pages and Props with `assert_inertia()`

```rust
use laravel::testing::prelude::*;

#[laravel::test]
async fn parcel_page_renders_with_expected_props(app: Application) {
    app.get("/parcels/1")
        .await
        .assert_inertia()
        .component("Parcels/Show")
        .has("parcel")
        .equals("parcel.status", "in_transit")
        .missing("parcel.internal_cost");
}
```

Calling `component("Parcels/Show")` does not just match the string; it also verifies whether the `resources/js/pages/Parcels/Show.*` file actually exists on disk!

## Production Gotchas and Debugging

1. **Borrow-checker error in `inertia::defer` (`parcel` does not live long enough):** The deferred closure runs after the handler returns. Instead of referencing `&parcel` inside the closure, copy `let parcel_id = parcel.id;` beforehand and move it into the `async move ||`.
2. **Prop is `undefined` in Vue components:** Passing `props! { pending_cod }` sends it to JavaScript as `pending_cod`, not `pendingCod`. If you want camelCase on the frontend, write `pendingCod => pending_cod`.
3. **Missing assets when enabling SSR:** Run `npm run build:ssr` and set `INERTIA_SSR=true`. Also, in v0.7.0, if `ASSET_URL` is configured, ensure `public/build/` is uploaded to your CDN.

## Try It Yourself

Write a handler and test for DeshCourier's `Hubs/Show` page:
- Pass a `hub: Hub` prop and send `activeParcelCount => active_count` in camelCase
- Load the heavy `riders` list in `inertia::defer` (copy `hub.id` first)
- Verify `component("Hubs/Show")` and `has("hub")` in an `assert_inertia()` test.

<details>
<summary>Solution Hint</summary>

Copy `let hub_id = hub.id;` in the handler and return `props! { hub, activeParcelCount => active_count, riders => inertia::defer(async move || Rider::query().filter(Rider::hub_id.eq(hub_id)).get().await) }`.

</details>

## Next Steps

We have now covered the core guides in our Laravel Rust foundation and advanced tracks! Check out the [Quick Tips](/tips) section for solutions to specific common tasks, or dive into the [Laravel Go track](/tracks/laravel-go/getting-started-with-laravel-go).

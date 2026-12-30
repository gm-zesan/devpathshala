---
id: "service-container-and-lifecycle-in-laravel-rust"
slug: "service-container-and-lifecycle-in-laravel-rust"
locale: "en"
translation_key: "service-container-and-lifecycle-in-laravel-rust"
title_bn: "Laravel Rust-এ সার্ভিস কন্টেইনার ও রিকোয়েস্ট লাইফসাইকেল: #[singleton], #[bind] ও Inject<T>"
title_en: "Service Container and Request Lifecycle in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ অ্যাপ্লিকেশন বুট লাইফসাইকেল, #[singleton] বনাম #[bind], ট্রেইট কন্ট্রাক্ট (dyn Trait), Inject<T> এক্সট্র্যাক্টর এবং টেস্টে সার্ভিস সোয়াপ শেখো।"
summary_en: "Learn the Laravel Rust (v0.7.0) application boot lifecycle, #[singleton] vs #[bind], trait contracts (dyn Trait), the Inject<T> extractor, and swapping services in tests."
content_type: "guide"
track: "laravel-rust"
category: "getting-started"
tags: ["container", "lifecycle", "dependency-injection", "singleton", "architecture", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["getting-started-with-laravel-rust", "rust-basics-for-laravel-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Request Lifecycle"
    url: "https://laravel.com/rust/docs/lifecycle"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Service Container"
    url: "https://laravel.com/rust/docs/container"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/container.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/container.md"
    kind: "github"
---

## What You Will Learn

- How Laravel Rust's boot-once, long-lived process lifecycle compares to Laravel PHP's per-request lifecycle.
- How to register services in `src/app.rs` with `app.singleton()`, `app.bind()`, and `app.instance()`, or inline with `#[singleton]` and `#[bind]`.
- How to bind trait contracts using `async_trait` (`Arc<dyn Trait>` and `#[singleton(as = dyn Trait)]`) so DeshCourier providers can be swapped cleanly.
- How to resolve services inside handlers via `Inject<T>` and outside handlers via `laravel::resolve::<T>().await`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Concept | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| When app boots | On every HTTP request (without Octane) | Once at binary startup (`app::configure().run()`) |
| Singleton registration | `$this->app->singleton(Stripe::class, ...)` | `app.singleton(async |app| ...)` or `#[singleton]` |
| Fresh instance per resolve | `$this->app->bind(...)` | `app.bind(async |app| ...)` or `#[bind]` |
| Interface binding | `$this->app->singleton(Geocoder::class, Mapbox::class)` | `#[singleton(as = dyn Geocoder)]` or `app.singleton_as(...)` |
| Handler injection | Constructor or method type-hint | `Inject<T>` or `Inject<dyn Trait>` |
| Resolve anywhere | `app(Stripe::class)` | `laravel::resolve::<Stripe>().await?` |

## Application and Request Lifecycle

In traditional PHP-FPM, the container boots fresh for every request and tears down when the response finishes. In Laravel Rust, the compiled binary boots once and serves thousands of concurrent requests on Tokio. Services are shared across requests behind `Arc<T>`, which means storing mutable per-request state on a singleton would leak data between users.

```mermaid
flowchart TD
    A["main(): app::configure().run()"] --> B["1. Load Config and .env"]
    B --> C["2. Package Providers register()"]
    C --> D["3. App #[singleton]/#[bind] and src/app.rs callbacks"]
    D --> E["4. Validation (route conflicts and env checks)"]
    E --> F["5. Provider boot() and booted() hooks"]
    F --> G["HTTP Kernel: accept request"]
    G --> H["Global Middleware -> Router -> Route Middleware"]
    H --> I["Handler (resolve Extractors and Inject#lt;T#gt;)"]
    I --> J["Send Response"]
```

> [!NOTE]
> Booting does not eagerly construct every service. Laravel builds each service lazily the first time a handler, command, or job asks for it. If you want a critical service constructed and verified during startup, resolve it inside a `.booted(async |app| { ... })` callback in `src/app.rs`.

## When to Use Each Pattern

| Pattern | When to Use | When to Avoid |
|---|---|---|
| `#[singleton]` / `app.singleton()` | HTTP clients, payment gateways, geocoders, and connection pools with safe shared state | Holding per-request user or tenant state |
| `#[bind]` / `app.bind()` | Lightweight per-resolve builders that read `context::get("merchant_id")` | Heavy clients or TCP pools (creates overhead on every resolve) |
| `#[singleton(as = dyn Trait)]` | External providers (bKash vs SSLCommerz, Barikoi vs Google Maps) that need fake implementations in tests | Simple internal services that only ever have one implementation |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Registering a Service with `#[singleton]`

Suppose DeshCourier creates Cash-on-Delivery (COD) payment links through an `SslCommerz` service. Instead of crowding `src/app.rs`, place a `#[singleton]` factory right next to the struct in `src/services/sslcommerz.rs`:

```rust
// src/services/sslcommerz.rs
use laravel::config::Section;
use laravel::container::singleton;
use laravel::http::client;
use serde_json::json;

#[derive(Clone, Section)]
pub struct SslCommerzConfig {
    #[env("SSLCOMMERZ_STORE_ID", required)]
    pub store_id: String,
    #[env("SSLCOMMERZ_STORE_PASS", required)]
    pub store_pass: String,
}

pub struct SslCommerz {
    store_id: String,
    store_pass: String,
}

impl SslCommerz {
    pub fn new(store_id: &str, store_pass: &str) -> Self {
        Self {
            store_id: store_id.to_owned(),
            store_pass: store_pass.to_owned(),
        }
    }

    pub async fn init_cod_payment(&self, tracking_code: &str, amount_bdt: u64) -> laravel::Result<String> {
        let response: serde_json::Value = client::post("https://sandbox.sslcommerz.com/gwprocess/v4/api.php")
            .json(json!({
                "store_id": self.store_id,
                "store_passwd": self.store_pass,
                "tran_id": tracking_code,
                "total_amount": amount_bdt,
                "currency": "BDT",
            }))
            .ensure_successful()
            .await?
            .json()?;

        Ok(response["GatewayPageURL"].as_str().unwrap_or_default().to_owned())
    }
}

#[singleton]
async fn sslcommerz(config: Section<SslCommerzConfig>) -> laravel::Result<SslCommerz> {
    Ok(SslCommerz::new(&config.store_id, &config.store_pass))
}
```

> [!TIP]
> Rust only compiles declared modules. If you forget to declare `pub mod services;` in `src/lib.rs` and `pub mod sslcommerz;` in `src/services/mod.rs`, Laravel will never discover your `#[singleton]` factory.

### Step 2: Manual Bindings in `src/app.rs` and `app.bind()`

Use `app.instance(...)` for a value you already constructed, and `app.bind(...)` (or `#[bind]`) when every resolution needs a fresh object that reads request context:

```rust
// src/app.rs
use laravel::Application;
use laravel::context;
use laravel::foundation::ApplicationBuilder;

use crate::services::pricing::ZonePricing;
use crate::services::reports::MerchantReportBuilder;

pub fn configure() -> ApplicationBuilder {
    Application::configure().with_services(|app| {
        // Register an already-constructed instance directly
        app.instance(ZonePricing::dhaka_default());

        // Build a fresh instance on every resolve
        app.bind(async |_app| {
            let merchant_id: Option<String> = context::get("merchant_id");
            Ok(MerchantReportBuilder::new(merchant_id))
        });
    })
}
```

### Step 3: Trait Contracts (`dyn Trait`) and `Inject<dyn Trait>`

For calculating hub-to-customer delivery distance in DeshCourier, define a `DistanceCalculator` trait so production uses `BarikoiMaps` while tests swap in a deterministic fake:

```rust
// src/services/distance.rs
use async_trait::async_trait;
use laravel::config::Section;
use laravel::container::singleton;

#[async_trait]
pub trait DistanceCalculator: Send + Sync {
    async fn road_km(&self, from_hub: &str, to_address: &str) -> laravel::Result<f64>;
}

#[derive(Clone, Section)]
pub struct BarikoiConfig {
    #[env("BARIKOI_API_KEY", required)]
    pub api_key: String,
}

pub struct BarikoiMaps {
    api_key: String,
}

impl BarikoiMaps {
    pub fn new(api_key: &str) -> Self {
        Self { api_key: api_key.to_owned() }
    }
}

#[async_trait]
impl DistanceCalculator for BarikoiMaps {
    async fn road_km(&self, _from_hub: &str, _to_address: &str) -> laravel::Result<f64> {
        // Call the Barikoi routing API to compute distance
        let _ = &self.api_key;
        Ok(12.4)
    }
}

#[singleton(as = dyn DistanceCalculator)]
async fn barikoi_maps(config: Section<BarikoiConfig>) -> laravel::Result<BarikoiMaps> {
    Ok(BarikoiMaps::new(&config.api_key))
}
```

Handlers request `Inject<dyn DistanceCalculator>` and code outside handlers (such as scheduled callbacks) uses `laravel::resolve`:

```rust
use laravel::prelude::*;

use crate::services::distance::DistanceCalculator;

pub async fn estimate(
    distance: Inject<dyn DistanceCalculator>,
) -> laravel::Result<String> {
    let km = distance.road_km("Dhaka-Motijheel", "Uttara Sector 7").await?;
    Ok(format!("Estimated distance: {km:.1} km"))
}

pub async fn background_check() -> laravel::Result<f64> {
    let distance = laravel::resolve::<dyn DistanceCalculator>().await?;
    distance.road_km("Chattogram-Agrabad", "GEC Circle").await
}
```

## Production Gotchas & Debugging

- **Missing `Send + Sync` bounds:** Services in the container are shared across Tokio worker threads. Always add `Send + Sync` to trait contracts.
- **Undeclared service modules:** If a `#[singleton]` is missing at runtime, verify the module is declared in `mod.rs` and `src/lib.rs`.
- **Storing request state on a singleton:** Never store `current_user` or `current_merchant` on a singleton. Use `laravel::context` for request-scoped values.
- **Late startup failures:** Because services are lazy, bad credentials may not fail until the first request hits them. Resolve critical services inside `.booted()` to fail fast at deploy time.

## Mini Challenge

Create a `CourierSmsGateway` trait for DeshCourier with `async fn send_otp(&self, phone: &str, code: &str) -> laravel::Result<()>`.
1. Implement it for `SslWirelessGateway` and register it with `#[singleton(as = dyn CourierSmsGateway)]`.
2. Inject `Inject<dyn CourierSmsGateway>` in a handler to send a parcel delivery OTP.
3. Write a `#[laravel::test]` that swaps in a fake gateway so the test verifies the handler without making any real HTTP call.

## Next Steps

- Learn request extractors, typed query strings, and streaming responses: [Requests and Responses in Laravel Rust](/laravel-rust/requests-and-responses-in-laravel-rust)
- Review routing and handler basics: [Routing in Laravel Rust](/laravel-rust/routing-for-laravel-developers)

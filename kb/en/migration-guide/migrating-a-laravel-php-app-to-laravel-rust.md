---
id: "migrating-a-laravel-php-app-to-laravel-rust"
slug: "migrating-a-laravel-php-app-to-laravel-rust"
locale: "en"
translation_key: "migrating-a-laravel-php-app-to-laravel-rust"
title_bn: "Laravel PHP অ্যাপকে Laravel Rust-এ মাইগ্রেট করা: Strangler Fig প্যাটার্নে ধাপে ধাপে রূপান্তর"
title_en: "Migrating a Laravel PHP App to Laravel Rust, One Route at a Time"
summary_bn: "পুরো Laravel PHP অ্যাপ একবারে না লিখে Strangler Fig প্যাটার্নে রিভার্স প্রক্সি, শেয়ার্ড PostgreSQL, রিড-অনলি রাউট এবং হাই-ট্রাফিক API ধাপে ধাপে Laravel Rust (v0.7.0)-এ মাইগ্রেট করার কৌশল শেখো।"
summary_en: "Migrate an existing Laravel PHP app to Laravel Rust (v0.7.0) incrementally using the Strangler Fig pattern with a reverse proxy, shared PostgreSQL database, single migration owner, and parity testing."
content_type: "migration-guide"
track: "laravel-rust"
category: "migration"
tags: ["migration", "php-to-rust", "architecture", "strangler-fig", "laravel-rust"]
difficulty: "advanced"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["laravel-rust-vs-laravel-php", "migrations-and-the-database-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Installation & Structure"
    url: "https://laravel.com/rust/docs/structure"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Database & Models"
    url: "https://laravel.com/rust/docs/models"
    kind: "official-docs"
---

## What You'll Learn

- Why big-bang rewrites fail and how the Strangler Fig pattern lets you migrate route by route safely.
- Running Laravel PHP and Laravel Rust side by side behind Nginx or Caddy on one domain.
- Avoiding schema conflicts by keeping a single migration owner on a shared PostgreSQL database.
- Prioritizing which routes deliver the highest ROI first (DeshCourier migration roadmap).

## Side-by-Side Comparison (Migration Phases & Priority)

| Phase | Routes to Migrate | Risk | Performance Payoff |
| --- | --- | --- | --- |
| Phase 1 | Public read-only APIs (e.g. `/api/track/{code}`) | Very low | Very high (hot reads, no writes) |
| Phase 2 | High-volume webhook ingestion (`/webhooks/carrier`) | Low | Very high (low RAM and CPU) |
| Phase 3 | Background queue workers and scheduled reports | Medium | Cuts compute bills |
| Phase 4 | Authenticated dashboards and admin panels | High (sessions/cookies) | Often best left in PHP |

```mermaid
flowchart LR
    A["Client Request (deshcourier.com)"] --> B["Reverse Proxy (Nginx / Caddy)"]
    B -->|"/api/track/* & /webhooks/*"| C["Laravel Rust Service (:8000)"]
    B -->|"/* (Admin, Billing, Legacy)"| D["Laravel PHP App (:9000)"]
    C --> E["Shared PostgreSQL + Redis"]
    D --> E
```

## Step-by-Step Implementation (DeshCourier Migration Plan)

### 1. Pick One Schema Owner

Never run migrations from both frameworks against the same database or their `migrations` tables will collide. Keep schema ownership in **one** app (typically Laravel PHP at first). Define matching `#[model]` structs in Laravel Rust against the existing tables without re-creating those tables from Rust.

### 2. Split Traffic at the Reverse Proxy (Caddy Example)

```caddyfile
deshcourier.com {
    # Migrated high-traffic tracking and webhook routes -> Laravel Rust
    handle /api/track/* {
        reverse_proxy 127.0.0.1:8000
    }

    handle /webhooks/* {
        reverse_proxy 127.0.0.1:8000
    }

    # Everything else stays on existing Laravel PHP
    handle {
        reverse_proxy 127.0.0.1:9000
    }
}
```

### 3. First Migrated Route: Public Parcel Tracking

```rust
// src/http/handlers/tracking.rs
use laravel::prelude::*;

use crate::models::{Parcel, ShipmentEvent};

pub async fn show(Params(code): Params<String>) -> laravel::Result<Json<serde_json::Value>> {
    let parcel = Parcel::query()
        .filter(Parcel::tracking_code.eq(code))
        .first()
        .await?
        .or_abort(404)?;

    let events = ShipmentEvent::query()
        .filter(ShipmentEvent::parcel_id.eq(parcel.id))
        .order_by(ShipmentEvent::occurred_at.desc())
        .get()
        .await?;

    Ok(Json(serde_json::json!({
        "tracking_code": parcel.tracking_code,
        "status": parcel.status,
        "events": events,
    })))
}
```

### 4. Parity Testing Before Cutting Over

Run the exact same contract test suite against both the PHP and Rust endpoints and compare JSON keys, HTTP status codes (200/404/422), and ISO-8601 UTC timestamp formatting before flipping production traffic.

## When to Use It, When Not To

| Scenario | Should You Migrate? | Why |
| --- | --- | --- |
| High-throughput tracking APIs, webhooks, polling | Yes, migrate first | Dramatically lowers CPU and memory footprint |
| Complex Filament admin panels and CRUD back-offices | No, keep in PHP | Laravel PHP's package ecosystem is unmatched here |
| Early-stage MVP with daily product pivots | No | PHP's iteration speed matters more than raw throughput |

## Common Mistakes & Production Gotchas

> [!WARNING]
> Do not try to decrypt Laravel PHP session cookies directly inside Laravel Rust. Share authentication boundaries cleanly via Personal Access Tokens, signed headers, or separate route/subdomain boundaries.

- **Changing JSON key casing:** If your PHP API returns `snake_case`, keep `snake_case` on Rust responses so mobile apps and partner integrations do not break.
- **Dual migration runners:** Keep exactly one migration owner until the legacy PHP app is retired.
- **Switching without instant rollback:** Keep the proxy route switch to a one-line revert so you can fall back to PHP in 30 seconds if needed.

## Try It Yourself (Mini Challenge)

Inspect your current Laravel PHP app's `php artisan route:list`:
1. Identify the top 3 highest-traffic read-only or webhook routes.
2. Write a Caddy or Nginx routing block that forwards only those 3 paths to `127.0.0.1:8000` while leaving everything else on PHP.

## Next Steps

- Measure before-and-after throughput accurately: [Benchmark Your Laravel App with k6](/laravel-rust/benchmark-your-laravel-app-with-k6)
- Compare both frameworks side by side: [Laravel Rust vs Laravel PHP](/laravel-rust/laravel-rust-vs-laravel-php)

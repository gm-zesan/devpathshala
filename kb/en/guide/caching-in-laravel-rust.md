---
id: "caching-in-laravel-rust"
slug: "caching-in-laravel-rust"
locale: "en"
translation_key: "caching-in-laravel-rust"
title_bn: "Laravel Rust-এ Caching: remember, flexible (SWR), Memoization, Counters ও Atomic Locks"
title_en: "Caching in Laravel Rust"
summary_bn: "Laravel Rust v0.7.0-এ cache::remember, stale-while-revalidate cache::flexible, cache::memo, StoreConfig::failover, অ্যাটমিক কাউন্টার এবং ডিস্ট্রিবিউটেড cache::lock ব্যবহারের সম্পূর্ণ গাইড।"
summary_en: "A complete guide to using cache::remember, stale-while-revalidate cache::flexible, cache::memo, StoreConfig::failover, atomic counters, and distributed cache::lock in Laravel Rust v0.7.0."
content_type: "guide"
track: "laravel-rust"
category: "cache"
tags: ["cache", "redis", "atomic-locks", "swr", "laravel-rust", "php-to-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 11
prerequisites: ["getting-started-with-laravel-rust", "migrations-and-the-database-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Cache"
    url: "https://laravel.com/rust/docs/cache"
    kind: "official-docs"
  - label: "Laravel Rust GitHub - cache.md (0.x)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/cache.md"
    kind: "github"
---

# Caching in Laravel Rust: remember, flexible (SWR), Memoization, Counters, and Atomic Locks

In **DeshCourier**, if you query the delivery rate cards for 64 districts or count active parcels across Dhaka hubs from the database every time a booking form loads, PostgreSQL CPU usage will spike during peak campaigns. Furthermore, if two finance officers click a merchant's COD payout button at the exact same moment, you need distributed atomic locks to prevent double disbursements.

The Laravel Rust (v0.7.0) cache system brings the familiar Laravel PHP APIs like `remember`, `flexible`, `memo`, counters, and `lock` to Rust, complete with fully typed JSON serialization and failover store support.

## What You Will Learn

- Configuring `database`, `redis`, `memory`, and `StoreConfig::failover(["redis", "database"])`
- `cache::get` vs. `cache::remember` (and why `remember` is safer when struct schemas change)
- Eliminating latency spikes using `cache::flexible` for Stale-While-Revalidate (SWR)
- Using `cache::memo()`, atomic counters (`increment`/`decrement`), and distributed `cache::lock`

## Quick Comparison (Laravel PHP vs. Laravel Rust)

| Operation | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| Read & Store | `Cache::remember('k', 600, fn() => ...)` | `cache::remember("k", 10.minutes(), async || ...).await?` |
| Stale-While-Revalidate | `Cache::flexible('k', [300, 600], fn() => ...)` | `cache::flexible("k", 5.minutes(), 10.minutes(), async || ...).await?` |
| Request Memoization | `Cache::memo()->get('k')` | `cache::memo()` |
| Atomic Lock | `Cache::lock('k', 10)->get(fn() => ...)` | `cache::lock("k", 10.seconds())?.get(async || ...).await?` |
| Failover Store | `config/cache.php` failover array | `StoreConfig::failover(["redis", "database"])` |
| Clear Cache | `php artisan cache:clear` | `laravel cache:clear` |

```php
// Laravel PHP
$rates = Cache::flexible('deshcourier:rates', [300, 900], function () {
    return DistrictRate::all()->toArray();
});
```

```rust
// Laravel Rust (v0.7.0)
use laravel::cache;
use laravel::prelude::*;

use crate::models::DistrictRate;

let rates: Vec<DistrictRate> = cache::flexible(
    "deshcourier:rates",
    5.minutes(),
    15.minutes(),
    async || DistrictRate::query().get().await,
)
.await?;
```

### `cache::flexible` (Stale-While-Revalidate) Timeline

```mermaid
flowchart LR
    T0[0 - 5 min: Fresh Window] -->|Return cached value directly| R1[Fast Response - No DB Hit]
    T1[5 - 15 min: Grace Window] -->|Return stale value immediately| R2[Fast Response]
    T1 -->|Refresh in background task| BG[Recompute & Update Cache]
    T2[> 15 min: Expired] -->|Synchronous re-compute| DB[Query DB & Store Fresh]
```

## When to Use (and When Not To)

| Tool | When to Use | When Not to Use |
| --- | --- | --- |
| `cache::remember` | Rate cards, settings, general counts | Financial balances changing every millisecond |
| `cache::flexible` | Heavy dashboard analytics where slight staleness is acceptable | Strict real-time data (e.g., OTP verification) |
| `cache::memo()` | Repeated config/feature flag reads within the same HTTP request | As a cross-request shared cache |
| `cache::lock` | COD payouts, invoice generation, duplicate prevention | Multi-server coordination using the `memory` driver |

## Step-by-Step Implementation

### 1. Database Table and Failover Store Configuration

In new apps, `CACHE_STORE=database` is the default. A single line in your migration creates the `cache` and `cache_locks` tables:

```rust
// database/migrations/0001_01_01_000001_create_cache_table.rs
laravel::cache::tables!();
```

To keep your site running even if Redis goes down in production, add a failover or custom store in `src/config/cache.rs`:

```rust
// src/config/cache.rs
use laravel::config::cache::{Cache, DatabaseStore, StoreConfig};
use laravel::config::{self, Env};

#[config::section]
fn cache(env: &Env) -> Cache {
    let mut cache = Cache::from_env(env);

    cache.add_store("failover", StoreConfig::failover(["redis", "database"]));
    cache.add_store(
        "reports",
        DatabaseStore::new()
            .connection("reporting")
            .table("report_cache"),
    );

    cache
}
```

### 2. remember, flexible, and Atomic Counters

```rust
use laravel::cache;
use laravel::prelude::*;

use crate::models::Parcel;

pub async fn hub_summary(hub_id: i64) -> laravel::Result<u64> {
    let key = format!("hub:{hub_id}:active_parcels");

    // Fresh for first 5 mins, stale for 5-15 mins with background refresh
    let count: u64 = cache::flexible(&key, 5.minutes(), 15.minutes(), async || {
        Parcel::query()
            .filter(Parcel::hub_id.eq(hub_id))
            .count()
            .await
    })
    .await?;

    // Daily tracking hit counter
    cache::increment(format!("hub:{hub_id}:views"), 1).await?;

    Ok(count)
}
```

### 3. Distributed Atomic Locks (cache::lock)

To prevent double COD payouts for a merchant, the closure-based `lock.get(...)` is the safest approach because the lock is automatically released even if the closure returns an error:

```rust
use laravel::cache;
use laravel::prelude::*;

pub async fn disburse_cod(merchant_id: i64) -> laravel::Result<bool> {
    let lock_key = format!("deshcourier:cod-payout:{merchant_id}");
    let lock = cache::lock(&lock_key, 30.seconds())?;

    let ran = lock
        .get(async || {
            // Safely handle bank/bKash disbursement and ledger updates...
            Ok::<_, laravel::Error>(())
        })
        .await?;

    Ok(ran.is_some())
}
```

> [!TIP]
> To use a specific store, call `cache::store("reports")?.get::<String>("monthly").await?`.

## Production Gotchas and Debugging

1. **Decode errors after deployment:** Cached structs are stored as JSON. If you add a new required field to a struct in a new deployment, `cache::get` will return an `Err` because it cannot decode the old JSON. Using `cache::remember` or `cache::flexible` instead will treat the decode error as a cache miss and automatically recompute the fresh data!
2. **The `memory` driver is process-local:** If `CACHE_STORE` is not set, each process has its own isolated memory. Two servers using `cache::lock` won't recognize each other, and `laravel cache:clear` will only clear the RAM of the currently running server.
3. **Keep lock timeouts short:** If a disbursement task takes 25 seconds but you set the lock to `10.seconds()`, the lock will release before the work is finished. Set the duration longer than the maximum expected task time or refresh the lock during long-running tasks.

## Try It Yourself

Write a `get_district_rates` function for DeshCourier that:
- Caches a `DistrictRateCard` struct (containing `district: String` and `fee_bdt: i64`)
- Uses `cache::flexible` with a 2-minute fresh window and a 10-minute grace window
- Uses `cache::lock("rate-sync", 15.seconds())` to ensure admin rate updates are safe.

<details>
<summary>Hint</summary>

Add `#[derive(Serialize, Deserialize)]` to `DistrictRateCard`. Call `cache::flexible("deshcourier:district-rates", 2.minutes(), 10.minutes(), async || ...).await?` and in the admin update handler, use `cache::lock("rate-sync", 15.seconds())?.get(async || { cache::forget("deshcourier:district-rates").await?; Ok(()) }).await?`.

</details>

## Next Steps

To learn how to send parcel and COD receipt emails, read the next guide: [Sending Emails in Laravel Rust](/tracks/laravel-rust/sending-email-in-laravel-rust).

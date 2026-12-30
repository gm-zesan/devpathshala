---
id: "redis-in-laravel-rust"
slug: "redis-in-laravel-rust"
locale: "en"
translation_key: "redis-in-laravel-rust"
title_bn: "Laravel Rust-এ Redis: টাইপড কমান্ড, পাইপলাইন, ট্রানজেকশন ও Lua স্ক্রিপ্ট"
title_en: "Redis in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::redis দিয়ে get/set/expire, মাল্টিপল কানেকশন, pipeline(), transaction() এবং অ্যাটমিক Lua eval() স্ক্রিপ্ট চালানো শেখো।"
summary_en: "Learn laravel::redis typed commands, named connections, batching with pipeline(), atomic transaction(), and Lua eval() scripts in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "database"
tags: ["redis", "cache", "pipelines", "lua", "database", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["caching-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Redis"
    url: "https://laravel.com/rust/docs/redis"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/redis.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/redis.md"
    kind: "github"
---

## What You Will Learn

- Running fast key-value commands with `laravel::redis::get`, `set`, `expire`, and `get_del`.
- Using named Redis connections via `redis::connection("metrics")?` and full `AsyncCommands`.
- Eliminating network round trips with `.pipeline()` and enforcing atomicity with `.transaction()` and Lua `.eval()`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP (`Redis::`) | Laravel Rust (v0.7.0 `laravel::redis`) |
|---|---|---|
| Basic get/set | `Redis::set('k', 'v')` | `redis::set("k", "v").await?` |
| Named connection | `Redis::connection('reports')->hset(...)` | `redis::connection("reports")?.hset(...).await?` |
| Pipeline | `Redis::pipeline(fn ($pipe) => ...)` | `redis::default_connection()?.pipeline(|pipe| { ... }).await?` |
| Transaction | `Redis::transaction(fn ($tx) => ...)` | `redis::default_connection()?.transaction(|tx| { ... }).await?` |
| Lua script | `Redis::eval($lua, 2, ...)` | `redis::default_connection()?.eval(lua).key(...).arg(...).await?` |

## Pipeline vs Individual Commands

```mermaid
flowchart LR
    A["1,000 rider location updates"] --> B{"Approach?"}
    B -->|"Individual set().await in loop"| C["1,000 network round trips (slow)"]
    B -->|"redis.pipeline(|pipe| ...)"| D["1 batched network round trip (fast)"]
```

## When to Use Each Tool

| Feature | When to Use | When to Avoid |
|---|---|---|
| `laravel::cache` | Standard app caching, `remember()`, and rate limiting | Redis hashes, sorted sets, pipelines, or Lua scripts |
| `redis.pipeline()` | Bulk counter resets or batching hundreds of status writes | When command B depends on command A's return value |
| `redis.eval()` (Lua) | Race-free check-and-increment or hub capacity reservations | Heavy loops that block Redis's single execution thread |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Named Connections and Hashes

```rust
use laravel::prelude::*;
use laravel::redis::{self, Commands};

pub async fn mark_hub_batch_done(hub_id: i64, parcel_count: i64) -> laravel::Result<()> {
    let mut conn = redis::connection("metrics")?;
    let key = format!("hub:{hub_id}:daily");

    conn.hset(&key, "status", "dispatched").await?;
    conn.hset(&key, "count", parcel_count).await?;
    conn.expire(&key, 86_400).await?;

    Ok(())
}
```

### Step 2: Batching with `pipeline()` and Atomic `transaction()`

```rust
use laravel::redis;

pub async fn reset_hub_counters(hub_ids: &[i64]) -> laravel::Result<()> {
    let () = redis::default_connection()?
        .pipeline(|pipe| {
            for id in hub_ids {
                pipe.set(format!("hub:{id}:active_riders"), 0).ignore();
            }
        })
        .await?;

    Ok(())
}

pub async fn increment_dispatch_totals(hub_id: i64) -> laravel::Result<(i64, i64)> {
    let (hub_total, global_total): (i64, i64) = redis::default_connection()?
        .transaction(|tx| {
            tx.incr(format!("hub:{hub_id}:dispatched"), 1)
                .incr("deshcourier:dispatched", 1);
        })
        .await?;

    Ok((hub_total, global_total))
}
```

### Step 3: Atomic Lua Script via `eval()`

```rust
use laravel::redis;

pub async fn reserve_hub_slot(hub_key: &str, overflow_key: &str) -> laravel::Result<i64> {
    let count: i64 = redis::default_connection()?
        .eval(
            r#"
            local count = redis.call("incr", KEYS[1])
            if count > 500 then
                redis.call("incr", KEYS[2])
            end
            return count
            "#,
        )
        .key(hub_key)
        .key(overflow_key)
        .await?;

    Ok(count)
}
```

## Production Gotchas & Debugging

- **Ignoring unused pipeline replies:** Chain `.ignore()` inside `pipeline` and bind `let () = ...` when you don't need return values.
- **Long-running Lua scripts:** Redis executes Lua atomically on its main thread; keep scripts tiny so sessions and queues don't stall.
- **Unbounded keys without TTL:** Always set `expire` on date-scoped keys like `hub:{id}:2026-12-29` to avoid OOM evictions.

## Mini Challenge

Write `record_rider_scan(rider_id: i64, hub_id: i64)` using `redis::default_connection()?.transaction(...)` to atomically increment both the rider's and hub's daily scan counters.

## Next Steps

- Build server-rendered views, templates, and SEO head metadata: [Views, Templates, and Head Metadata in Laravel Rust](/laravel-rust/views-templates-and-head-metadata-in-laravel-rust)
- Review caching stores and locks: [Caching in Laravel Rust](/laravel-rust/caching-in-laravel-rust)

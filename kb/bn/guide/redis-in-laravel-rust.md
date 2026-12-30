---
id: "redis-in-laravel-rust"
slug: "redis-in-laravel-rust"
locale: "bn"
translation_key: "redis-in-laravel-rust"
title_bn: "Laravel Rust-এ Redis: টাইপড কমান্ড, পাইপলাইন, ট্রানজেকশন ও Lua স্ক্রিপ্ট"
title_en: "Redis in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::redis দিয়ে get/set/expire, মাল্টিপল কানেকশন, pipeline(), transaction() এবং অ্যাটমিক Lua eval() স্ক্রিপ্ট চালানো শেখো।"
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

## কী শিখবে

- `laravel::redis::get`, `set`, `expire` এবং `get_del` দিয়ে দ্রুত কী-ভ্যালু অপারেশন।
- `redis::connection("reports")?` দিয়ে একাধিক Redis কানেকশন ব্যবহার ও `AsyncCommands` দিয়ে বাইনারি বা হ্যাশ কমান্ড চালানো।
- নেটওয়ার্ক রাউন্ড-ট্রিপ কমাতে `.pipeline()` এবং অ্যাটমিক অপারেশনের জন্য `.transaction()` ও `.eval()` Lua স্ক্রিপ্ট লেখা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP (`Redis::`) | Laravel Rust (v0.7.0 `laravel::redis`) |
|---|---|---|
| সাধারণ get/set | `Redis::set('k', 'v')` | `redis::set("k", "v").await?` |
| নির্দিষ্ট কানেকশন | `Redis::connection('reports')->hset(...)` | `redis::connection("reports")?.hset(...).await?` |
| পাইপলাইন | `Redis::pipeline(fn ($pipe) => ...)` | `redis::default_connection()?.pipeline(|pipe| { ... }).await?` |
| অ্যাটমিক ট্রানজেকশন | `Redis::transaction(fn ($tx) => ...)` | `redis::default_connection()?.transaction(|tx| { ... }).await?` |
| Lua স্ক্রিপ্ট | `Redis::eval($lua, 2, ...)` | `redis::default_connection()?.eval(lua).key(...).arg(...).await?` |

## পাইপলাইন বনাম একক কমান্ড

```mermaid
flowchart LR
    A["১,০০০টি রাইডার লোকেশন আপডেট"] --> B{"পদ্ধতি?"}
    B -->|"লুপে আলাদা set().await"| C["১,০০০টি নেটওয়ার্ক রাউন্ড-ট্রিপ (ধীর)"]
    B -->|"redis.pipeline(|pipe| ...)"| D["১টি ব্যাচড নেটওয়ার্ক রাউন্ড-ট্রিপ (অতি দ্রুত)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| ফিচার | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `laravel::cache` | সাধারণ অ্যাপ্লিকেশন ক্যাশিং, `remember()` ও রেট লিমিটিং | যখন Redis-এর হ্যাশ, সর্টেড সেট, পাইপলাইন বা Lua স্ক্রিপ্ট দরকার |
| `redis.pipeline()` | বাল্ক কাউন্টার রিসেট বা শত শত রাইডারের স্ট্যাটাস একসাথে আপডেট করা | যখন প্রথম কমান্ডের রেজাল্টের ওপর পরের কমান্ড নির্ভর করে |
| `redis.eval()` (Lua) | রেস-কন্ডিশন ছাড়া চেক-অ্যান্ড-ইনক্রিমেন্ট বা হাব ক্যাপাসিটি রিজার্ভেশন | ভারী লুপ বা দীর্ঘস্থায়ী কম্পিউটেশন (Lua Redis-এর মেইন থ্রেড ব্লক করে) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `redis::connection()` দিয়ে হাব স্ট্যাটাস হ্যাশ ও এক্সপায়ারি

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

### ধাপ ২: `pipeline()` দিয়ে বাল্ক কাউন্টার ইনিশিয়ালাইজ ও `transaction()`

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

### ধাপ ৩: অ্যাটমিক Lua স্ক্রিপ্ট (`eval`)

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

## প্রোডাকশন গটচা ও ডিবাগিং

- **`pipeline`-এ `.ignore()` না দিলে টিপল ডিকোডিং:** পাইপলাইনের রেজাল্ট দরকার না থাকলে `.ignore()` কল করো এবং রিটার্ন টাইপ `let () = ...` দাও।
- **দীর্ঘ Lua স্ক্রিপ্ট:** Redis সিঙ্গল-থ্রেডেড; দীর্ঘ Lua স্ক্রিপ্ট চললে ওই সময় সেশন, ক্যাশ ও কিউ সব আটকে যাবে।
- **TTL ছাড়া ডায়নামিক কী:** প্রতিদিন তৈরি হওয়া `hub:{id}:2026-12-29` ধরনের কী-তে অবশ্যই `expire` বসাও, নইলে Redis মেমোরি ভরে OOM হবে।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য `record_rider_scan(rider_id: i64, hub_id: i64)` লেখো যা `transaction()` দিয়ে রাইডারের দৈনিক স্ক্যান কাউন্ট ও হাবের দৈনিক স্ক্যান কাউন্ট অ্যাটমিকভাবে ১ করে বাড়াবে।

## পরবর্তী ধাপ

- সার্ভার-রেন্ডারড ভিউ, টেমপ্লেট ও SEO হেড মেটাডেটা শিখতে পড়ো: [Laravel Rust-এ ভিউ, টেমপ্লেট ও হেড মেটাডেটা](/laravel-rust/views-templates-and-head-metadata-in-laravel-rust)
- ক্যাশ ড্রাইভার ও লক জানতে পড়ো: [Laravel Rust-এ ক্যাশিং](/laravel-rust/caching-in-laravel-rust)

---
id: "caching-in-laravel-rust"
slug: "caching-in-laravel-rust"
locale: "bn"
translation_key: "caching-in-laravel-rust"
title_bn: "Laravel Rust-এ Caching: remember, flexible (SWR), Memoization, Counters ও Atomic Locks"
title_en: "Caching in Laravel Rust"
summary_bn: "Laravel Rust v0.7.0-এ cache::remember, stale-while-revalidate cache::flexible, cache::memo, StoreConfig::failover, অ্যাটমিক কাউন্টার এবং ডিস্ট্রিবিউটেড cache::lock ব্যবহারের সম্পূর্ণ গাইড।"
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

# Laravel Rust-এ Caching: remember, flexible (SWR), Memoization, Counters ও Atomic Locks

**DeshCourier**-এ প্রতিটি বুকিং ফর্ম লোড হওয়ার সময় ৬৪টি জেলার ডেলিভারি রেট কার্ড আর ঢাকার হাবগুলোর অ্যাক্টিভ পার্সেল কাউন্ট ডেটাবেস থেকে গুনতে গেলে ক্যাম্পেইনের সময় PostgreSQL-এর CPU চড়ে যাবে। আবার দুইজন ফিন্যান্স অফিসার একই মুহূর্তে মার্চেন্টের COD পে-আউট বাটনে ক্লিক করলে ডাবল ডিসবার্সমেন্ট ঠেকাতে দরকার ডিস্ট্রিবিউটেড অ্যাটমিক লক।

Laravel Rust (v0.7.0)-এর ক্যাশ সিস্টেম Laravel PHP-এর পরিচিত `remember`, `flexible`, `memo`, কাউন্টার ও `lock` API-কে পুরোপুরি টাইপড JSON সিরিয়ালাইজেশন ও ফেইলওভার স্টোরসহ নিয়ে আসে।

## কী শিখবে

- `database`, `redis`, `memory` ও `StoreConfig::failover(["redis", "database"])` কনফিগারেশন
- `cache::get` বনাম `cache::remember` (স্ট্রাক্ট স্কিমা বদলালে কেন `remember` নিরাপদ)
- `cache::flexible` দিয়ে Stale-While-Revalidate (SWR) লেটেন্সি স্পাইক দূর করা
- `cache::memo()`, অ্যাটমিক কাউন্টার (`increment`/`decrement`) এবং ডিস্ট্রিবিউটেড `cache::lock`

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| অপারেশন | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| রিড ও স্টোর | `Cache::remember('k', 600, fn() => ...)` | `cache::remember("k", 10.minutes(), async || ...).await?` |
| স্টেল-হোয়াইল-রিভ্যালিডেট | `Cache::flexible('k', [300, 600], fn() => ...)` | `cache::flexible("k", 5.minutes(), 10.minutes(), async || ...).await?` |
| রিকোয়েস্ট মেমোইজেশন | `Cache::memo()->get('k')` | `cache::memo()` |
| অ্যাটমিক লক | `Cache::lock('k', 10)->get(fn() => ...)` | `cache::lock("k", 10.seconds())?.get(async || ...).await?` |
| ফেইলওভার স্টোর | `config/cache.php` failover array | `StoreConfig::failover(["redis", "database"])` |
| ক্যাশ ক্লিয়ার | `php artisan cache:clear` | `laravel cache:clear` |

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

### `cache::flexible` (Stale-While-Revalidate) টাইমলাইন

```mermaid
flowchart LR
    T0[0 - 5 min: Fresh Window] -->|সরাসরি ক্যাশড ভ্যালু রিটার্ন| R1[Fast Response - No DB Hit]
    T1[5 - 15 min: Grace Window] -->|সাথে সাথে Stale ভ্যালু রিটার্ন| R2[Fast Response]
    T1 -->|ব্যাকগ্রাউন্ড টাস্কে রিফ্রেশ| BG[Recompute & Update Cache]
    T2[> 15 min: Expired] -->|সিনক্রোনাস রি-কম্পিউট| DB[Query DB & Store Fresh]
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন করবে না |
| --- | --- | --- |
| `cache::remember` | রেট কার্ড, সেটিংস, সাধারণ কাউন্ট | প্রতি মিলিসেকেন্ডে বদলানো ফিন্যান্সিয়াল ব্যালেন্স |
| `cache::flexible` | ভারী ড্যাশবোর্ড অ্যানালিটিক্স যেখানে সামান্য স্টেল ডেটা গ্রহণযোগ্য | স্ট্রিক্ট রিয়েল-টাইম ডেটা (যেমন OTP ভেরিফিকেশন) |
| `cache::memo()` | একই HTTP রিকোয়েস্টে বারবার পড়া কনফিগ/ফিচার ফ্ল্যাগ | ক্রস-রিকোয়েস্ট শেয়ার্ড ক্যাশ হিসেবে |
| `cache::lock` | COD পে-আউট, ইনভয়েস জেনারেশন, ডুপ্লিকেট প্রিভেনশন | `memory` ড্রাইভারে মাল্টি-সার্ভার কোঅর্ডিনেশন |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. ডেটাবেস টেবিল ও ফেইলওভার স্টোর কনফিগারেশন

নতুন অ্যাপে `CACHE_STORE=database` ডিফল্ট থাকে। মাইগ্রেশনে একটি লাইনেই `cache` ও `cache_locks` টেবিল তৈরি হয়:

```rust
// database/migrations/0001_01_01_000001_create_cache_table.rs
laravel::cache::tables!();
```

প্রোডাকশনে Redis ডাউন হলেও সাইট চালু রাখতে `src/config/cache.rs`-এ ফেইলওভার ও কাস্টম স্টোর যোগ করো:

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

### ২. `remember`, `flexible` ও অ্যাটমিক কাউন্টার

```rust
use laravel::cache;
use laravel::prelude::*;

use crate::models::Parcel;

pub async fn hub_summary(hub_id: i64) -> laravel::Result<u64> {
    let key = format!("hub:{hub_id}:active_parcels");

    // প্রথম ৫ মিনিট ফ্রেশ, ৫-১৫ মিনিটে স্টেল দিয়ে ব্যাকগ্রাউন্ডে রিফ্রেশ
    let count: u64 = cache::flexible(&key, 5.minutes(), 15.minutes(), async || {
        Parcel::query()
            .filter(Parcel::hub_id.eq(hub_id))
            .count()
            .await
    })
    .await?;

    // দৈনিক ট্র্যাকিং হিট কাউন্টার
    cache::increment(format!("hub:{hub_id}:views"), 1).await?;

    Ok(count)
}
```

### ৩. ডিস্ট্রিবিউটেড অ্যাটমিক লক (`cache::lock`)

মার্চেন্টের COD পে-আউট ডাবল হওয়া ঠেকাতে ক্লোজার-ভিত্তিক `lock.get(...)` সবচেয়ে নিরাপদ, কারণ ক্লোজার এরর দিলেও লক স্বয়ংক্রিয়ভাবে রিলিজ হয়ে যায়:

```rust
use laravel::cache;
use laravel::prelude::*;

pub async fn disburse_cod(merchant_id: i64) -> laravel::Result<bool> {
    let lock_key = format!("deshcourier:cod-payout:{merchant_id}");
    let lock = cache::lock(&lock_key, 30.seconds())?;

    let ran = lock
        .get(async || {
            // নিরাপদে ব্যাংক/bKash ডিসবার্সমেন্ট ও লেজার আপডেট...
            Ok::<_, laravel::Error>(())
        })
        .await?;

    Ok(ran.is_some())
}
```

> [!TIP]
> কোনো নির্দিষ্ট স্টোর ব্যবহার করতে `cache::store("reports")?.get::<String>("monthly").await?` কল করো।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **ডিপ্লয়ের পর `cache::get` ডিকোড এরর:** ক্যাশড স্ট্রাক্ট JSON হিসেবে সংরক্ষিত থাকে। নতুন ডিপ্লয়ে স্ট্রাক্টে নতুন রিকোয়ার্ড ফিল্ড যোগ করলে `cache::get` পুরনো JSON ডিকোড করতে না পেরে `Err` রিটার্ন করে। এর বদলে `cache::remember` বা `cache::flexible` ব্যবহার করলে ডিকোড এররকে ক্যাশ মিস ধরে অটোমেটিক নতুন ডেটা কম্পিউট করে নেয়!
2. **`memory` ড্রাইভার প্রসেস-লোকাল:** `CACHE_STORE` সেট না করলে প্রতিটি প্রসেসের আলাদা মেমোরি থাকে। দুইটি সার্ভারে `cache::lock` একে অন্যকে চিনবে না, আর `laravel cache:clear` চলমান সার্ভারের RAM ক্লিয়ার করতে পারবে না।
3. **লক টাইমআউট ছোট রাখা:** ডিসবার্সমেন্ট কাজ ২৫ সেকেন্ড নিলে লক `10.seconds()` দিলে কাজ শেষ হওয়ার আগেই লক ছেড়ে দেবে। কাজের সর্বোচ্চ সময়ের চেয়ে বড় মেয়াদ দাও অথবা লং টাস্কে লক রিফ্রেশ করো।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `get_district_rates` ফাংশন লেখো যেটি:
- `DistrictRateCard` স্ট্রাক্ট (যেটিতে `district: String` ও `fee_bdt: i64` আছে) ক্যাশ করবে
- `cache::flexible` দিয়ে ২ মিনিট ফ্রেশ ও ১০ মিনিট গ্রেস উইন্ডো রাখবে
- `cache::lock("rate-sync", 15.seconds())` ব্যবহার করে অ্যাডমিন রেট আপডেট নিরাপদ করবে।

<details>
<summary>সমাধানের ইঙ্গিত (Hint)</summary>

`DistrictRateCard`-এ `#[derive(Serialize, Deserialize)]` দাও। `cache::flexible("deshcourier:district-rates", 2.minutes(), 10.minutes(), async || ...).await?` কল করো এবং অ্যাডমিন আপডেট হ্যান্ডলারে `cache::lock("rate-sync", 15.seconds())?.get(async || { cache::forget("deshcourier:district-rates").await?; Ok(()) }).await?` রাখো।

</details>

## পরবর্তী ধাপ

পার্সেল ও COD রিসিট ইমেইল পাঠাতে পরের গাইডটি পড়ো: [Laravel Rust-এ Email পাঠানো](/tracks/laravel-rust/sending-email-in-laravel-rust)।

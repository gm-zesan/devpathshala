---
id: "query-builder-and-transactions-in-laravel-rust"
slug: "query-builder-and-transactions-in-laravel-rust"
locale: "bn"
translation_key: "query-builder-and-transactions-in-laravel-rust"
title_bn: "Laravel Rust-এ Query Builder, Raw SQL ও ট্রানজেকশন: db::table, col() ও db::transaction"
title_en: "Query Builder, Raw SQL, and Transactions in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ db::table() কুয়েরি বিল্ডার, col() কন্ডিশন, chunk_by_id, db::query! ম্যাক্রো, db::transaction, ডেডলক রিট্রাই, after_commit ও মাল্টিপল কানেকশন শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "database"
tags: ["database", "query-builder", "transactions", "sql", "postgres", "sqlite", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["migrations-and-the-database-in-laravel-rust", "typed-models-for-eloquent-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Database"
    url: "https://laravel.com/rust/docs/database"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Query Builder"
    url: "https://laravel.com/rust/docs/queries"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/queries.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/queries.md"
    kind: "github"
---

## কী শিখবে

- মডেল ছাড়াই `db::table("parcels")` ও `col()` দিয়ে ফিল্টার, অ্যাগ্রিগেট (`count`, `sum`, `avg`), JSON কোয়েরি এবং `chunk_by_id` স্ট্রিমিং লেখা।
- প্যারামিটার-বাইন্ডেড `db::query!("SELECT ... WHERE id = {id}")` ম্যাক্রো দিয়ে নিরাপদ Raw SQL চালানো।
- `db::transaction`, `db::transaction_with_attempts`, `db::after_commit`, সেভপয়েন্ট এবং `db::using_connection` দিয়ে আর্থিক COD সেটেলমেন্ট নিরাপদ করা।
- `db::is_unique_violation(&error)` দিয়ে ডুপ্লিকেট ট্র্যাকিং কোড ক্লিনভাবে হ্যান্ডেল করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| কোয়েরি বিল্ডার | `DB::table('parcels')->where('status', 'paid')->get()` | `db::table("parcels").filter(col("status").eq("paid")).get::<Row>().await?` |
| কম্বাইন্ড কন্ডিশন | `->where('a', 1)->where('b', '>', 5)` | `.filter(col("a").eq(1) & col("b").gt(5))` |
| নিরাপদ Raw SQL | `DB::select('SELECT ... WHERE id = ?', [$id])` | `db::query!("SELECT ... WHERE id = {id}").select().await?` |
| ট্রানজেকশন | `DB::transaction(fn () => ..., 3)` | `db::transaction_with_attempts(3, async |tx| { ... }).await?` |
| কমিটের পর কাজ | `DB::afterCommit(fn () => ...)` | `db::after_commit(async move || { ... Ok(()) }).await` |
| টেন্যান্ট কানেকশন | `DB::connection('reporting')->select(...)` | `db::connection("reporting")?` বা `db::using_connection("...", async { ... })` |

## ট্রানজেকশন ও After-Commit ফ্লো

DeshCourier-এ যখন কোনো মার্চেন্টের COD টাকা সেটেল হয়, তখন ব্যালেন্স কমানো ও পেআউট রো ইনসার্ট একই ট্রানজেকশনে থাকতে হবে। আর নোটিফিকেশন বা লগিং শুধুমাত্র ট্রানজেকশন কমিট হওয়ার পরেই চলবে।

```mermaid
flowchart TD
    A["db::transaction_with_attempts(3, async |tx| ...)"] --> B["1. Merchant ব্যালেন্স আপডেট (tx)"]
    B --> C["2. CodSettlement রো ইনসার্ট (tx)"]
    C --> D["3. db::after_commit() হুক রেজিস্টার"]
    D --> E{"সব কোয়েরি সফল?"}
    E -->|"হ্যাঁ (Ok)"| F["COMMIT -> after_commit() রান হয়"]
    E -->|"ডেডলক Err"| G["অটোমেটিক রিট্রাই (সর্বোচ্চ ৩ বার)"]
    E -->|"অন্য Err"| H["ROLLBACK -> after_commit() বাতিল"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `#[model]` | সাধারণ CRUD, রিলেশনশিপ ইগার-লোডিং, পলিসি ও অ্যাক্টিভ রেকর্ড ওয়ার্কফ্লো | অনেক টেবিল জয়েন করে রিপোর্টিং অ্যাগ্রিগেশন করতে |
| `db::table()` | ডায়নামিক রিপোর্ট, `sum`/`avg` অ্যাগ্রিগেট, `chunk_by_id` বাল্ক আর্কাইভিং ও JSON পাথ ফিল্টারিং | সিম্পল একক-মডেল CRUD-এ যেখানে `Parcel::find()` বেশি পরিষ্কার |
| `db::query!()` | PostgreSQL-স্পেসিফিক CTE, উইন্ডো ফাংশন বা কাস্টম SQL যা বিল্ডারে লেখা জটিল | ইউজার ইনপুট স্ট্রিং কনক্যাটেনেট করে ডায়নামিক SQL বানাতে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `db::table()` দিয়ে ফিল্টার, অ্যাগ্রিগেট ও `chunk_by_id`

`#[derive(db::FromRow)]` দিয়ে সরাসরি স্ট্রাক্টে রো ডিকোড করো, আর বড় টেবিলে সব রো একসাথে মেমোরিতে না তুলে `chunk_by_id` দিয়ে ব্যাচে প্রসেস করো:

```rust
use laravel::db::{self, col, values};
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::stream::TryStreamExt;
use serde::Serialize;

#[derive(db::FromRow, Serialize)]
pub struct PendingParcel {
    pub id: i64,
    pub tracking_code: String,
    pub cod_amount: Decimal,
}

pub async fn high_value_pending() -> laravel::Result<Json<Vec<PendingParcel>>> {
    let parcels: Vec<PendingParcel> = db::table("parcels")
        .filter(col("status").eq("in_transit") & col("cod_amount").gt(5_000))
        .order_by(col("created_at").desc())
        .limit(20)
        .get()
        .await?;

    Ok(Json(parcels))
}

pub async fn archive_old_delivered() -> laravel::Result<u64> {
    let mut archived_total: u64 = 0;
    let mut pages = db::table("parcels")
        .filter(col("status").eq("delivered") & col("archived").eq(false))
        .chunk_by_id::<PendingParcel>(200, "id");

    while let Some(batch) = pages.try_next().await? {
        let ids: Vec<i64> = batch.iter().map(|p| p.id).collect();
        let updated = db::table("parcels")
            .filter(col("id").is_in(&ids))
            .update(values! { archived: true })
            .await?;
        archived_total += updated;
    }

    Ok(archived_total)
}
```

### ধাপ ২: নিরাপদ `db::query!` ও ইউনিক কনস্ট্রেইন্ট ধরা

`db::query!` ম্যাক্রো `{variable}`-কে SQL স্ট্রিংয়ে বসায় না, বরং নিরাপদ প্যারামিটার বাইন্ডিং হিসেবে পাঠায়। ডুপ্লিকেট ট্র্যাকিং কোড এলে `db::is_unique_violation(&error)` দিয়ে আলাদা করে হ্যান্ডেল করো:

```rust
use laravel::db;

pub async fn register_tracking_code(code: &str, merchant_id: i64) -> laravel::Result<bool> {
    match db::query!(
        "INSERT INTO parcels (tracking_code, merchant_id) VALUES ({code}, {merchant_id})"
    )
    .insert()
    .await
    {
        Ok(_) => Ok(true),
        Err(error) if db::is_unique_violation(&error) => Ok(false),
        Err(error) => Err(error),
    }
}
```

### ধাপ ৩: `db::transaction_with_attempts` ও `db::after_commit`

একই হাবের দুটি COD সেটেলমেন্ট কনকারেন্টভাবে চললে ডেডলক হতে পারে। `transaction_with_attempts(3, ...)` ডেডলক হলে স্বয়ংক্রিয়ভাবে রিট্রাই করে, আর `db::after_commit` নিশ্চিত করে যে কমিট না হওয়া পর্যন্ত কোনো সাইড-ইফেক্ট রান হবে না:

```rust
use laravel::db;

pub async fn settle_merchant_cod(merchant_id: i64, amount_bdt: i64) -> laravel::Result<i64> {
    db::transaction_with_attempts(3, async |tx| {
        db::query!(
            tx,
            "UPDATE merchants SET cod_balance = cod_balance - {amount_bdt} WHERE id = {merchant_id}"
        )
        .update()
        .await?;

        let settlement_id = db::query!(
            tx,
            "INSERT INTO cod_settlements (merchant_id, amount_bdt) VALUES ({merchant_id}, {amount_bdt}) RETURNING id"
        )
        .insert_returning_id()
        .await?
        .expect("inserted settlement ID");

        db::after_commit(async move || {
            tracing::info!(merchant_id, settlement_id, amount_bdt, "COD settled");
            Ok(())
        })
        .await?;

        Ok(settlement_id)
    })
    .await
}
```

### ধাপ ৪: সেভপয়েন্ট ও স্কোপড মাল্টি-কানেকশন

ম্যানুয়াল ট্রানজেকশনে `transaction.begin().await?` দিয়ে নেস্টেড সেভপয়েন্ট বানানো যায়। আর রিপোর্টিং বা টেন্যান্ট ডাটাবেসের জন্য `db::using_connection` ব্যবহার করো:

```rust
use laravel::db;

pub async fn reporting_parcel_count() -> laravel::Result<i64> {
    db::using_connection("reporting", async {
        let count = db::query!("SELECT COUNT(*) FROM parcels")
            .scalar::<i64>()
            .await?
            .unwrap_or(0);
        Ok::<_, laravel::Error>(count)
    })
    .await
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`tx` পাস করতে ভুলে যাওয়া:** `db::transaction(async |tx| ...)`-এর ভেতরে `db::query!(tx, ...)` না লিখে `db::query!(...)` লিখলে কোয়েরিটি ট্রানজেকশনের বাইরে আলাদা কানেকশনে চলবে এবং রোলব্যাক হবে না।
- **টাকার হিসেবে `f64` ব্যবহার করা:** COD বা ডেলিভারি চার্জে কখনো `f64` ব্যবহার কোরো না; সবসময় `laravel::numeric::Decimal` (অথবা পূর্ণ পয়সা হিসেবে `i64`) ব্যবহার করো।
- **MySQL-এ `RETURNING` নেই:** `insert_returning_id()` বা `RETURNING` ক্লজ PostgreSQL, SQLite এবং MariaDB-তে কাজ করে, কিন্তু MySQL-এ কাজ করে না।
- **SQLite-এ JSON টাইপ মিসম্যাচ:** SQLite-এ `col("meta->weight").eq("3")` কিন্তু `{"weight": 3}`-এর সাথে ম্যাচ করবে না। সংখ্যার জন্য সংখ্যাই পাস করো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য `transfer_parcel_hub(parcel_id: i64, from_hub: i64, to_hub: i64)` ফাংশন লেখো:
1. `db::transaction`-এর ভেতরে `parcels` টেবিলে `hub_id` আপডেট করো এবং `shipment_events` টেবিলে একটি ট্রান্সফার লগ ইনসার্ট করো।
2. `db::after_commit`-এ একটি `tracing::info!` লগ যোগ করো।
3. ভুল `to_hub` দিয়ে ফরেন-কি এরর ঘটিয়ে টেস্ট করো যে প্রথম আপডেটটিও রোলব্যাক হয়েছে।

## পরবর্তী ধাপ

- অফসেট ও কার্সর পেজিনেশন এবং ফুল-টেক্সট সার্চ শিখতে পড়ো: [Laravel Rust-এ পেজিনেশন ও ফুল-টেক্সট সার্চ](/laravel-rust/pagination-and-full-text-search-in-laravel-rust)
- টাইপড মডেল ও স্কোপ জানতে পড়ো: [Eloquent ডেভেলপারদের জন্য টাইপড মডেল](/laravel-rust/typed-models-for-eloquent-developers)

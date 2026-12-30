---
id: "query-builder-and-transactions-in-laravel-rust"
slug: "query-builder-and-transactions-in-laravel-rust"
locale: "en"
translation_key: "query-builder-and-transactions-in-laravel-rust"
title_bn: "Laravel Rust-এ Query Builder, Raw SQL ও ট্রানজেকশন: db::table, col() ও db::transaction"
title_en: "Query Builder, Raw SQL, and Transactions in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ db::table() কুয়েরি বিল্ডার, col() কন্ডিশন, chunk_by_id, db::query! ম্যাক্রো, db::transaction, ডেডলক রিট্রাই, after_commit ও মাল্টিপল কানেকশন শেখো।"
summary_en: "Learn db::table() query builder, col() filters, chunk_by_id streaming, parameterized db::query! raw SQL, db::transaction with deadlock retries, after_commit hooks, and multiple connections in Laravel Rust (v0.7.0)."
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

## What You Will Learn

- Writing model-free queries with `db::table("parcels")`, `col()` conditions, aggregates (`count`, `sum`, `avg`), JSON paths, and `chunk_by_id` streaming.
- Running safe parameterized raw SQL via `db::query!("SELECT ... WHERE id = {id}")`.
- Protecting financial COD settlements with `db::transaction`, `db::transaction_with_attempts`, `db::after_commit`, savepoints, and `db::using_connection`.
- Handling duplicate tracking codes cleanly with `db::is_unique_violation(&error)`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Query builder | `DB::table('parcels')->where('status', 'paid')->get()` | `db::table("parcels").filter(col("status").eq("paid")).get::<Row>().await?` |
| Combined conditions | `->where('a', 1)->where('b', '>', 5)` | `.filter(col("a").eq(1) & col("b").gt(5))` |
| Safe raw SQL | `DB::select('SELECT ... WHERE id = ?', [$id])` | `db::query!("SELECT ... WHERE id = {id}").select().await?` |
| Transactions | `DB::transaction(fn () => ..., 3)` | `db::transaction_with_attempts(3, async |tx| { ... }).await?` |
| After-commit work | `DB::afterCommit(fn () => ...)` | `db::after_commit(async move || { ... Ok(()) }).await` |
| Secondary connection | `DB::connection('reporting')->select(...)` | `db::connection("reporting")?` or `db::using_connection("...", async { ... })` |

## Transaction & After-Commit Flow

When settling a DeshCourier merchant's COD balance, decrementing the balance and inserting the payout record must happen atomically, while logging or side effects wait until commit succeeds.

```mermaid
flowchart TD
    A["db::transaction_with_attempts(3, async |tx| ...)"] --> B["1. Update Merchant balance (tx)"]
    B --> C["2. Insert CodSettlement row (tx)"]
    C --> D["3. Register db::after_commit() hook"]
    D --> E{"All queries succeeded?"}
    E -->|"Yes (Ok)"| F["COMMIT -> after_commit() runs"]
    E -->|"Deadlock Err"| G["Automatic retry (up to 3 attempts)"]
    E -->|"Other Err"| H["ROLLBACK -> after_commit() discarded"]
```

## When to Use Each Layer

| Tool | When to Use | When to Avoid |
|---|---|---|
| `#[model]` | Standard CRUD, eager-loaded relationships, policies, and domain workflows | Multi-table analytical aggregations |
| `db::table()` | Dynamic reports, `sum`/`avg` aggregates, `chunk_by_id` batch archiving, JSON filtering | Simple single-model CRUD where `Parcel::find()` is cleaner |
| `db::query!()` | PostgreSQL CTEs, window functions, or complex SQL that reads clearer raw | Building dynamic SQL via string concatenation |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Filtering, Aggregates, and `chunk_by_id` with `db::table()`

Decode rows directly into structs with `#[derive(db::FromRow)]` and stream large datasets in memory-safe chunks:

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

### Step 2: Safe `db::query!` and Handling Unique Violations

`db::query!` binds `{variable}` as a real SQL parameter rather than interpolating text. Catch duplicate tracking codes cleanly with `db::is_unique_violation(&error)`:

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

### Step 3: `db::transaction_with_attempts` and `db::after_commit`

Retry transient deadlocks automatically and defer side effects until the transaction commits:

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

### Step 4: Savepoints and Scoped Connections

Start nested savepoints with `transaction.begin().await?` on manual transactions, or scope queries to a reporting/tenant connection with `db::using_connection`:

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

## Production Gotchas & Debugging

- **Forgetting to pass `tx`:** Calling `db::query!(...)` without `tx` inside `db::transaction(async |tx| ...)` runs the statement outside the transaction and will not roll back on error.
- **Using `f64` for money:** Always store COD amounts with `laravel::numeric::Decimal` (or integer minor units `i64`).
- **No `RETURNING` on MySQL:** `insert_returning_id()` and `RETURNING` work on PostgreSQL, SQLite, and MariaDB, but not MySQL.
- **JSON type mismatch on SQLite:** `col("meta->weight").eq("3")` does not match `{"weight": 3}` on SQLite; bind numbers as numbers.

## Mini Challenge

Write `transfer_parcel_hub(parcel_id: i64, from_hub: i64, to_hub: i64)` for DeshCourier:
1. Inside `db::transaction`, update `hub_id` on `parcels` and insert a transfer row into `shipment_events`.
2. Register a `db::after_commit` hook that logs the transfer with `tracing::info!`.
3. Write a test passing an invalid `to_hub` to prove the `parcels` update rolls back cleanly.

## Next Steps

- Learn offset/cursor pagination and full-text search: [Pagination and Full-Text Search in Laravel Rust](/laravel-rust/pagination-and-full-text-search-in-laravel-rust)
- Review typed models and scopes: [Typed Models in Laravel Rust](/laravel-rust/typed-models-for-eloquent-developers)

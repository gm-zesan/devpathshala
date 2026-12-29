---
id: "typed-models-for-eloquent-developers"
slug: "typed-models-for-eloquent-developers"
locale: "en"
translation_key: "typed-models-for-eloquent-developers"
title_bn: "Laravel Rust-এ টাইপড মডেল: Eloquent-এর অভ্যাস কম্পাইল-টাইম সেফটিতে"
title_en: "Typed Models in Laravel Rust for Eloquent Developers"
summary_bn: "Eloquent-এর স্ট্রিং-ভিত্তিক কোয়েরি ও নীরব N+1 বাগ ছেড়ে Laravel Rust (v0.7.0)-এর #[model], টাইপড কলাম, create!/update! ম্যাক্রো, অ্যাটমিক ইনক্রিমেন্ট এবং বাধ্যতামূলক eager loading শেখো।"
summary_en: "Move beyond string-based queries and silent N+1 bugs in Eloquent by mastering Laravel Rust (v0.7.0) features like #[model], typed columns, create!/update! macros, atomic increments, and mandatory eager loading."
content_type: "guide"
track: "laravel-rust"
category: "models"
tags: ["models", "orm", "eloquent", "queries", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 9
prerequisites: ["rust-basics-for-laravel-developers", "routing-for-laravel-developers"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Models"
    url: "https://laravel.com/rust/docs/models"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Model Relationships"
    url: "https://laravel.com/rust/docs/model-relationships"
    kind: "official-docs"
  - label: "Laravel Rust Official Upgrade Guide (v0.4.0 - v0.6.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Typed Models in Laravel Rust for Eloquent Developers

When working with Eloquent, we often run into three common issues: typos in column names causing production SQL errors, forgetting `$fillable` leading to mass-assignment vulnerabilities, and accidental lazy loading resulting in N+1 query performance hits. The Laravel Rust `#[model]` ORM solves these problems through **compile-time safety and architectural design**.

## What You Will Learn

- Defining DeshCourier `Parcel` and `Merchant` models using `#[model]` and overriding conventions.
- Writing error-proof queries using typed columns like `Parcel::cod_amount.gt(500)`.
- Using `create!`, `update!`, atomic increments (`+=`), bulk updates, and ownership-safe `delete()`.
- Handling reserved field names, `#[default]`, `#[join_row]` pivot structs, and v0.4.0-v0.6.0 version notes.

## Quick Comparison (Eloquent vs. Laravel Rust `#[model]`)

| Feature | Laravel PHP (Eloquent) | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| Model Declaration | `class Parcel extends Model` | `#[model] pub struct Parcel { ... }` |
| Table Override | `protected $table = 'shipments';` | `#[model(table = "shipments")]` |
| Route Key (Slug) | `getRouteKeyName()` | `#[model(route_key = "tracking_code")]` |
| Filter Query | `Parcel::where('cod_amount', '>', 500)->get()` | `Parcel::query().filter(Parcel::cod_amount.gt(500)).get().await?` |
| Create Record | `Parcel::create([...])` | `create!(Parcel { tracking_code: "DC-101", merchant: &m }).await?` |
| Atomic Increment | `$parcel->increment('attempts')` | `update!(parcel { attempts += 1 }).await?` |
| Delete | `$parcel->delete()` | `parcel.delete().await?` (consumes the model!) |
| Lazy Loading | Enabled by default (N+1 risk) | **Strictly forbidden** (requires `.with(...)`) |

```php
// Laravel PHP (Eloquent)
$parcels = Parcel::with('merchant')
    ->where('cod_amount', '>', 1000)
    ->whereNull('delivered_at')
    ->latest('created_at')
    ->get();
```

```rust
// Laravel Rust (v0.7.0)
let parcels = Parcel::query()
    .with(Parcel::merchant)
    .filter(Parcel::cod_amount.gt(1000) & Parcel::delivered_at.is_null())
    .order_by(Parcel::created_at.desc())
    .get()
    .await?;
```

## Compile-Time Safety Pipeline

```mermaid
flowchart LR
    DEF["#[model] struct Parcel"] --> GEN["Auto-generated: Typed Columns + Clone/Debug/Serialize"]
    GEN --> QRY["Parcel::cod_amount.gt(1000)"]
    QRY -->|If wrong type like "1000" is passed| ERR["Compile Error (caught before production)"]
    QRY -->|Correct type| SQL["Parameterized SQL Query (Zero N+1)"]
```

## When to Use (and When to Avoid)

| Tool | Best For | Avoid When |
| --- | --- | --- |
| `#[model]` + `create!` / `update!` | 95% of CRUD, relationships, form handling, and atomic updates | Complex analytical CTEs or dynamic reporting SQL |
| Bulk `update!(Query { ... })` | Updating rows directly in SQL without loading them into memory | When model hooks or events must run for every individual row |
| `Parcel::destroy([1, 2, 3])` | Deleting by ID list where model hooks/events are required | Clearing millions of rows quickly (use `query().delete()` instead) |

## Step-by-Step Implementation: DeshCourier Model

### Step 1: Creating the `Parcel` Model and `Enum` Columns

`#[model]` automatically derives `Clone`, `Debug`, and `Serialize`, so you don't need to write them manually.

```rust
// src/models/parcel.rs
use laravel::model::{BelongsTo, model};
use laravel::prelude::Enum;
use laravel::time::Timestamp;

use crate::models::Merchant;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Enum)]
pub enum ParcelStatus {
    Pending,
    PickedUp,
    InTransit,
    Delivered,
    Returned,
}

#[model(route_key = "tracking_code")]
pub struct Parcel {
    pub id: i64,
    pub merchant_id: i64,
    pub tracking_code: String,
    pub recipient_phone: String,
    pub cod_amount: i64,
    #[default]
    pub delivery_attempts: i32,
    pub status: ParcelStatus,
    pub delivered_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub merchant: BelongsTo<Merchant>,
}
```

Note three important details here:
- `#[model(route_key = "tracking_code")]` ensures all routes automatically look up the `{parcel}` using the `tracking_code`.
- `#[default]` allows you to omit `delivery_attempts` during `create!`; the database default value (`0`) will be used.
- `delivered_at: Option<Timestamp>` indicates that the column is nullable.

### Step 2: Creating, Updating, and Atomic Increments

```rust
use laravel::model::{create, update};
use laravel::prelude::*;
use crate::models::{Merchant, Parcel, ParcelStatus};

pub async fn dispatch_parcel(merchant: &Merchant) -> laravel::Result<Parcel> {
    // 1. Create a new parcel (passing merchant: &merchant automatically sets merchant_id!)
    let mut parcel = create!(Parcel {
        tracking_code: "DC-2026-8841",
        recipient_phone: "01711000000",
        cod_amount: 1450,
        status: ParcelStatus::Pending,
        merchant: merchant,
    })
    .await?;

    // 2. Atomically increment attempts for a single parcel (SQL: delivery_attempts = delivery_attempts + 1)
    update!(parcel {
        status: ParcelStatus::InTransit,
        delivery_attempts += 1,
    })
    .await?;

    Ok(parcel)
}
```

To perform atomic updates on many rows at once (without loading them into memory):

```rust
// Increment counters for all undelivered parcels in a single query
update!(Parcel::query().filter(Parcel::delivered_at.is_null()) {
    delivery_attempts += 1,
})
.await?;
```

### Step 3: Deleting and Mandatory Eager Loading

```rust
// Single delete - consumes the parcel value
parcel.delete().await?;

// Delete multiple IDs (with hooks/events)
let count = Parcel::destroy([101, 102, 103]).await?;
```

To access a relationship, you must load it using `.with(Parcel::merchant)`. If you forget, the application will panic during the first development request, clearly telling you which `.with(...)` to add.

> [!NOTE]
> **Version Notes (v0.4.0 and v0.6.0 important changes):**
> - **Reserved Names (v0.4.0+):** The names `query`, `find`, `create`, `update`, `delete`, and **`load_where`** are reserved in `#[model]` structs. If you have a column with these names, rename the field and use `#[column("query")]`.
> - **ULID Primary Keys (v0.4.0+):** `laravel::str::Ulid` is now lowercase and created via `laravel::str::ulid()` (`Ulid::new()` no longer works).
> - **Table Name Pluralization (v0.6.0+):** `Feedback` -> `feedback`, `Medium` -> `media`, `Travel` -> `travel`. To keep old table names, use `#[model(table = "feedbacks")]`.

## Production Gotchas and Debugging

1. **Compiler conflict because a column is named `query` or `update`:**
   - **Reason:** The `#[model]` macro generates methods with those names.
   - **Solution:** Rename the field to `search_query` and add `#[column("query")]` above it. You don't need to change the database column.

2. **Panic at runtime when accessing `parcel.merchant`:**
   - **Reason:** Laravel Rust never performs lazy loading.
   - **Solution:** Add `.with(Parcel::merchant)` to your query, or use `load` on an existing model instance.

3. **Compile error when omitting fields in `create!`:**
   - **Reason:** The database has a default value, but you didn't add the `#[default]` attribute to the Rust model.
   - **Solution:** Add `#[default]` above that field.

## Try It Yourself

Write a `Hub` model for DeshCourier with `id: i64`, `code: String` (set as the route key), `name: String`, and `#[default] active_parcels: i32`. Then, write a query that finds all hubs with `active_parcels` greater than 0, sorted by `name`, and returns them.

<details>
<summary>View Solution Hint</summary>

```rust
#[model(route_key = "code")]
pub struct Hub {
    pub id: i64,
    pub code: String,
    pub name: String,
    #[default]
    pub active_parcels: i32,
}

let busy_hubs = Hub::query()
    .filter(Hub::active_parcels.gt(0))
    .order_by(Hub::name.asc())
    .get()
    .await?;
```

</details>

## Next Steps

After defining your models, learn about database schemas, forward-only migrations, and online indexing: [Migrations and the Database in Laravel Rust](/content/guide/migrations-and-the-database-in-laravel-rust.md).

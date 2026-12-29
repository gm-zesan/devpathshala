---
id: "relationships-in-laravel-rust"
slug: "relationships-in-laravel-rust"
locale: "en"
translation_key: "relationships-in-laravel-rust"
title_bn: "Laravel Rust-এ মডেল রিলেশনশিপ: টাইপড ফিল্ড, জিরো লেজি-লোডিং, with_where ও Join-Row মডেল"
title_en: "Model Relationships in Laravel Rust for Eloquent Developers"
summary_bn: "Eloquent ডেভেলপারদের জন্য Laravel Rust (v0.7.0)-এর HasMany, BelongsTo<Option<T>>, কঠোর ইগার লোডিং (with/load_where), has_where, latest_of_many, has_many_through এবং #[join_row] পিভট মডেল।"
summary_en: "A guide for Eloquent developers on Laravel Rust (v0.7.0) features: HasMany, BelongsTo<Option<T>>, strict eager loading (with/load_where), has_where, latest_of_many, has_many_through, and #[join_row] pivot models."
content_type: "guide"
track: "laravel-rust"
category: "models"
tags: ["models", "relationships", "eager-loading", "join-row", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 11
prerequisites: ["typed-models-for-eloquent-developers", "migrations-and-the-database-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Model Relationships"
    url: "https://laravel.com/rust/docs/model-relationships"
    kind: "official-docs"
  - label: "Laravel Rust Official Upgrade Guide (v0.4.0 - v0.7.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Model Relationships in Laravel Rust for Eloquent Developers

In Eloquent, relationships rely on magic methods, and forgetting a `with()` call often leads to silent N+1 queries that can crash your production database.

Laravel Rust (`v0.7.0`) takes a much stricter and more transparent approach: relationships are **typed fields** on your model (e.g., `HasMany<Parcel>`, `BelongsTo<Option<Rider>>`), and **lazy loading is completely forbidden**. If you want to load related data, you must explicitly call `.with(...)` or `.load(...)`.

## What You Will Learn

- Declaring `#[has_many]`, `#[belongs_to]`, `#[has_one]`, `#[has_one(latest_of_many)]`, and `#[has_many_through]`
- Using `Option<T>` for nullable relationships to avoid runtime errors
- Eager loading with `.with(...)`, nested `.with(...)`, `.with_where(...)`, `load`, and `load_where` (v0.4.0+)
- Using `has`, `has_where`, `doesnt_have`, `.exists()`, and `with_count` / `RelationAggregate<u64>` (v0.6.0+)
- Typed many-to-many pivot data using `#[join_row]` and methods like `attach`, `detach`, `sync`, and `toggle`

## Quick Comparison (Laravel PHP Eloquent vs. Laravel Rust)

| Feature | Laravel PHP (Eloquent) | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| Declare Relation | `public function parcels(): HasMany` | `#[has_many] pub parcels: HasMany<Parcel>` |
| Nullable BelongsTo | Can be `null` at runtime | `#[belongs_to] pub rider: BelongsTo<Option<Rider>>` |
| Lazy Loading | Enabled by default (N+1 risk) | **Forbidden**, always use `with` or `load` |
| Eager Load | `Parcel::with(['merchant', 'events'])->get()` | `Parcel::query().with((Parcel::merchant, Parcel::events)).get().await?` |
| Load on existing model | `$merchant->load('parcels')` | `merchant.load(Merchant::parcels).await?` / `load_where` |
| Relation Filter | `whereHas('parcels', ...)` | `.has_where(Merchant::parcels, Parcel::status.eq("in_transit"))` |
| Pivot Columns | `->withPivot('shift', 'assigned_at')` | `#[join_row(table = "hub_rider")]` + `BelongsToMany<Rider, HubAssignment>` |
| Latest Child | `hasOne(...)->latestOfMany()` | `#[has_one(latest_of_many)]` |

```php
// Laravel PHP - app/Models/Parcel.php
class Parcel extends Model
{
    public function merchant(): BelongsTo { return $this->belongsTo(Merchant::class); }
    public function rider(): BelongsTo { return $this->belongsTo(Rider::class); }
    public function events(): HasMany { return $this->hasMany(ShipmentEvent::class); }
    public function latestEvent(): HasOne { return $this->hasOne(ShipmentEvent::class)->latestOfMany(); }
}
```

```rust
// Laravel Rust (v0.7.0) - src/models/parcel.rs
use laravel::model::{BelongsTo, HasMany, HasOne, model};

use crate::models::{Merchant, Rider, ShipmentEvent};

#[model]
pub struct Parcel {
    pub id: i64,
    pub merchant_id: i64,
    pub rider_id: Option<i64>,
    pub tracking_code: String,
    pub status: String,

    #[belongs_to]
    pub merchant: BelongsTo<Merchant>,

    #[belongs_to]
    pub rider: BelongsTo<Option<Rider>>,

    #[has_many]
    pub events: HasMany<ShipmentEvent>,

    #[has_one(latest_of_many)]
    pub latest_event: HasOne<Option<ShipmentEvent>>,
}
```

## DeshCourier Relationship Graph and 2-Query Eager Loading

```mermaid
erDiagram
    MERCHANT ||--o{ PARCEL : "has_many"
    RIDER ||--o{ PARCEL : "belongs_to (Option)"
    PARCEL ||--o{ SHIPMENT_EVENT : "has_many + latest_of_many"
    HUB }o--o{ RIDER : "belongs_to_many (HubAssignment join_row)"
```

## When to Use (and When to Avoid)

| Strategy | When to use | When to avoid |
| --- | --- | --- |
| `.with(...)` Eager Loading | When you need related data for every record in a list (optimized to 2 queries) | When you only need a count or existence check (use `with_count` or `has` instead) |
| `merchant.parcels().filter(...)` | For pagination, filtering, or bulk deletion on a specific parent's children | Inside loops (this will cause N+1) |
| `#[has_one(latest_of_many)]` | To show the latest tracking event for a parcel | When you need the full event history |
| `#[join_row]` model | When the pivot table has extra columns like `shift` or `assigned_at` | Simple two-column pivots (use `BelongsToMany<Rider>` instead) |

## Step-by-Step Implementation

### 1. Eager Loading, Nested Loading, and Conditional Loading (`with`, `with_where`, `load_where`)

```rust
use crate::models::{Merchant, Parcel, ShipmentEvent};

// Eager load multiple relationships at once (using a tuple)
let parcels = Parcel::query()
    .with((Parcel::merchant, Parcel::rider, Parcel::latest_event))
    .get()
    .await?;

// Nested eager load: Merchant -> Parcel -> Tracking Event
let merchants = Merchant::query()
    .with(Merchant::parcels.with(Parcel::events))
    .get()
    .await?;

// Load only in_transit parcels
let active_merchants = Merchant::query()
    .with_where(Merchant::parcels, Parcel::status.eq("in_transit"))
    .get()
    .await?;
```

If you already have the model instance (e.g., from route model binding), use `load` or `load_where`:

```rust
merchant
    .load_where(Merchant::parcels, Parcel::status.eq("in_transit"))
    .await?;
```

### 2. Filtering by Related Rows (`has`, `has_where`, `exists`)

Find merchants who have at least one pending parcel, or those with no parcels at all, using SQL `EXISTS`:

```rust
let busy_merchants = Merchant::query()
    .has_where(Merchant::parcels, Parcel::status.eq("pending"))
    .get()
    .await?;

let inactive_merchants = Merchant::query()
    .doesnt_have(Merchant::parcels)
    .get()
    .await?;

// Composable Condition: Has parcels OR is an enterprise merchant
let priority = Merchant::query()
    .filter(Merchant::parcels.exists() | Merchant::is_enterprise.eq(true))
    .get()
    .await?;
```

### 3. Query Builder for a Parent's Relation

Calling a relationship as a method on a model returns a scoped `db::Builder` for that parent:

```rust
let pending = merchant
    .parcels()
    .filter(Parcel::status.eq("pending"))
    .order_by(Parcel::created_at.desc())
    .get()
    .await?;

let count = merchant.parcels().count().await?;
```

> [!TIP]
> Laravel Rust wraps every `filter` call in separate brackets. Therefore, `merchant.parcels().filter(Parcel::status.eq("pending") | Parcel::weight_grams.gt(5000))` will never leak parcels from other merchants.

### 4. `#[has_many_through]` for Hub to Parcels

Suppose a `Hub` has many `Rider`s, and each `Rider` has many `Parcel`s:

```rust
#[model]
pub struct Hub {
    pub id: i64,
    pub code: String,

    #[has_many]
    pub riders: HasMany<Rider>,

    #[has_many_through(Hub::riders, Rider::parcels)]
    pub parcels: HasManyThrough<Parcel>,
}
```

### 5. Many-to-Many and Typed `#[join_row]` Models

A rider can work at multiple hubs, and the `hub_rider` pivot table contains `shift` (e.g., `"morning"`, `"night"`) and `assigned_at`:

```rust
// src/models/hub_assignment.rs
use laravel::model::join_row;
use laravel::time::Timestamp;

#[join_row(table = "hub_rider")]
pub struct HubAssignment {
    pub shift: String,
    pub assigned_at: Timestamp,
}
```

On the model, provide `HubAssignment` as the second type parameter: `BelongsToMany<Rider, HubAssignment>`. Then manage the links:

```rust
// Attach, detach, sync, and toggle
hub.riders().attach(&rider).await?;
hub.riders().detach(&rider).await?;

let changes = hub.riders().sync([rider_1.id, rider_2.id]).await?;
if !changes.attached.is_empty() {
    // Send notification when a new rider is assigned
}

hub.riders().toggle([&rider_1, &rider_2]).await?;
```

> [!NOTE]
> **v0.4.0 and v0.6.0 Breaking Changes (Verified for v0.7.0):**
> 1. **v0.6.0:** `Merchant::parcels.count()` and `count_where` now return `laravel::model::RelationAggregate<u64>` instead of `laravel::model::RelationCount`. Update your function signatures if necessary.
> 2. **v0.4.0:** All `#[model]` structs now have the `load_where` method, and nested route binding (e.g., `/merchants/{merchant}/parcels/{parcel:tracking_code}`) requires a defined relationship between the two models.

## Production Gotchas and Debugging

1. **Forgetting `Option` in nullable relationships:** Accessing a `BelongsTo<Rider>` (without Option) on a parcel that doesn't have a rider assigned will trigger an error. Always use `BelongsTo<Option<Rider>>` and `HasOne<Option<T>>` for nullable foreign keys.
2. **Reading relations without loading:** Accessing `parcel.merchant` without eager loading will not execute SQL; it will throw an error immediately. Unloaded relations are also excluded from JSON serialization.
3. **Filter chains in many-to-many:** `hub.riders()` returns a `model::ManyToMany`. If you want to add `filter` or `order_by`, call `.query()` first: `hub.riders().query().filter(...).get().await?`.

> [!WARNING]
> In a `latest_of_many` relationship, `has_where(Parcel::latest_event, ...)` checks the condition only against that **single latest** event, not any previous ones. This makes it very easy to find "parcels whose current status is delivered."

## Try It Yourself

In **DeshCourier**, write a query that:
1. Fetches all active `Merchant`s whose latest tracking event (`latest_event`) is `"failed_delivery"`.
2. Eager loads only those failed parcels and their `rider` for each merchant.

**Hint:** Use `Merchant::query().has_where(Merchant::parcels, Parcel::latest_event.exists_where(ShipmentEvent::code.eq("failed_delivery"))).with(Merchant::parcels.with(Parcel::rider)).get().await?`.

## Next Steps

Now that you have mastered relationships, learn about user login, sessions, and API token security: [Authentication in Laravel Rust](/laravel-rust/authentication-in-laravel-rust).

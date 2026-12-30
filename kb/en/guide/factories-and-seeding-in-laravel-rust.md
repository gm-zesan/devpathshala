---
id: "factories-and-seeding-in-laravel-rust"
slug: "factories-and-seeding-in-laravel-rust"
locale: "en"
translation_key: "factories-and-seeding-in-laravel-rust"
title_bn: "Laravel Rust-এ মডেল ফ্যাক্টরি ও ডাটাবেস সিডিং: #[factory], স্টেট ও #[seeder]"
title_en: "Model Factories and Database Seeding in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[factory(Model)], Faker ডেটা, কাস্টম স্টেট, for_() রিলেশনশিপ, #[seeder(default)] ও আইডেমপোটেন্ট upsert সিডার লেখা শেখো।"
summary_en: "Learn #[factory(Model)], Faker data, custom factory states, for_() relationships, #[seeder(default)], and idempotent upsert seeders in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "database"
tags: ["factories", "seeding", "testing", "database", "faker", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["typed-models-for-eloquent-developers", "testing-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Model Factories"
    url: "https://laravel.com/rust/docs/factories"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Seeding"
    url: "https://laravel.com/rust/docs/seeding"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Schema Builder"
    url: "https://laravel.com/rust/docs/schema"
    kind: "official-docs"
---

## What You Will Learn

- Defining type-safe model factories next to your models with `#[factory(Model)]` and `Faker`.
- Composing reusable test fixtures with `.state()`, `.count(N)`, and `.for_(Parcel::merchant, &merchant)`.
- Writing `#[seeder]` and `#[seeder(default, without_events)]` functions in `database/seeders/` and making reference seeders idempotent with `Model::upsert`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Define factory | `database/factories/ParcelFactory.php` | `#[factory(Parcel)]` right alongside the model |
| Factory state | `public function delivered() { return $this->state(...); }` | `pub fn delivered(self) -> Self { self.state(|p, _| ...) }` |
| Parent relation | `Parcel::factory()->for($merchant)->count(3)->create()` | `Parcel::factory().count(3).for_(Parcel::merchant, &merchant).create().await?` |
| Define seeder | `DatabaseSeeder extends Seeder` | `#[seeder(default, without_events)] pub async fn database()` |
| Run seeders | `php artisan db:seed` | `laravel db:seed` |

## Factory & Seeding Workflow

```mermaid
flowchart LR
    A["#[factory(Parcel)] + Faker"] --> B["Custom states (.delivered(), .cod())"]
    B --> C["Used in #[laravel::test] feature tests"]
    B --> D["Used in #[seeder] for local dev data"]
    D --> E["laravel db:seed"]
```

## When to Use Each Tool

| Tool | When to Use | When to Avoid |
|---|---|---|
| `#[factory(Model)]` | Generating realistic test fixtures and local dev datasets | Inserting production reference tables (delivery zones, roles) |
| `#[seeder]` + `Model::upsert` | Idempotently populating roles, hubs, or zones | Non-idempotent `create!` seeders run repeatedly in production |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Writing `#[factory(Parcel)]` and Custom States

Note the trailing underscore on `for_` because `for` is a Rust keyword:

```rust
use laravel::model::{Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::Merchant;

#[model]
pub struct Parcel {
    pub id: i64,
    pub merchant_id: i64,
    pub tracking_code: String,
    pub status: String,
    pub cod_amount: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[factory(Parcel)]
pub struct ParcelFactory;

impl ParcelFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Parcel> {
        create!(Parcel {
            merchant: Merchant::factory(),
            tracking_code: format!("DC-{}", fake.unique().number(100_000..999_999)),
            status: "pending",
            cod_amount: 1_250,
        })
    }

    pub fn delivered(self) -> Self {
        self.state(|parcel, _| parcel.status("delivered"))
    }

    pub fn cod(self, amount: i64) -> Self {
        self.state(move |parcel, _| parcel.cod_amount(amount))
    }
}
```

Create related parcels cleanly in tests:

```rust
let merchant = Merchant::factory().create().await?;

let parcels = Parcel::factory()
    .delivered()
    .cod(2_500)
    .count(3)
    .for_(Parcel::merchant, &merchant)
    .create()
    .await?;
```

### Step 2: Idempotent Seeders with `#[seeder]` and `Model::upsert`

Use `upsert` so running `laravel db:seed` multiple times never throws unique-key errors:

```rust
// database/seeders/zones.rs
use laravel::db::seeder;
use laravel::model::row;

use crate::models::DeliveryZone;

#[seeder]
pub async fn zones() -> laravel::Result<()> {
    let items = ["dhaka-metro", "dhaka-suburb", "chattogram", "sylhet"]
        .map(|code| row!(DeliveryZone { code }));

    DeliveryZone::upsert(items, [DeliveryZone::code], [DeliveryZone::code]).await?;
    Ok(())
}
```

Make sure `#[path = "../database/seeders/mod.rs"] pub mod seeders;` is declared in `src/lib.rs` so `laravel db:seed` discovers your seeders.

## Production Gotchas & Debugging

- **Forgetting to re-export the factory:** Export both `pub use parcel::{Parcel, ParcelFactory};` in `src/models/mod.rs`.
- **Triggering side effects during seeding:** Add `without_events` on `#[seeder(default, without_events)]` so welcome emails and listeners do not fire while seeding.
- **Hardcoding ID `1` in tests:** Always assert against `parcel.id` returned by the factory.

## Mini Challenge

Build a `RiderFactory` for DeshCourier with `on_duty()` and `assigned_to(&hub)` states, plus a `#[seeder]` that seeds 5 riders per hub.

## Next Steps

- Learn Redis commands, pipelines, and Lua scripts: [Redis in Laravel Rust](/laravel-rust/redis-in-laravel-rust)
- Quick tip on factory IDs: [Assert against factory model IDs instead of hard-coded 1](/laravel-rust/tip-ids-keep-climbing)

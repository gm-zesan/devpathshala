---
id: "pagination-and-full-text-search-in-laravel-rust"
slug: "pagination-and-full-text-search-in-laravel-rust"
locale: "en"
translation_key: "pagination-and-full-text-search-in-laravel-rust"
title_bn: "Laravel Rust-এ পেজিনেশন ও ফুল-টেক্সট সার্চ: Paginator, Cursor ও #[model(searchable)]"
title_en: "Pagination and Full-Text Search in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ paginate(), simple_paginate(), cursor_paginate(), Inertia ফিল্টার অ্যাপেন্ডিং এবং #[model(searchable)] ও Meilisearch/Typesense/Postgres সার্চ শেখো।"
summary_en: "Learn paginate(), simple_paginate(), cursor_paginate(), Inertia filter appending, and #[model(searchable)] full-text search with Meilisearch/Typesense/Database in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "models"
tags: ["pagination", "cursor-pagination", "search", "meilisearch", "typesense", "models", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["typed-models-for-eloquent-developers", "query-builder-and-transactions-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Pagination"
    url: "https://laravel.com/rust/docs/pagination"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Search"
    url: "https://laravel.com/rust/docs/search"
    kind: "official-docs"
---

## What You Will Learn

- Paginating models and query builders with `paginate(15)`, `simple_paginate(15)`, and `cursor_paginate(15)`.
- Transforming items with `.map()` and preserving filter query params via `.with_query_string()` and `.appends(&filters)`.
- Adding Scout-style full-text search with `#[model(searchable)]`, `#[search(full_text)]`, and `#[search(filterable, sortable)]`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Offset pagination | `Parcel::latest()->paginate(15)->withQueryString()` | `Parcel::query().order_by(Parcel::id.desc()).paginate(15).await?.with_query_string()` |
| Cursor pagination | `Parcel::orderBy('id')->cursorPaginate(15)` | `Parcel::query().order_by(Parcel::id.desc()).cursor_paginate(15).await?` |
| Transform items | `->through(fn ($p) => ...)` | `.map(|p| ParcelSummary { ... })` |
| Searchable model | `use Searchable;` (Laravel Scout package) | `#[model(searchable)]` + `impl Searchable for Parcel {}` (built-in) |
| Filtered search | `Parcel::search($q)->where('status', 'delivered')->get()` | `Parcel::search(q).filter(Parcel::status.eq("delivered")).get().await?` |

## Offset vs Cursor Pagination & Search Architecture

```mermaid
flowchart TD
    A["Merchant Parcel Listing"] --> B{"Need numbered pages and total count?"}
    B -->|"Yes (admin table)"| C["paginate(15) -> COUNT(*) + OFFSET"]
    B -->|"No (infinite scroll / huge table)"| D["cursor_paginate(15) -> WHERE (created_at, id) #lt; (?, ?)"]
    A --> E{"Keyword + typo-tolerant search?"}
    E -->|"Yes"| F["#[model(searchable)] -> Meilisearch / Typesense / DB"]
```

## When to Use Each Option

| Option | When to Use | When to Avoid |
|---|---|---|
| `paginate(N)` | Merchant dashboard tables showing page numbers and totals | Deep pages on multi-million-row tables (large `OFFSET` degrades) |
| `cursor_paginate(N)` | Shipment event timelines and mobile infinite scroll | UIs requiring random jumps to page 12 |
| `#[model(searchable)]` | Fast typo-tolerant search across names, phones, and addresses | Exact `tracking_code` lookups (a B-tree index is simpler) |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: `paginate()` with Inertia Filters and `.map()`

```rust
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::models::Parcel;

#[laravel::query]
#[derive(Serialize)]
pub struct ParcelListFilters {
    #[validate(max_length(100))]
    pub search: Option<String>,
}

#[derive(Serialize)]
pub struct ParcelRow {
    pub id: i64,
    pub tracking_code: String,
    pub recipient_name: String,
}

pub async fn index(Query(filters): Query<ParcelListFilters>) -> laravel::Result<Page> {
    let parcels = Parcel::query()
        .filter(Parcel::recipient_name.contains_if_some(&filters.search))
        .order_by(Parcel::created_at.desc())
        .order_by(Parcel::id.desc())
        .paginate(15)
        .await?
        .appends(&filters)
        .map(|p| ParcelRow {
            id: p.id,
            tracking_code: p.tracking_code,
            recipient_name: p.recipient_name,
        });

    Ok(inertia::render("Parcels/Index", props! { parcels }))
}
```

### Step 2: Constant-Time `cursor_paginate()` on Large Tables

Always include a unique tie-breaker column (`id`) in the sort order for cursor pagination:

```rust
use laravel::pagination::CursorPaginator;
use laravel::prelude::*;

use crate::models::ShipmentEvent;

pub async fn timeline() -> laravel::Result<Json<CursorPaginator<ShipmentEvent>>> {
    let events = ShipmentEvent::query()
        .order_by(ShipmentEvent::created_at.desc())
        .order_by(ShipmentEvent::id.desc())
        .cursor_paginate(25)
        .await?;

    Ok(Json(events))
}
```

### Step 3: Full-Text Search with `#[model(searchable)]`

Enable the `search` Cargo feature and annotate searchable, filterable, and sortable columns:

```rust
use laravel::model::model;
use laravel::search::Searchable;
use laravel::time::Timestamp;

#[model(searchable)]
pub struct Parcel {
    pub id: i64,
    #[search]
    pub tracking_code: String,
    #[search(full_text)]
    pub recipient_address: String,
    #[search(filterable)]
    pub delivered: bool,
    #[search(filterable, sortable)]
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl Searchable for Parcel {}

pub async fn search_parcels(terms: &str) -> laravel::Result<Vec<Parcel>> {
    Parcel::search(terms)
        .filter(Parcel::delivered.eq(false))
        .limit(20)
        .get()
        .await
}
```

## Production Gotchas & Debugging

- **Missing tie-breaker in `cursor_paginate()`:** Sorting only by `created_at` can skip or duplicate rows sharing a timestamp. Always add `.order_by(id.desc())`.
- **Null filters on Typesense (v0.7.0):** Typesense rejects `null` filters with an error. Index a boolean field such as `has_rider` instead.
- **Forgetting feature/driver config:** Make sure `features = ["search"]` is enabled in `Cargo.toml` and `SEARCH_ENGINE` is configured in `.env`.

## Mini Challenge

Add `#[model(searchable)]` to DeshCourier's `Merchant` model with `#[search(full_text)]` on `shop_name` and `#[search(filterable)]` on `active`, then build `GET /admin/merchants?q=...` returning active matches.

## Next Steps

- Seed realistic test data with factories and seeders: [Factories and Database Seeding in Laravel Rust](/laravel-rust/factories-and-seeding-in-laravel-rust)
- Use Redis commands, pipelines, and Lua scripts: [Redis in Laravel Rust](/laravel-rust/redis-in-laravel-rust)

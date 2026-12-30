---
id: "pagination-and-full-text-search-in-laravel-rust"
slug: "pagination-and-full-text-search-in-laravel-rust"
locale: "bn"
translation_key: "pagination-and-full-text-search-in-laravel-rust"
title_bn: "Laravel Rust-এ পেজিনেশন ও ফুল-টেক্সট সার্চ: Paginator, Cursor ও #[model(searchable)]"
title_en: "Pagination and Full-Text Search in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ paginate(), simple_paginate(), cursor_paginate(), Inertia ফিল্টার অ্যাপেন্ডিং এবং #[model(searchable)] ও Meilisearch/Typesense/Postgres সার্চ শেখো।"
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

## কী শিখবে

- `paginate(15)`, `simple_paginate(15)` এবং `cursor_paginate(15)` দিয়ে মডেল ও কোয়েরি বিল্ডারে দ্রুত পেজিনেশন করা।
- `.map()`, `.with_query_string()`, `.appends(&filters)` দিয়ে Inertia ও JSON API রেসপন্সে ক্লিন পেজিনেটেড ডেটা পাঠানো।
- `#[model(searchable)]`, `#[search(full_text)]` ও `#[search(filterable, sortable)]` দিয়ে Laravel Scout-ধাঁচের ফুল-টেক্সট সার্চ ইমপ্লিমেন্ট করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| অফসেট পেজিনেশন | `Parcel::latest()->paginate(15)->withQueryString()` | `Parcel::query().order_by(Parcel::id.desc()).paginate(15).await?.with_query_string()` |
| কার্সর পেজিনেশন | `Parcel::orderBy('id')->cursorPaginate(15)` | `Parcel::query().order_by(Parcel::id.desc()).cursor_paginate(15).await?` |
| আইটেম ট্রান্সফর্ম | `->through(fn ($p) => ...)` | `.map(|p| ParcelSummary { ... })` |
| মডেল সার্চেবল | `use Searchable;` (Laravel Scout প্যাকেজ) | `#[model(searchable)]` + `impl Searchable for Parcel {}` (বিল্ট-ইন) |
| সার্চ ও ফিল্টার | `Parcel::search($q)->where('status', 'delivered')->get()` | `Parcel::search(q).filter(Parcel::status.eq("delivered")).get().await?` |

## অফসেট বনাম কার্সর পেজিনেশন ও সার্চ আর্কিটেকচার

```mermaid
flowchart TD
    A["মার্চেন্ট পার্সেল লিস্টিং"] --> B{"টোটাল পেজ নম্বর দরকার?"}
    B -->|"হ্যাঁ (অ্যাডমিন টেবিল)"| C["paginate(15) -> COUNT(*) + OFFSET"]
    B -->|"না (ইনফিনিট স্ক্রল / বড় টেবিল)"| D["cursor_paginate(15) -> WHERE (created_at, id) #lt; (?, ?)"]
    A --> E{"কিওয়ার্ড + টাইপো-টলারেন্ট সার্চ?"}
    E -->|"হ্যাঁ"| F["#[model(searchable)] -> Meilisearch / Typesense / DB"]
```

## কখন ব্যবহার করবে, কখন করবে না

| অপশন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `paginate(N)` | মার্চেন্ট প্যানেলের টেবিল যেখানে পেজ ১, ২, ৩ ও মোট সংখ্যা দেখাতে হয় | লক্ষ লক্ষ রো-র শেষ পেজে যাওয়ার জন্য (বড় `OFFSET` ধীর হয়) |
| `cursor_paginate(N)` | DeshCourier শিপমেন্ট ইভেন্ট টাইমলাইন বা মোবাইল অ্যাপের ইনফিনিট স্ক্রল | যখন ইউজারকে সরাসরি পেজ ১২-তে লাফিয়ে যেতে দিতে হবে |
| `#[model(searchable)]` | পার্সেলের নাম, ফোন ও ঠিকানার ওপর দ্রুত ফুল-টেক্সট ও টাইপো-সহনশীল সার্চ | সহজ `tracking_code`-এর এক্স্যাক্ট ম্যাচের জন্য (ওখানে সাধারণ DB ইনডেক্স যথেষ্ট) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: Inertia ফিল্টারসহ `paginate()` ও `.map()`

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

### ধাপ ২: বড় টেবিলে `cursor_paginate()`

`cursor_paginate` `OFFSET` এড়িয়ে `WHERE (created_at, id) < (?, ?)` চালায়, ফলে ১০,০০০তম পেজও প্রথম পেজের মতোই দ্রুত থাকে। মনে রাখবে, কার্সর পেজিনেশনে অবশ্যই একটি ইউনিক টাই-ব্রেকার কলাম (`id`) অর্ডারিংয়ে রাখতে হয়:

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

### ধাপ ৩: `#[model(searchable)]` দিয়ে ফুল-টেক্সট সার্চ

`Cargo.toml`-এ `features = ["search"]` চালু করে মডেলে `#[model(searchable)]` বসাও:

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

## প্রোডাকশন গটচা ও ডিবাগিং

- **`cursor_paginate()`-এ ইউনিক কলাম বাদ পড়া:** শুধু `order_by(created_at.desc())` দিলে একই সেকেন্ডে তৈরি দুটি পার্সেল ডুপ্লিকেট বা স্কিপ হতে পারে। সবসময় `.order_by(id.desc())` যোগ করো।
- **Typesense-এ `null` ফিল্টার (v0.7.0):** Typesense `null` দিয়ে ফিল্টার সাপোর্ট করে না এবং v0.7.0-এ এটি এরর দেয়। `is_null`-এর বদলে বুলিয়ান ফিল্ড (যেমন `has_rider: bool`) ইনডেক্স করে ফিল্টার করো।
- **সার্চ ড্রাইভার ছাড়া প্রোডাকশন:** `Cargo.toml`-এ `search` ফিচার ও `.env`-এ `SEARCH_ENGINE=meilisearch` (বা `typesense` / `database`) সেট করা আছে কিনা নিশ্চিত করো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর `Merchant` মডেলে `#[model(searchable)]` যোগ করে `shop_name`-কে `#[search(full_text)]` ও `active`-কে `#[search(filterable)]` করো, এবং `GET /admin/merchants?q=...` হ্যান্ডলারে অ্যাক্টিভ মার্চেন্টদের সার্চ করে ফেরত দাও।

## পরবর্তী ধাপ

- টেস্ট ও লোকাল ডেভেলপমেন্টের জন্য ফ্যাক্টরি ও সিডিং শিখতে পড়ো: [Laravel Rust-এ ফ্যাক্টরি ও সিডিং](/laravel-rust/factories-and-seeding-in-laravel-rust)
- Redis কমান্ড ও পাইপলাইন জানতে পড়ো: [Laravel Rust-এ Redis](/laravel-rust/redis-in-laravel-rust)

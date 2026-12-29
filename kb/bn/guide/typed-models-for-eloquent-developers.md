---
id: "typed-models-for-eloquent-developers"
slug: "typed-models-for-eloquent-developers"
locale: "bn"
translation_key: "typed-models-for-eloquent-developers"
title_bn: "Laravel Rust-এ টাইপড মডেল: Eloquent-এর অভ্যাস কম্পাইল-টাইম সেফটিতে"
title_en: "Typed Models in Laravel Rust for Eloquent Developers"
summary_bn: "Eloquent-এর স্ট্রিং-ভিত্তিক কোয়েরি ও নীরব N+1 বাগ ছেড়ে Laravel Rust (v0.7.0)-এর #[model], টাইপড কলাম, create!/update! ম্যাক্রো, অ্যাটমিক ইনক্রিমেন্ট এবং বাধ্যতামূলক eager loading শেখো।"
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

# Laravel Rust-এ টাইপড মডেল: Eloquent-এর অভ্যাস কম্পাইল-টাইম সেফটিতে

Eloquent ব্যবহার করতে গিয়ে আমরা প্রায়ই তিনটি সমস্যায় পড়ি: কলামের নামে বানান ভুল করলে প্রোডাকশনে SQL এরর, `$fillable` ভুলে গেলে mass-assignment ঝামেলা, আর অজান্তে lazy loading হয়ে N+1 কোয়েরি। Laravel Rust-এর `#[model]` ORM এই তিনটি সমস্যাই **কম্পাইল-টাইম ও আর্কিটেকচারাল ডিজাইনে** সমাধান করে দেয়।

## কী শিখবে

- `#[model]` দিয়ে DeshCourier-এর `Parcel` ও `Merchant` মডেল লেখা এবং কনভেনশন ওভাররাইড করা
- `Parcel::cod_amount.gt(500)` এর মতো টাইপড কলাম দিয়ে ভুল-প্রুফ কোয়েরি লেখা
- `create!`, `update!`, অ্যাটমিক ইনক্রিমেন্ট (`+=`), বাল্ক আপডেট এবং `delete()`-এর ওনারশিপ সেফটি
- রিজার্ভড ফিল্ড নাম, `#[default]`, `#[join_row]` পিভট স্ট্রাক্ট এবং v0.4.0-v0.6.0 ভার্সন নোট

## সহজ তুলনা (Eloquent বনাম Laravel Rust `#[model]`)

| কাজ | Laravel PHP (Eloquent) | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| মডেল ঘোষণা | `class Parcel extends Model` | `#[model] pub struct Parcel { ... }` |
| টেবিল ওভাররাইড | `protected $table = 'shipments';` | `#[model(table = "shipments")]` |
| রুট কী (স্লাগ) | `getRouteKeyName()` | `#[model(route_key = "tracking_code")]` |
| ফিল্টার কোয়েরি | `Parcel::where('cod_amount', '>', 500)->get()` | `Parcel::query().filter(Parcel::cod_amount.gt(500)).get().await?` |
| রেকর্ড তৈরি | `Parcel::create([...])` | `create!(Parcel { tracking_code: "DC-101", merchant: &m }).await?` |
| অ্যাটমিক ইনক্রিমেন্ট | `$parcel->increment('attempts')` | `update!(parcel { attempts += 1 }).await?` |
| ডিলিট | `$parcel->delete()` | `parcel.delete().await?` (মডেল consume করে!) |
| Lazy Loading | ডিফল্ট চালু (N+1 ঝুঁকি) | **সম্পূর্ণ নিষিদ্ধ** (`.with(...)` বাধ্যতামূলক) |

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

## কম্পাইল-টাইম সেফটি পাইপলাইন

```mermaid
flowchart LR
    DEF["#[model] struct Parcel"] --> GEN["অটো-জেনারেটেড: Typed Columns + Clone/Debug/Serialize"]
    GEN --> QRY["Parcel::cod_amount.gt(1000)"]
    QRY -->|ভুল টাইপ যেমন "1000" দিলে| ERR["Compile Error (প্রোডাকশনে যাওয়ার আগেই ধরা পড়ে)"]
    QRY -->|সঠিক টাইপ| SQL["Parameterized SQL Query (Zero N+1)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `#[model]` + `create!` / `update!` | ৯৫% CRUD, রিলেশনশিপ, ফর্ম হ্যান্ডলিং ও অ্যাটমিক আপডেট | জটিল অ্যানালিটিক্যাল CTE বা ডাইনামিক রিপোর্টিং SQL |
| বাল্ক `update!(Query { ... })` | হাজারো রো লোড না করে সরাসরি SQL-এ আপডেট করতে | যখন প্রতিটি রো-তে মডেল হুক বা ইভেন্ট চালানো জরুরি |
| `Parcel::destroy([1, 2, 3])` | আইডি লিস্ট ডিলিট করতে, যেখানে মডেল হুক/ইভেন্ট রান হওয়া দরকার | লাখো রো দ্রুত পরিষ্কার করতে (তখন `query().delete()`) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন: DeshCourier মডেল

### ধাপ ১: `Parcel` মডেল ও `Enum` কলাম তৈরি

`#[model]` নিজেই `Clone`, `Debug` ও `Serialize` ডিরাইভ করে দেয়, তাই আলাদা করে লিখতে হয় না।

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

এখানে তিনটি গুরুত্বপূর্ণ বিষয় খেয়াল করো:
- `#[model(route_key = "tracking_code")]` দেওয়ায় সব রাউটে `{parcel}` অটোমেটিক `tracking_code` দিয়ে খুঁজবে।
- `#[default]` থাকায় `create!`-এ `delivery_attempts` না দিলেও চলবে, ডেটাবেস ডিফল্ট ভ্যালু (`0`) বসিয়ে রিটার্ন করবে।
- `delivered_at: Option<Timestamp>` মানে কলামটি nullable।

### ধাপ ২: রেকর্ড তৈরি, আপডেট ও অ্যাটমিক ইনক্রিমেন্ট

```rust
use laravel::model::{create, update};
use laravel::prelude::*;
use crate::models::{Merchant, Parcel, ParcelStatus};

pub async fn dispatch_parcel(merchant: &Merchant) -> laravel::Result<Parcel> {
    // ১. নতুন পার্সেল তৈরি (merchant: &merchant দিলে merchant_id অটো বসে!)
    let mut parcel = create!(Parcel {
        tracking_code: "DC-2026-8841",
        recipient_phone: "01711000000",
        cod_amount: 1450,
        status: ParcelStatus::Pending,
        merchant: merchant,
    })
    .await?;

    // ২. একক পার্সেলের চেষ্টা সংখ্যা অ্যাটমিকভাবে বাড়ানো (SQL: delivery_attempts = delivery_attempts + 1)
    update!(parcel {
        status: ParcelStatus::InTransit,
        delivery_attempts += 1,
    })
    .await?;

    Ok(parcel)
}
```

একসাথে অনেক রো-তে অ্যাটমিক আপডেট করতে (একটিও রো মেমোরিতে লোড না করে):

```rust
// ডেলিভারি হয়নি এমন সব পার্সেলের ফ্ল্যাগ বা কাউন্টার এক কোয়েরিতে বাড়ানো
update!(Parcel::query().filter(Parcel::delivered_at.is_null()) {
    delivery_attempts += 1,
})
.await?;
```

### ধাপ ৩: ডিলিট ও বাধ্যতামূলক Eager Loading

```rust
// একক ডিলিট - parcel-কে ভ্যালু হিসেবে consume করে
parcel.delete().await?;

// অনেকগুলো আইডি ডিলিট (হুক/ইভেন্টসহ)
let count = Parcel::destroy([101, 102, 103]).await?;
```

কোনো রিলেশনশিপ পড়তে হলে অবশ্যই `.with(Parcel::merchant)` দিয়ে আগে লোড করতে হবে। না করলে ডেভেলপমেন্টের প্রথম রিকোয়েস্টেই প্যানিক করে স্পষ্ট বলে দেবে কোন `.with(...)` যোগ করতে হবে।

> [!NOTE]
> **ভার্সন নোট (v0.4.0 ও v0.6.0 গুরুত্বপূর্ণ পরিবর্তন):**
> - **রিজার্ভড নাম (v0.4.0+):** `#[model]` স্ট্রাক্টে `query`, `find`, `create`, `update`, `delete` এবং **`load_where`** নামগুলো রিজার্ভড। টেবিলে এই নামে কলাম থাকলে ফিল্ড রিনেম করে `#[column("query")]` দাও।
> - **ULID প্রাইমারি কী (v0.4.0+):** `laravel::str::Ulid` এখন lowercase এবং `laravel::str::ulid()` দিয়ে তৈরি হয় (`Ulid::new()` আর কাজ করে না)।
> - **টেবিল নামের Pluralization (v0.6.0+):** `Feedback` -> `feedback`, `Medium` -> `media`, `Travel` -> `travel` হয়েছে। পুরনো টেবিল নাম ধরে রাখতে `#[model(table = "feedbacks")]` লেখো।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **কলামের নাম `query` বা `update` হওয়ায় কম্পাইলার কনফ্লিক্ট দিচ্ছে:**
   - **কারণ:** `#[model]` ম্যাক্রো ওই নামগুলোতে মেথড জেনারেট করে।
   - **সমাধান:** ফিল্ডের নাম `search_query` দিয়ে ওপরে `#[column("query")]` বসাও। ডেটাবেস কলাম বদলাতে হবে না।

2. **`parcel.merchant` অ্যাক্সেস করতে গিয়ে রানটাইমে প্যানিক:**
   - **কারণ:** Laravel Rust কখনো lazy loading করে না।
   - **সমাধান:** কোয়েরিতে `.with(Parcel::merchant)` যোগ করো, অথবা আগে থেকে থাকা মডেলে `load` ব্যবহার করো।

3. **`create!`-এ অপ্রয়োজনীয় ফিল্ড না দিলে কম্পাইল এরর:**
   - **কারণ:** ডেটাবেসে ডিফল্ট ভ্যালু আছে কিন্তু Rust মডেলে `#[default]` অ্যাট্রিবিউট দাওনি।
   - **সমাধান:** সেই ফিল্ডের ওপরে `#[default]` যোগ করো।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য একটি `Hub` মডেল লেখো যেখানে `id: i64`, `code: String` (রুট কী হবে `code`), `name: String`, `#[default] active_parcels: i32` থাকবে। এরপর এমন একটি কোয়েরি লেখো যা `active_parcels` ০-এর বেশি সব হাব খুঁজে `name` অনুযায়ী সাজিয়ে রিটার্ন করবে।

<details>
<summary>সমাধানের হিন্ট দেখো</summary>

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

## পরবর্তী ধাপ

মডেল তৈরির পর এবার চলো ডেটাবেস স্কিমা, ফরওয়ার্ড-অনলি মাইগ্রেশন এবং অনলাইন ইনডেক্সিং শিখি: [Laravel Rust-এ মাইগ্রেশন ও ডেটাবেস](/content/guide/migrations-and-the-database-in-laravel-rust.md)।

---
id: "relationships-in-laravel-rust"
slug: "relationships-in-laravel-rust"
locale: "bn"
translation_key: "relationships-in-laravel-rust"
title_bn: "Laravel Rust-এ মডেল রিলেশনশিপ: টাইপড ফিল্ড, জিরো লেজি-লোডিং, with_where ও Join-Row মডেল"
title_en: "Model Relationships in Laravel Rust for Eloquent Developers"
summary_bn: "Eloquent ডেভেলপারদের জন্য Laravel Rust (v0.7.0)-এর HasMany, BelongsTo<Option<T>>, কঠোর ইগার লোডিং (with/load_where), has_where, latest_of_many, has_many_through এবং #[join_row] পিভট মডেল।"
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

# Laravel Rust-এ মডেল রিলেশনশিপ: টাইপড ফিল্ড, জিরো লেজি-লোডিং, with_where ও Join-Row মডেল

Eloquent-এ রিলেশনশিপ কাজ করে ম্যাজিক মেথডের মাধ্যমে, আর ভুলে `with()` বাদ পড়লে লুপের ভেতর চুপিচুপি N+1 কোয়েরি চলে প্রোডাকশন ডেটাবেস ধসিয়ে দেয়।

Laravel Rust (`v0.7.0`) এই জায়গায় দারুণ কড়া এবং পরিষ্কার: রিলেশনশিপ হলো মডেলেরই **টাইপড ফিল্ড** (`HasMany<Parcel>`, `BelongsTo<Option<Rider>>`), আর **লেজি লোডিং সম্পূর্ণ নিষিদ্ধ**। লোড করতে চাইলে তোমাকে ইচ্ছাকৃতভাবে `.with(...)` বা `.load(...)` কল করতেই হবে।

## কী শিখবে

- `#[has_many]`, `#[belongs_to]`, `#[has_one]`, `#[has_one(latest_of_many)]` এবং `#[has_many_through]` ডিক্লেয়ার করা
- নালএবল রিলেশনশিপে `Option<T>` ব্যবহার করে রানটাইম এরর এড়ানো
- `.with(...)`, নেস্টেড `.with(...)`, `.with_where(...)`, `load` ও `load_where` (v0.4.0+) দিয়ে ইগার লোডিং
- `has`, `has_where`, `doesnt_have`, `.exists()` এবং `with_count` / `RelationAggregate<u64>` (v0.6.0+)
- `#[join_row]` দিয়ে টাইপড মেনি-টু-মেনি পিভট ডেটা এবং `attach`, `detach`, `sync`, `toggle`

## সহজ তুলনা (Laravel PHP Eloquent বনাম Laravel Rust)

| কাজ | Laravel PHP (Eloquent) | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| রিলেশন ডিক্লেয়ার | `public function parcels(): HasMany` | `#[has_many] pub parcels: HasMany<Parcel>` |
| নালএবল BelongsTo | রানটাইমে `null` হতে পারে | `#[belongs_to] pub rider: BelongsTo<Option<Rider>>` |
| লেজি লোডিং | ডিফল্টে চালু (N+1 ঝুঁকি) | **সম্পূর্ণ নিষিদ্ধ**, সবসময় `with` বা `load` |
| ইগার লোড | `Parcel::with(['merchant', 'events'])->get()` | `Parcel::query().with((Parcel::merchant, Parcel::events)).get().await?` |
| বিদ্যমান মডেলে লোড | `$merchant->load('parcels')` | `merchant.load(Merchant::parcels).await?` / `load_where` |
| রিলেটেড ফিল্টার | `whereHas('parcels', ...)` | `.has_where(Merchant::parcels, Parcel::status.eq("in_transit"))` |
| পিভট কলাম | `->withPivot('shift', 'assigned_at')` | `#[join_row(table = "hub_rider")]` + `BelongsToMany<Rider, HubAssignment>` |
| সর্বশেষ একটি চাইল্ড | `hasOne(...)->latestOfMany()` | `#[has_one(latest_of_many)]` |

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

## DeshCourier রিলেশনশিপ গ্রাফ ও ২-কোয়েরি ইগার লোডিং

```mermaid
erDiagram
    MERCHANT ||--o{ PARCEL : "has_many"
    RIDER ||--o{ PARCEL : "belongs_to (Option)"
    PARCEL ||--o{ SHIPMENT_EVENT : "has_many + latest_of_many"
    HUB }o--o{ RIDER : "belongs_to_many (HubAssignment join_row)"
```

## কখন ব্যবহার করবে, কখন করবে না

| কৌশল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `.with(...)` ইগার লোডিং | যখন লিস্টে প্রতিটি রেকর্ডের সাথে রিলেটেড ডেটা দেখাতে হবে (২টি কোয়েরিতেই শেষ) | যখন শুধু সংখ্যা বা অস্তিত্ব দরকার (তখন `with_count` বা `has` ব্যবহার করো) |
| `merchant.parcels().filter(...)` | যখন একটা নির্দিষ্ট প্যারেন্টের চাইল্ডগুলোতে পেজিনেশন, ফিল্টার বা বাল্ক ডিলিট করবে | লুপের ভেতরে বারবার কল করতে (এতে N+1 তৈরি হবে) |
| `#[has_one(latest_of_many)]` | পার্সেলের সর্বশেষ ট্র্যাকিং ইভেন্ট দেখাতে | যখন সম্পূর্ণ ইভেন্ট হিস্ট্রি দরকার |
| `#[join_row]` মডেল | যখন পিভট টেবিলে `shift`, `assigned_at`-এর মতো অতিরিক্ত কলাম আছে | সাধারণ দুই-কলাম পিভটে (তখন শুধু `BelongsToMany<Rider>` যথেষ্ট) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. ইগার লোডিং, নেস্টেড লোডিং ও কন্ডিশনাল লোডিং (`with`, `with_where`, `load_where`)

```rust
use crate::models::{Merchant, Parcel, ShipmentEvent};

// একসাথে একাধিক রিলেশনশিপ ইগার লোড (tuple দিয়ে)
let parcels = Parcel::query()
    .with((Parcel::merchant, Parcel::rider, Parcel::latest_event))
    .get()
    .await?;

// নেস্টেড ইগার লোড: মার্চেন্ট -> পার্সেল -> ট্র্যাকিং ইভেন্ট
let merchants = Merchant::query()
    .with(Merchant::parcels.with(Parcel::events))
    .get()
    .await?;

// শুধু in_transit পার্সেলগুলোই লোড করো
let active_merchants = Merchant::query()
    .with_where(Merchant::parcels, Parcel::status.eq("in_transit"))
    .get()
    .await?;
```

যদি মডেল আগে থেকেই হাতে থাকে (যেমন রাউট মডেল বাইন্ডিং থেকে পাওয়া `merchant`), তখন `load` বা `load_where` ব্যবহার করো:

```rust
merchant
    .load_where(Merchant::parcels, Parcel::status.eq("in_transit"))
    .await?;
```

### ২. রিলেটেড সারি দিয়ে ফিল্টারিং (`has`, `has_where`, `exists`)

কোন মার্চেন্টদের অন্তত একটি পেন্ডিং পার্সেল আছে অথবা যাদের কোনো পার্সেলই নেই, সেটি সরাসরি SQL `EXISTS` দিয়ে বের করো:

```rust
let busy_merchants = Merchant::query()
    .has_where(Merchant::parcels, Parcel::status.eq("pending"))
    .get()
    .await?;

let inactive_merchants = Merchant::query()
    .doesnt_have(Merchant::parcels)
    .get()
    .await?;

// Composable Condition: পার্সেল আছে অথবা এন্টারপ্রাইজ মার্চেন্ট
let priority = Merchant::query()
    .filter(Merchant::parcels.exists() | Merchant::is_enterprise.eq(true))
    .get()
    .await?;
```

### ৩. একটি প্যারেন্টের রিলেশন কোয়েরি বিল্ডার

মডেলের ওপর রিলেশনশিপকে মেথড হিসেবে কল করলে সরাসরি সেই প্যারেন্টের জন্য স্কোপ করা `db::Builder` পাওয়া যায়:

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
> Laravel Rust প্রতিটি `filter` কলকে আলাদা ব্র্যাকেটে ঘিরে রাখে। তাই `merchant.parcels().filter(Parcel::status.eq("pending") | Parcel::weight_grams.gt(5000))` কখনোই অন্য মার্চেন্টের পার্সেল লিক করবে না।

### ৪. `#[has_many_through]` দিয়ে হাব থেকে সরাসরি পার্সেল

ধরো একটি `Hub`-এর অধীনে অনেক `Rider` আছে, আর প্রতিটি `Rider`-এর অধীনে অনেক `Parcel` আছে:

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

### ৫. মেনি-টু-মেনি ও টাইপড `#[join_row]` মডেল

একজন রাইডার একাধিক হাবে কাজ করতে পারে, আর `hub_rider` পিভট টেবিলে থাকে `shift` (যেমন `"morning"`, `"night"`) ও `assigned_at`:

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

মডেলে দুই পাশেই দ্বিতীয় টাইপ প্যারামিটার হিসেবে `HubAssignment` দাও: `BelongsToMany<Rider, HubAssignment>`। এরপর লিংক ম্যানেজ করো:

```rust
// অ্যাট্যাচ, ডিট্যাচ, সিঙ্ক ও টগল
hub.riders().attach(&rider).await?;
hub.riders().detach(&rider).await?;

let changes = hub.riders().sync([rider_1.id, rider_2.id]).await?;
if !changes.attached.is_empty() {
    // নতুন রাইডার অ্যাসাইন হলে নোটিফিকেশন পাঠাও
}

hub.riders().toggle([&rider_1, &rider_2]).await?;
```

> [!NOTE]
> **v0.4.0 ও v0.6.0 ব্রেকিং চেঞ্জ (যাচাইকৃত v0.7.0):**
> 1. **v0.6.0:** `Merchant::parcels.count()` ও `count_where` এখন `laravel::model::RelationCount`-এর বদলে `laravel::model::RelationAggregate<u64>` রিটার্ন করে। ফাংশন সিগনেচারে টাইপটি উল্লেখ থাকলে আপডেট করে নাও।
> 2. **v0.4.0:** সব `#[model]` স্ট্রাক্টে `load_where` মেথড যুক্ত হয়েছে, এবং নেস্টেড রাউট বাইন্ডিংয়ে (`/merchants/{merchant}/parcels/{parcel:tracking_code}`) দুটো মডেলের মধ্যে রিলেশনশিপ থাকা বাধ্যতামূলক।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **নালএবল রিলেশনশিপে `Option` ভুলে যাওয়া:** যে পার্সেলে এখনো রাইডার অ্যাসাইন হয়নি, সেটিতে `BelongsTo<Rider>` (অপশন ছাড়া) লোড করতে গেলে এরর হবে। সবসময় নালএবল ফরেন কী-তে `BelongsTo<Option<Rider>>` এবং `HasOne<Option<T>>` ব্যবহার করো।
2. **লোড না করে রিলেশন পড়া:** ইগার লোড না করে `parcel.merchant` অ্যাক্সেস করলে কোনো SQL চলবে না, বরং সাথে সাথে এরর দেখাবে। JSON সিরিয়ালাইজেশনেও আনলোডেড রিলেশন বাদ পড়ে।
3. **মেনি-টু-মেনিতে ফিল্টার চেইন:** `hub.riders()` একটি `model::ManyToMany` দেয়। এতে `filter` বা `order_by` বসাতে চাইলে আগে `.query()` কল করো: `hub.riders().query().filter(...).get().await?`।

> [!WARNING]
> `latest_of_many` রিলেশনশিপে `has_where(Parcel::latest_event, ...)` শুধু ওই **সর্বশেষ একটি** ইভেন্টের ওপরই শর্ত চেক করে, আগের কোনো ইভেন্টের ওপর নয়। এতে "যাদের বর্তমান স্ট্যাটাস ডেলিভার্ড" বের করা দারুণ সহজ হয়।

## নিজে চেষ্টা করো

**DeshCourier**-এ এমন একটি কোয়েরি লেখো যা:
1. সব অ্যাক্টিভ `Merchant` আনবে যাদের অন্তত একটি পার্সেলের সর্বশেষ ট্র্যাকিং ইভেন্ট (`latest_event`) হলো `"failed_delivery"`।
2. প্রতিটি মার্চেন্টের সাথে শুধু সেই ফেইলড পার্সেলগুলো ও তাদের `rider` ইগার লোড করবে।

**সমাধানের ইঙ্গিত:** `Merchant::query().has_where(Merchant::parcels, Parcel::latest_event.exists_where(ShipmentEvent::code.eq("failed_delivery"))).with(Merchant::parcels.with(Parcel::rider)).get().await?` ব্যবহার করো।

## পরবর্তী ধাপ

রিলেশনশিপ শেষ করে এখন ইউজার লগইন, সেশন ও API টোকেন সিকিউরিটি শেখো: [Laravel Rust-এ অথেনটিকেশন](/laravel-rust/authentication-in-laravel-rust)।

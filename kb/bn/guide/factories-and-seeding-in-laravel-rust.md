---
id: "factories-and-seeding-in-laravel-rust"
slug: "factories-and-seeding-in-laravel-rust"
locale: "bn"
translation_key: "factories-and-seeding-in-laravel-rust"
title_bn: "Laravel Rust-এ মডেল ফ্যাক্টরি ও ডাটাবেস সিডিং: #[factory], স্টেট ও #[seeder]"
title_en: "Model Factories and Database Seeding in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[factory(Model)], Faker ডেটা, কাস্টম স্টেট, for_() রিলেশনশিপ, #[seeder(default)] ও আইডেমপোটেন্ট upsert সিডার লেখা শেখো।"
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

## কী শিখবে

- `#[factory(Model)]` এবং `Faker` দিয়ে টাইপ-সেফ মডেল ফ্যাক্টরি ও রিলেশনশিপ প্যারেন্ট ডিফাইন করা।
- `.state()`, `.count(N)` এবং `.for_(Parcel::merchant, &merchant)` দিয়ে ক্লিন টেস্ট ডেটা বানানো।
- `database/seeders/` ফোল্ডারে `#[seeder]` ও `#[seeder(default, without_events)]` লিখে `laravel db:seed` চালানো এবং `Model::upsert` দিয়ে আইডেমপোটেন্ট সিডার তৈরি করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| ফ্যাক্টরি ডিফাইন | `database/factories/ParcelFactory.php` | মডেলের পাশেই `#[factory(Parcel)]` স্ট্রাক্ট |
| ফ্যাক্টরি স্টেট | `public function delivered() { return $this->state(...); }` | `pub fn delivered(self) -> Self { self.state(|p, _| ...) }` |
| প্যারেন্ট রিলেশনশিপ | `Parcel::factory()->for($merchant)->count(3)->create()` | `Parcel::factory().count(3).for_(Parcel::merchant, &merchant).create().await?` |
| সিডার ডিফাইন | `DatabaseSeeder extends Seeder` | `#[seeder(default, without_events)] pub async fn database()` |
| সিডার চালানো | `php artisan db:seed` | `laravel db:seed` |

## ফ্যাক্টরি ও সিডার ওয়ার্কফ্লো

```mermaid
flowchart LR
    A["#[factory(Parcel)] + Faker"] --> B["কাস্টম স্টেট (.delivered(), .high_cod())"]
    B --> C["#[laravel::test] ফিচার টেস্টে ব্যবহার"]
    B --> D["#[seeder] ফাংশনে লোকাল ডেটা তৈরি"]
    D --> E["laravel db:seed"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `#[factory(Model)]` | টেস্টে ও লোকাল ডেভে বাস্তবসম্মত ডামি ডেটা তৈরি করতে | প্রোডাকশনের মূল রেফারেন্স ডেটা (যেমন হাবের তালিকা বা রোল) ঢোকাতে |
| `#[seeder]` + `Model::upsert` | রোল, ডেলিভারি জোন বা ডিফল্ট অ্যাডমিন অ্যাকাউন্ট আইডেমপোটেন্টভাবে সিড করতে | বারবার চালালে ডুপ্লিকেট রো তৈরি হয় এমন সাধারণ `create!` দিয়ে প্রোডাকশন সিডিং |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `#[factory(Parcel)]` ও স্টেট মেথড লেখা

`for_` নামের শেষে আন্ডারস্কোর থাকে কারণ `for` Rust-এর রিজার্ভড কিওয়ার্ড। নিচে `ParcelFactory` ও কাস্টম স্টেটের উদাহরণ দেখো:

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

এবার টেস্টে খুব সুন্দরভাবে রিলেটেড পার্সেল বানাতে পারো:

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

### ধাপ ২: আইডেমপোটেন্ট সিডার (`#[seeder]` ও `Model::upsert`)

`database/seeders/zones.rs` ফাইলে ডেলিভারি জোনগুলো `upsert` দিয়ে সিড করলে একাধিকবার `laravel db:seed` চালালেও ডুপ্লিকেট এরর হবে না:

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

`src/lib.rs`-এ `#[path = "../database/seeders/mod.rs"] pub mod seeders;` ডিক্লেয়ার থাকলেই `laravel db:seed` তোমার সিডারগুলো খুঁজে পাবে।

## প্রোডাকশন গটচা ও ডিবাগিং

- **`src/models/mod.rs` থেকে Factory রি-এক্সপোর্ট না করা:** `pub use parcel::{Parcel, ParcelFactory};` এক্সপোর্ট না করলে অন্য মডিউল বা টেস্টে ফ্যাক্টরি স্টেট মেথডগুলো পাওয়া যাবে না।
- **`without_events` ভুলে যাওয়া:** বড় সিডারে `#[seeder(default, without_events)]` ব্যবহার করলে মডেল ইভেন্ট বা ওয়েলকাম মেইল অযথা ফায়ার হবে না।
- **হার্ডকোডেড ID `1` অ্যাসার্ট করা:** ফ্যাক্টরি ব্যবহারের পর কখনো `id == 1` ধরে নিও না; `parcel.id` দিয়ে অ্যাসার্ট করো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর `Rider` মডেলের জন্য `RiderFactory` বানাও যেখানে `on_duty()` এবং `assigned_to(&hub)` স্টেট থাকবে, আর একটি `#[seeder]` লেখো যা প্রতিটি হাবে ৫ জন করে রাইডার তৈরি করে।

## পরবর্তী ধাপ

- Redis কমান্ড, পাইপলাইন ও Lua স্ক্রিপ্ট শিখতে পড়ো: [Laravel Rust-এ Redis](/laravel-rust/redis-in-laravel-rust)
- ফ্যাক্টরি আইডি নিয়ে কুইক টিপ: [হার্ডকোডেড 1-এর বদলে ফ্যাক্টরি মডেল আইডি দিয়ে অ্যাসার্ট করো](/laravel-rust/tip-ids-keep-climbing)

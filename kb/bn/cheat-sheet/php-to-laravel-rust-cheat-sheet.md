---
id: "php-to-laravel-rust-cheat-sheet"
slug: "php-to-laravel-rust-cheat-sheet"
locale: "bn"
translation_key: "php-to-laravel-rust-cheat-sheet"
title_bn: "PHP থেকে Laravel Rust চিট শিট: চেনা Laravel, এখন Rust-এ"
title_en: "PHP to Laravel Rust Cheat Sheet: The Laravel You Know, in Rust"
summary_bn: "একজন Laravel PHP ডেভেলপারের প্রতিদিনের সব কনসেপ্ট (CLI, Routing, Validation, Models, Relationships, Migrations, Auth, Middleware, Queues, Tests) এক পাতায় Laravel Rust v0.7.0 সিনট্যাক্সসহ দ্রুত রেফারেন্স।"
content_type: "cheat-sheet"
track: "laravel-rust"
category: "reference"
tags: ["cheat-sheet", "reference", "php-to-rust", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 7
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs"
    url: "https://laravel.com/rust/docs"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - The Prelude"
    url: "https://laravel.com/rust/docs/prelude"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Models"
    url: "https://laravel.com/rust/docs/models"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Routing"
    url: "https://laravel.com/rust/docs/routing"
    kind: "official-docs"
---

# PHP থেকে Laravel Rust চিট শিট: চেনা Laravel, এখন Rust-এ

তুমি যখন প্রথম Laravel PHP থেকে Laravel Rust-এ কোড লিখবে, বারবার মনে হবে: "Eloquent-এর অমুক মেথডটা এখানে কী নামে আছে?" এই বুকমার্ক-যোগ্য চিট শিটটি সেই মুহূর্তগুলোর জন্যই - প্রতিটি সিনট্যাক্স **Laravel Rust v0.7.0** অফিসিয়াল ডক্স থেকে যাচাইকৃত এবং **DeshCourier** উদাহরণে সাজানো।

## কী শিখবে

- Laravel-এর ১০টি মূল সাবসিস্টেমের (CLI, Routing, Validation, Models, Relations, Migrations, Auth, Middleware, Queues, Tests) এক-নজরে PHP বনাম Rust ম্যাপিং
- `laravel::prelude::*` দিয়ে প্রতিদিনের হ্যান্ডলার কোড ছোট রাখার উপায়
- কোন জিনিসগুলো কম্পাইল-টাইমে চেক হয় আর কোথায় v0.7.0-এর নতুন নিয়ম মানতে হয়

## এক নজরে আর্কিটেকচার ম্যাপিং

```mermaid
flowchart LR
    PHP["Laravel PHP (Runtime Magic)"] --> RUST["Laravel Rust v0.7.0 (Compile-Time Typed)"]
    PHP1["php artisan"] --> R1["laravel CLI / ./app"]
    PHP2["routes/web.php + route('name')"] --> R2["src/routes/web.rs + route!(handler)"]
    PHP3["Eloquent + Lazy Load"] --> R3["#[model] + Mandatory .with()"]
    PHP4["up() / down() Migrations"] --> R4["Forward-only migrate(&mut Transaction)"]
    PHP5["PHPUnit / Pest + Pint"] --> R5["cargo test + cargo fmt + clippy"]
```

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

### ১. CLI ও ডেভেলপমেন্ট

| Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- |
| `composer run dev` | `laravel dev` |
| `php artisan migrate` | `laravel migrate` |
| `php artisan route:list` | `laravel route:list -v` |
| `php artisan test` | `cargo test` |
| `vendor/bin/pint && phpstan` | `cargo fmt && cargo clippy --all-targets` |

### ২. রাউটিং, হ্যান্ডলার ও ভ্যালিডেশন

```php
// Laravel PHP
Route::post('/parcels', [ParcelController::class, 'store'])->name('parcels.store');

public function store(StoreParcelRequest $request) {
    $parcel = Parcel::create($request->validated());
    return redirect()->route('parcels.show', $parcel);
}
```

```rust
// Laravel Rust (v0.7.0)
use laravel::model::create;
use laravel::prelude::*;
use serde::Deserialize;

#[derive(Deserialize, Validate)]
pub struct StoreParcel {
    #[validate(required, max = 32)]
    pub tracking_code: String,
    #[validate(min = 0)]
    pub cod_amount: i64,
}

pub async fn store(Valid(input): Valid<StoreParcel>) -> laravel::Result<Redirect> {
    let parcel = create!(Parcel {
        tracking_code: input.tracking_code,
        cod_amount: input.cod_amount,
    })
    .await?;

    Ok(redirect!(parcels::show, &parcel))
}
```

### ৩. মডেল, কোয়েরি ও রিলেশনশিপ

| Laravel PHP (Eloquent) | Laravel Rust (v0.7.0) |
| --- | --- |
| `Parcel::findOrFail($id)` | `Parcel::find_or_fail(id).await?` |
| `Parcel::where('cod_amount', '>', 500)->get()` | `Parcel::query().filter(Parcel::cod_amount.gt(500)).get().await?` |
| `$parcel->increment('delivery_attempts')` | `update!(parcel { delivery_attempts += 1 }).await?` |
| `Parcel::with('merchant')->get()` | `Parcel::query().with(Parcel::merchant).get().await?` |
| `$hub->parcels()->withPivot('priority')` | `#[belongs_to_many] pub parcels: BelongsToMany<Parcel, HubAssignment>` |
| `$parcel->delete()` | `parcel.delete().await?` |

### ৪. মাইগ্রেশন, Auth, Middleware ও Queues

| সাবসিস্টেম | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| মাইগ্রেশন | `public function up(): void` | `pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()>` |
| লগ-ইন ইউজার | `$request->user()` | `Authenticated(user): Authenticated<User>` এক্সট্র্যাক্টর |
| অথরাইজেশন | `$user->can('update', $parcel)` | `user.can(...)` / `authorize(...)` (prelude থেকে) |
| মিডলওয়্যার প্যারাম | `->middleware('role:manager')` | `.middleware(ensure_role(StaffRole::HubManager))` |
| CSRF বাদ দেওয়া | `->withoutMiddleware(VerifyCsrfToken::class)` | `.without_middleware::<PreventRequestForgery>()` |
| কিউ ওয়ার্কার | `php artisan queue:work` | `laravel queue:work --concurrency=8` |
| কুইক হেল্পার | `now()->addMinutes(5)` | `laravel::now() + 5.minutes()` (prelude থেকে) |

## কখন ব্যবহার করবে, কখন করবে না (ম্যাক্রো ও এক্সট্র্যাক্টর গাইড)

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `use laravel::prelude::*;` | প্রায় সব রাউট ফাইল ও হ্যান্ডলারে (`Request`, `Valid`, `route!`, `or_abort`, `5.minutes()`) | লো-লেভেল লাইব্রেরি কোডে যেখানে এক্সপ্লিসিট ইমপোর্ট চাও |
| `Valid<T>` এক্সট্র্যাক্টর | ফর্ম ও JSON API ইনপুট ভ্যালিডেশনে | আনস্ট্রাকচার্ড ওয়েবহুক পেলোডে যেখানে আগে HMAC সিগনেচার চেক করতে হয় |
| `#[derive(Enum)]` | মডেল কলাম ও ফর্ম সিলেক্ট ভ্যালুর জন্য | ডাইনামিক ভ্যালু যেগুলো অ্যাডমিন প্যানেল থেকে নতুন যোগ হয় (সেগুলো টেবিলে রাখো) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন: একটা কমপ্লিট DeshCourier হ্যান্ডলার

এক ফাইলেই prelude, auth, validation, model update এবং redirect-এর সমন্বয় দেখো:

```rust
// src/http/handlers/parcels.rs
use laravel::model::update;
use laravel::prelude::*;
use serde::Deserialize;

use crate::models::{Parcel, ParcelStatus, User};

#[derive(Deserialize, Validate)]
pub struct UpdateStatus {
    pub status: ParcelStatus,
}

pub async fn update_status(
    Authenticated(user): Authenticated<User>,
    mut parcel: Parcel,
    Valid(input): Valid<UpdateStatus>,
) -> laravel::Result<Redirect> {
    laravel::abort_unless(user.is_hub_staff, 403)?;

    update!(parcel { status: input.status }).await?;

    Ok(redirect!(parcels::show, &parcel))
}
```

> [!TIP]
> `#[derive(Validate)]`-এ `distinct` রুল (v0.6.0+) শুধু লিস্ট ফিল্ডে (`Vec<T>`) কাজ করে, যেমন `#[validate(distinct(tracking_code))]`। সিঙ্গেল স্ট্রিংয়ে দিলে এখন সরাসরি কম্পাইল এরর দেয়।

> [!WARNING]
> পুরনো কোনো রেফারেন্সে `laravel::db::AnyTransaction` বা `Ulid::new()` দেখলে ব্যবহার করবে না। v0.7.0-এ সঠিক API হলো `laravel::db::Transaction` এবং `laravel::str::ulid()`।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **`.or_abort(404)` বা `5.minutes()` মেথড পাওয়া যাচ্ছে না:**
   - **কারণ:** এগুলো ট্রেইট মেথড, `use laravel::prelude::*;` ইমপোর্ট করা হয়নি।
   - **সমাধান:** ফাইলের শীর্ষে `use laravel::prelude::*;` যোগ করো।

2. **`route!(parcels::show, parcel)` এর পর `parcel` আর ব্যবহার করা যাচ্ছে না:**
   - **কারণ:** রেফারেন্স (`&parcel`) না দিয়ে সরাসরি `parcel` পাস করেছ।
   - **সমাধান:** `route!(parcels::show, &parcel)?` লেখো।

## নিজে চেষ্টা করো

নিচের Laravel PHP স্নিপেটটিকে Laravel Rust v0.7.0-এ রূপান্তর করো:
```php
$parcels = Parcel::with('merchant')
    ->where('status', 'pending')
    ->limit(20)
    ->get();
return response()->json($parcels);
```

<details>
<summary>সমাধানের হিন্ট দেখো</summary>

```rust
let parcels = Parcel::query()
    .with(Parcel::merchant)
    .filter(Parcel::status.eq(ParcelStatus::Pending))
    .limit(20)
    .get()
    .await?;

Ok(Json(parcels))
```

</details>

## পরবর্তী ধাপ

এবার সব `php artisan` কমান্ডের বিপরীতে `laravel` CLI ও `cargo` কমান্ডগুলোর সম্পূর্ণ রেফারেন্স দেখে নাও: [Laravel Rust CLI চিট শিট](/content/cli-reference/laravel-rust-cli-cheat-sheet.md)।

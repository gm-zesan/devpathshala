---
id: "php-to-laravel-rust-cheat-sheet"
slug: "php-to-laravel-rust-cheat-sheet"
locale: "en"
translation_key: "php-to-laravel-rust-cheat-sheet"
title_bn: "PHP থেকে Laravel Rust চিট শিট: চেনা Laravel, এখন Rust-এ"
title_en: "PHP to Laravel Rust Cheat Sheet: The Laravel You Know, in Rust"
summary_bn: "একজন Laravel PHP ডেভেলপারের প্রতিদিনের সব কনসেপ্ট (CLI, Routing, Validation, Models, Relationships, Migrations, Auth, Middleware, Queues, Tests) এক পাতায় Laravel Rust v0.7.0 সিনট্যাক্সসহ দ্রুত রেফারেন্স।"
summary_en: "A one-page quick reference for Laravel PHP developers covering daily concepts (CLI, Routing, Validation, Models, Relationships, Migrations, Auth, Middleware, Queues, Tests) with Laravel Rust v0.7.0 syntax."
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

# PHP to Laravel Rust Cheat Sheet: The Laravel You Know, in Rust

When you first start writing code in Laravel Rust after coming from Laravel PHP, you will often wonder: "What is this Eloquent method called here?" This bookmarkable cheat sheet is for those moments - every syntax is verified from the Laravel Rust v0.7.0 official docs and organized using DeshCourier examples.

## What You Will Learn

- At-a-glance PHP vs. Rust mapping for 10 core Laravel subsystems (CLI, Routing, Validation, Models, Relations, Migrations, Auth, Middleware, Queues, Tests).
- How to keep daily handler code concise using `laravel::prelude::*`.
- Which features are checked at compile-time and where to follow the new v0.7.0 rules.

## Architecture Mapping at a Glance

```mermaid
flowchart LR
    PHP["Laravel PHP (Runtime Magic)"] --> RUST["Laravel Rust v0.7.0 (Compile-Time Typed)"]
    PHP1["php artisan"] --> R1["laravel CLI / ./app"]
    PHP2["routes/web.php + route('name')"] --> R2["src/routes/web.rs + route!(handler)"]
    PHP3["Eloquent + Lazy Load"] --> R3["#[model] + Mandatory .with()"]
    PHP4["up() / down() Migrations"] --> R4["Forward-only migrate(&mut Transaction)"]
    PHP5["PHPUnit / Pest + Pint"] --> R5["cargo test + cargo fmt + clippy"]
```

## Side-by-Side Comparison (Laravel PHP vs. Laravel Rust)

### 1. CLI and Development

| Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- |
| `composer run dev` | `laravel dev` |
| `php artisan migrate` | `laravel migrate` |
| `php artisan route:list` | `laravel route:list -v` |
| `php artisan test` | `cargo test` |
| `vendor/bin/pint && phpstan` | `cargo fmt && cargo clippy --all-targets` |

### 2. Routing, Handlers, and Validation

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

### 3. Models, Queries, and Relationships

| Laravel PHP (Eloquent) | Laravel Rust (v0.7.0) |
| --- | --- |
| `Parcel::findOrFail($id)` | `Parcel::find_or_fail(id).await?` |
| `Parcel::where('cod_amount', '>', 500)->get()` | `Parcel::query().filter(Parcel::cod_amount.gt(500)).get().await?` |
| `$parcel->increment('delivery_attempts')` | `update!(parcel { delivery_attempts += 1 }).await?` |
| `Parcel::with('merchant')->get()` | `Parcel::query().with(Parcel::merchant).get().await?` |
| `$hub->parcels()->withPivot('priority')` | `#[belongs_to_many] pub parcels: BelongsToMany<Parcel, HubAssignment>` |
| `$parcel->delete()` | `parcel.delete().await?` |

### 4. Migrations, Auth, Middleware, and Queues

| Subsystem | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| Migrations | `public function up(): void` | `pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()>` |
| Logged-in User | `$request->user()` | `Authenticated(user): Authenticated<User>` extractor |
| Authorization | `$user->can('update', $parcel)` | `user.can(...)` / `authorize(...)` (from prelude) |
| Middleware Params | `->middleware('role:manager')` | `.middleware(ensure_role(StaffRole::HubManager))` |
| Excluding CSRF | `->withoutMiddleware(VerifyCsrfToken::class)` | `.without_middleware::<PreventRequestForgery>()` |
| Queue Worker | `php artisan queue:work` | `laravel queue:work --concurrency=8` |
| Quick Helpers | `now()->addMinutes(5)` | `laravel::now() + 5.minutes()` (from prelude) |

## When to Use (Macros and Extractors Guide)

| Tool | When to Use | When to Avoid |
| --- | --- | --- |
| `use laravel::prelude::*;` | In almost all route files and handlers (`Request`, `Valid`, `route!`, `or_abort`, `5.minutes()`) | In low-level library code where you want explicit imports |
| `Valid<T>` Extractor | For form and JSON API input validation | In unstructured webhook payloads where you must check HMAC signatures first |
| `#[derive(Enum)]` | For model columns and form select values | For dynamic values that are added via an admin panel (store those in a table) |

## Step-by-Step Implementation: A Complete DeshCourier Handler

See how prelude, auth, validation, model update, and redirect work together in a single file:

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
> In `#[derive(Validate)]`, the `distinct` rule (v0.6.0+) only works on list fields (`Vec<T>`), such as `#[validate(distinct(tracking_code))]`. Applying it to a single string will now result in a direct compile error.

> [!WARNING]
> If you see `laravel::db::AnyTransaction` or `Ulid::new()` in any old references, do not use them. In v0.7.0, the correct APIs are `laravel::db::Transaction` and `laravel::str::ulid()`.

## Production Gotchas and Debugging

1. **`.or_abort(404)` or `5.minutes()` methods are not found:**
   - **Cause:** These are trait methods, and `use laravel::prelude::*;` was not imported.
   - **Solution:** Add `use laravel::prelude::*;` to the top of the file.

2. **Cannot use `parcel` after calling `route!(parcels::show, parcel)`:**
   - **Cause:** You passed `parcel` directly instead of a reference (`&parcel`).
   - **Solution:** Write `route!(parcels::show, &parcel)?` instead.

## Try It Yourself

Convert the following Laravel PHP snippet into Laravel Rust v0.7.0:
```php
$parcels = Parcel::with('merchant')
    ->where('status', 'pending')
    ->limit(20)
    ->get();
return response()->json($parcels);
```

<details>
<summary>View Solution Hint</summary>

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

## Next Steps

Now, check out the full reference for `laravel` CLI and `cargo` commands corresponding to all `php artisan` commands: [Laravel Rust CLI Cheat Sheet](/content/cli-reference/laravel-rust-cli-cheat-sheet.md).

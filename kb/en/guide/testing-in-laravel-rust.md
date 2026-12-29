---
id: "testing-in-laravel-rust"
slug: "testing-in-laravel-rust"
locale: "en"
translation_key: "testing-in-laravel-rust"
title_bn: "Laravel Rust-এ টেস্টিং: #[laravel::test], ফ্যাক্টরি, client::fake(), টাইম ট্রাভেল ও ফাস্ট বিল্ড"
title_en: "Testing in Laravel Rust for Laravel Developers"
summary_bn: "Laravel Rust (v0.7.0)-এ #[laravel::test] ফিচার টেস্ট, অটোমেটিক ডেটাবেস রোলব্যাক, #[factory], acting_as, assert_invalid, client::fake(), app.travel() ও সিঙ্গেল টেস্ট বাইনারি স্ট্রাকচার শেখো।"
summary_en: "Learn how to write feature tests in Laravel Rust (v0.7.0) using #[laravel::test], automatic database rollbacks, #[factory], acting_as, assert_invalid, client::fake(), app.travel(), and single test binary structures."
content_type: "guide"
track: "laravel-rust"
category: "testing"
tags: ["testing", "factories", "fakes", "time-travel", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 10
prerequisites: ["getting-started-with-laravel-rust", "routing-for-laravel-developers", "validation-and-form-requests-in-laravel-rust", "authentication-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Testing"
    url: "https://laravel.com/rust/docs/testing"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Model Factories"
    url: "https://laravel.com/rust/docs/factories"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - HTTP Client Testing"
    url: "https://laravel.com/rust/docs/http-client#testing"
    kind: "official-docs"
---

# Testing in Laravel Rust for Laravel Developers

One of the things Laravel PHP developers love most is the expressive nature of Pest/PHPUnit feature tests: `actingAs`, `RefreshDatabase`, `Factory`, `Http::fake()`, and `travel(25)->hours()`.

Laravel Rust (v0.7.0) brings that familiar developer experience to Rust, combined with automatic per-test database isolation and native Rust speed. However, if you don't understand Cargo's compilation model, your `target/` folder can quickly grow to gigabytes. We will solve that here as well.

## What you will learn

- Writing feature tests with `#[laravel::test]` and `refresh_database` for auto-rollback.
- Defining `#[factory(Parcel)]` directly below your models and creating related records using `.for_(...)`.
- Using `acting_as(&user)`, `assert_invalid(&["field"])`, and `assert_model_missing(&parcel)` assertions.
- Mocking external HTTP calls with `client::fake()` and swapping fakes in the service container.
- Testing time-dependent business logic with `app.travel(25.hours())` and `laravel::now()`.
- Reducing disk usage and compile times by over 85% using the `tests/feature/main.rs` pattern.

## Quick Comparison (Laravel PHP vs. Laravel Rust)

| Task | Laravel PHP (Pest) | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| Database Isolation | `uses(RefreshDatabase::class);` | `refresh_database` in `src/testing.rs` (auto-rollback) |
| Feature Test | `test('...', fn () => $this->get('/')->assertOk())` | `#[laravel::test] async fn ...(app: Application)` |
| Model Factory | `Parcel::factory()->for($merchant)->create()` | `Parcel::factory().for_(Parcel::merchant, &merchant).create().await?` |
| Authenticated User | `$this->actingAs($user)->post(...)` | `app.post(...).acting_as(&user).await` |
| Validation Errors | `->assertSessionHasErrors(['weight_grams'])` | `.assert_invalid(&["weight_grams"])` |
| Database Missing | `$this->assertDatabaseMissing(...)` | `app.assert_model_missing(&parcel).await` |
| HTTP Fake | `Http::fake(['sms.test*' => 503])` | `let _http = client::fake().with("sms.test*", 503);` |
| Time Travel | `$this->travel(25)->hours();` | `app.travel(25.hours());` |

```php
// Laravel PHP (Pest) - tests/Feature/ParcelTest.php
test('merchant can delete own parcel', function () {
    $merchant = Merchant::factory()->create();
    $parcel = Parcel::factory()->for($merchant)->create();

    $this->actingAs($merchant)
        ->delete("/parcels/{$parcel->id}")
        ->assertRedirect();

    $this->assertModelMissing($parcel);
});
```

```rust
// Laravel Rust (v0.7.0) - tests/feature/parcels.rs
use app::models::{Merchant, Parcel};
use laravel::testing::prelude::*;

#[laravel::test]
async fn merchant_can_delete_own_parcel(app: Application) -> laravel::Result<()> {
    let merchant = Merchant::factory().create().await?;
    let parcel = Parcel::factory()
        .for_(Parcel::merchant, &merchant)
        .create()
        .await?;

    app.delete(&format!("/parcels/{}", parcel.id))
        .acting_as(&merchant)
        .await
        .assert_redirect();

    app.assert_model_missing(&parcel).await;

    Ok(())
}
```

## Per-Test Isolation and Rollback Lifecycle

```mermaid
flowchart LR
    T["#[laravel::test] starts"] --> DB["Isolated Migrated DB<br/>(Transaction Begins)"]
    DB --> F["Factory / create!<br/>(IDs increment)"]
    F --> R["app.post() / acting_as()<br/>(Full Middleware & Router)"]
    R --> A["Assertions<br/>(assert_ok / assert_invalid)"]
    A --> RB["Auto Rollback on Finish<br/>(Rows wiped, sequences keep climbing)"]
```

## When to use what

| Test Type | When to use | When to avoid |
| --- | --- | --- |
| Feature Test (`#[laravel::test]` + `app.post`) | Verifying routes, middleware, validation, policies, and DB queries together | Testing pure algorithms or 100+ edge cases for delivery charge formulas |
| Unit Test (`#[test]`) | Pure Rust functions (e.g., COD charge calculator or tracking code formatter) | Testing HTTP, sessions, or SQL queries |
| `client::fake()` | Integration tests with external SMS gateways or payment APIs | Mocking your own custom service traits (use container swaps instead) |

## Step-by-Step Implementation

### 1. Writing Factories (`#[factory]`)

In Laravel Rust, factories are kept in the same file as the model and re-exported from `src/models/mod.rs`. This ensures that if you add a new required column to the model, the compiler will prompt you to update the factory in the same file:

```rust
// src/models/parcel.rs
use laravel::model::{Faker, IntoCreate, create, factory};

use crate::models::Merchant;

#[factory(Parcel)]
pub struct ParcelFactory;

impl ParcelFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Parcel> {
        create!(Parcel {
            merchant: Merchant::factory(),
            tracking_code: format!("DC-{}", fake.number_between(100_000, 999_999)),
            status: "pending",
            weight_grams: 500,
        })
    }
}
```

Using `for_(Parcel::merchant, &merchant)` skips the `Merchant::factory()` call, preventing unnecessary extra merchant creation.

### 2. Asserting Validation Errors (`assert_invalid`)

```rust
#[laravel::test]
async fn booking_rejects_overweight_parcel(app: Application) -> laravel::Result<()> {
    let merchant = Merchant::factory().create().await?;

    app.post("/parcels")
        .acting_as(&merchant)
        .json(&serde_json::json!({
            "tracking_code": "DC-990011",
            "delivery_type": "home",
            "weight_grams": 99_000,
        }))
        .await
        .assert_invalid(&["weight_grams", "address"]);

    Ok(())
}
```

### 3. Faking External Network Calls (`client::fake()`)

In **DeshCourier**, when a parcel is delivered, an HTTP call is made to a third-party SMS gateway. To ensure your tests never hit the real internet, use `client::fake()`:

```rust
use laravel::http::client;
use laravel::testing::prelude::*;

#[laravel::test]
async fn handles_sms_gateway_outage_gracefully(app: Application) -> laravel::Result<()> {
    let http = client::fake().with("sms.deshgateway.test*", 503);

    app.post("/parcels/DC-1001/notify")
        .await
        .assert_ok();

    http.assert_sent_count(1);

    Ok(())
}
```

> [!WARNING]
> You must assign the handle returned by `client::fake()` to a variable (e.g., `let _http = ...`). As soon as the handle is dropped, real network calls will be re-enabled!

### 4. Time Travel for SLA and Expiration Logic

Suppose a DeshCourier pickup confirmation link expires after 24 hours:

```rust
#[laravel::test]
async fn pickup_link_expires_after_24_hours(app: Application) {
    let res = app.post("/pickup-links").await;
    let link = res.json()["link"].as_str().unwrap().to_owned();

    app.travel(25.hours());

    app.get(&link).await.assert_forbidden();
}
```

When you call `app.travel(...)`, the test clock stops until you call `app.travel_back()`. You also have access to `app.travel_to(time)`, `app.freeze_time()`, and `app.freeze_second()`.

### 5. Keeping All Feature Tests in One Binary (Important Cargo Tip)

Cargo compiles **every** `.rs` file inside the `tests/` folder as a separate executable, linking the entire framework each time! If you have 8 separate files, you waste over 1 GB of disk space. The solution is to keep all feature tests in `tests/feature/` and use a single entry file: `tests/feature/main.rs`:

```rust
// tests/feature/main.rs
mod auth;
mod middleware;
mod parcels;
mod relationships;
```

This compiles the entire test suite into a single binary, making `cargo test` run significantly faster.

> [!TIP]
> Every test request starts with an empty cookie jar. If you want to swap a service (like a payment gateway) in the container, ensure the service has a `Service::fake()` constructor that records calls in an in-memory `Mutex<Vec<...>>`.

## Production Gotchas and Debugging

1. **Asserting Hardcoded IDs:** Even though test data is rolled back, the auto-increment counter keeps increasing. Always compare against `parcel.id` rather than hardcoding `1`.
2. **`app.travel()` not working:** If your application code uses `std::time::SystemTime::now()`, `app.travel()` cannot override it. Always use `laravel::now()` to read the time.
3. **Fake File Attachments and MIME Checks:** `Attachment::fake("manifest.pdf", 6_000)` creates a zero-byte file, so rules like `image` or `mimes` that inspect file content will reject fake files.

## Try it yourself

Write a feature test for **DeshCourier** that verifies:
1. An unauthenticated guest receives a redirect (or `401` in JSON) when hitting `POST /parcels`.
2. An authenticated merchant passes `assert_invalid(&["tracking_code"])` when sending an empty `tracking_code`.
3. After sending valid data and using `app.travel(25.hours())`, the cancel button returns `403 Forbidden`.

**Hint:** Write a `#[laravel::test]` function in `tests/feature/parcels.rs` to handle the guest request, then use `acting_as(&merchant)` for the invalid payload, and finally check the expiration after `app.travel(25.hours())`.

## Next Steps

After finishing these 5 core backend guides (Validation, Middleware, Relationships, Authentication, Testing), check out the related **10 Quick Tips**, such as [Declare authorization on all inputs](/tips/tip-input-says-who) and [Keep all tests in one binary](/tips/tip-one-test-program).

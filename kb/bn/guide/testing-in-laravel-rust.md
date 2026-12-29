---
id: "testing-in-laravel-rust"
slug: "testing-in-laravel-rust"
locale: "bn"
translation_key: "testing-in-laravel-rust"
title_bn: "Laravel Rust-এ টেস্টিং: #[laravel::test], ফ্যাক্টরি, client::fake(), টাইম ট্রাভেল ও ফাস্ট বিল্ড"
title_en: "Testing in Laravel Rust for Laravel Developers"
summary_bn: "Laravel Rust (v0.7.0)-এ #[laravel::test] ফিচার টেস্ট, অটোমেটিক ডেটাবেস রোলব্যাক, #[factory], acting_as, assert_invalid, client::fake(), app.travel() ও সিঙ্গেল টেস্ট বাইনারি স্ট্রাকচার শেখো।"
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

# Laravel Rust-এ টেস্টিং: #[laravel::test], ফ্যাক্টরি, client::fake(), টাইম ট্রাভেল ও ফাস্ট বিল্ড

Laravel PHP ডেভেলপারদের সবচেয়ে প্রিয় জিনিসগুলোর একটি হলো Pest/PHPUnit-এর এক্সপ্রেসিভ ফিচার টেস্ট: `actingAs`, `RefreshDatabase`, `Factory`, `Http::fake()` আর `travel(25)->hours()`।

Laravel Rust (`v0.7.0`) ঠিক এই পরিচিত ডেভেলপার এক্সপেরিয়েন্সটাই Rust-এ নিয়ে এসেছে, সাথে আছে অটোমেটিক পার-টেস্ট ডেটাবেস আইসোলেশন ও নেটিভ Rust স্পিড। তবে Cargo-র কম্পাইলেশন মডেল না বুঝলে `target/` ফোল্ডার গিগাবাইট ভরে যেতে পারে, সেটাও এখানে সমাধান করব।

## কী শিখবে

- `#[laravel::test]` ও `refresh_database` দিয়ে অটো-রোলব্যাক ফিচার টেস্ট লেখা
- মডেলের ঠিক নিচে `#[factory(Parcel)]` ডিফাইন করা ও `.for_(...)` দিয়ে রিলেটেড রেকর্ড তৈরি
- `acting_as(&user)`, `assert_invalid(&["field"])`, `assert_model_missing(&parcel)` অ্যাসার্শন
- `client::fake()` দিয়ে এক্সটার্নাল HTTP কল ফেইক করা এবং সার্ভিস কন্টেইনারে ফেইক সোয়্যাপ করা
- `app.travel(25.hours())` ও `laravel::now()` দিয়ে সময়-নির্ভর বিজনেস লজিক টেস্ট করা
- `tests/feature/main.rs` প্যাটার্ন দিয়ে ডিস্ক স্পেস ও কম্পাইল টাইম ৮৫%+ কমানো

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP (Pest) | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| ডেটাবেস আইসোলেশন | `uses(RefreshDatabase::class);` | `src/testing.rs`-এ `refresh_database` (অটো রোলব্যাক) |
| ফিচার টেস্ট | `test('...', fn () => $this->get('/')->assertOk())` | `#[laravel::test] async fn ...(app: Application)` |
| মডেল ফ্যাক্টরি | `Parcel::factory()->for($merchant)->create()` | `Parcel::factory().for_(Parcel::merchant, &merchant).create().await?` |
| লগইন করা ইউজার | `$this->actingAs($user)->post(...)` | `app.post(...).acting_as(&user).await` |
| ভ্যালিডেশন এরর চেক | `->assertSessionHasErrors(['weight_grams'])` | `.assert_invalid(&["weight_grams"])` |
| ডেটাবেসে নেই চেক | `$this->assertDatabaseMissing(...)` | `app.assert_model_missing(&parcel).await` |
| HTTP কল ফেইক | `Http::fake(['sms.test*' => 503])` | `let _http = client::fake().with("sms.test*", 503);` |
| টাইম ট্রাভেল | `$this->travel(25)->hours();` | `app.travel(25.hours());` |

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

## পার-টেস্ট আইসোলেশন ও রোলব্যাক লাইফসাইকেল

```mermaid
flowchart LR
    T["#[laravel::test] starts"] --> DB["Isolated Migrated DB<br/>(Transaction Begins)"]
    DB --> F["Factory / create!<br/>(IDs increment)"]
    F --> R["app.post() / acting_as()<br/>(Full Middleware & Router)"]
    R --> A["Assertions<br/>(assert_ok / assert_invalid)"]
    A --> RB["Auto Rollback on Finish<br/>(Rows wiped, sequences keep climbing)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টেস্টের ধরন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| Feature Test (`#[laravel::test]` + `app.post`) | রাউট, মিডলওয়্যার, ভ্যালিডেশন, পলিসি, ডেটাবেস কোয়েরি সব একসাথে ভেরিফাই করতে | খাঁটি অ্যালগরিদম বা ডেলিভারি চার্জ ফর্মুলার ১০০টা এজ কেস চেক করতে |
| Unit Test (`#[test]`) | বিশুদ্ধ Rust ফাংশন (যেমন COD চার্জ ক্যালকুলেটর বা ট্র্যাকিং কোড ফরম্যাটার) | HTTP, সেশন বা SQL কোয়েরি টেস্ট করতে |
| `client::fake()` | এক্সটার্নাল SMS গেটওয়ে বা পেমেন্ট API-এর সাথে ইন্টিগ্রেশন টেস্টে | নিজের কাস্টম সার্ভিস ট্রেইট মক করতে (সেখানে কন্টেইনার সোয়্যাপ ভালো) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. মডেলের পাশে ফ্যাক্টরি লেখা (`#[factory]`)

Laravel Rust-এ ফ্যাক্টরি মডেলের ঠিক নিচে একই ফাইলে রাখা হয় এবং `src/models/mod.rs` থেকে রি-এক্সপোর্ট করা হয়। এতে মডেলে নতুন রিকোয়ার্ড কলাম যোগ করলেই একই ফাইলে কম্পাইলার ফ্যাক্টরি আপডেট করতে বলবে:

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

`for_(Parcel::merchant, &merchant)` দিলে `Merchant::factory()` স্কিপ হয়ে যায়, ফলে অযথা এক্সট্রা মার্চেন্ট তৈরি হয় না।

### ২. ভ্যালিডেশন এরর অ্যাসার্ট করা (`assert_invalid`)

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

### ৩. এক্সটার্নাল নেটওয়ার্ক ফেইক করা (`client::fake()`)

**DeshCourier**-এ পার্সেল ডেলিভারড হলে থার্ড-পার্টি SMS গেটওয়েতে HTTP কল যায়। টেস্ট যেন কখনো আসল ইন্টারনেটে হিট না করে, তার জন্য `client::fake()` ব্যবহার করো:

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
> `client::fake()` থেকে রিটার্ন হওয়া হ্যান্ডলটি অবশ্যই একটি ভেরিয়েবলে (`let _http = ...`) ধরে রাখবে। হ্যান্ডল ড্রপ হয়ে গেলেই আসল নেটওয়ার্ক কল আবার চালু হয়ে যাবে!

### ৪. টাইম ট্রাভেল দিয়ে SLA ও মেয়াদোত্তীর্ণ লজিক টেস্ট

ধরো DeshCourier-এর পিকআপ কনফার্মেশন লিংক ২৪ ঘণ্টা পর এক্সপায়ার হয়:

```rust
#[laravel::test]
async fn pickup_link_expires_after_24_hours(app: Application) {
    let res = app.post("/pickup-links").await;
    let link = res.json()["link"].as_str().unwrap().to_owned();

    app.travel(25.hours());

    app.get(&link).await.assert_forbidden();
}
```

`app.travel(...)` কল করলে টেস্টের ঘড়ি থেমে থাকে যতক্ষণ না `app.travel_back()` কল করো। পাশাপাশি `app.travel_to(time)`, `app.freeze_time()` এবং `app.freeze_second()`-ও আছে।

### ৫. সব ফিচার টেস্ট একটি বাইনারিতে রাখা (গুরুত্বপূর্ণ Cargo টিপস)

Cargo সরাসরি `tests/` ফোল্ডারের ভেতরের **প্রতিটি** `.rs` ফাইলকে আলাদা এক্সিকিউটেবল হিসেবে কম্পাইল করে, প্রতিবার পুরো ফ্রেমওয়ার্ক লিংক করে! তাই ৮টি আলাদা ফাইল রাখলে ডিস্কে ১ GB+ জায়গা নষ্ট হয়। সমাধান হলো সব ফিচার টেস্ট `tests/feature/`-এ রেখে একটিই এন্ট্রি ফাইল `tests/feature/main.rs` বানানো:

```rust
// tests/feature/main.rs
mod auth;
mod middleware;
mod parcels;
mod relationships;
```

এতে পুরো টেস্ট স্যুট একটিমাত্র বাইনারি হিসেবে কম্পাইল হয় এবং `cargo test` অনেক দ্রুত চলে।

> [!TIP]
> প্রতিটি টেস্ট রিকোয়েস্ট খালি কুকি জার নিয়ে শুরু হয়। কোনো সার্ভিস (যেমন পেমেন্ট গেটওয়ে) কন্টেইনারে সোয়্যাপ করতে চাইলে সার্ভিসটিতে একটি `Service::fake()` কনস্ট্রাক্টর রাখো যা ইন-মেমরি `Mutex<Vec<...>>`-এ কল রেকর্ড করবে।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **হার্ডকোডেড আইডি `1` অ্যাসার্ট করা:** প্রতিটি টেস্টের ডেটা রোলব্যাক হলেও অটো-ইনক্রিমেন্ট কাউন্টার বাড়তেই থাকে। তাই সবসময় `parcel.id`-এর সাথে তুলনা করো, কখনো `1` হার্ডকোড কোরো না।
2. **`app.travel()` কাজ করছে না:** অ্যাপ্লিকেশন কোডে যদি `std::time::SystemTime::now()` ব্যবহার করো, তবে `app.travel()` সেটিকে বদলাতে পারবে না। সময় পড়ার জন্য সবসময় `laravel::now()` ব্যবহার করো।
3. **ফেইক ফাইল অ্যাটাচমেন্ট ও MIME চেক:** `Attachment::fake("manifest.pdf", 6_000)` জিরো-বাইট ফাইল তৈরি করে, তাই `image` বা `mimes` রুল যেগুলো ফাইল কনটেন্ট পড়ে, সেগুলো ফেইক ফাইল রিজেক্ট করবে।

## নিজে চেষ্টা করো

**DeshCourier**-এর জন্য একটি ফিচার টেস্ট লেখো যা যাচাই করবে:
1. লগইন না করা গেস্ট `POST /parcels` করলে রিডাইরেক্ট (বা JSON-এ `401`) পায়।
2. লগইন করা মার্চেন্ট খালি `tracking_code` পাঠালে `assert_invalid(&["tracking_code"])` পাস করে।
3. সঠিক ডেটা পাঠিয়ে ২৪ ঘণ্টা `app.travel(25.hours())` করার পর ক্যান্সেল বাটন `403 Forbidden` রিটার্ন করে।

**সমাধানের ইঙ্গিত:** `tests/feature/parcels.rs`-এ `#[laravel::test]` ফাংশন লিখে প্রথমে গেস্ট রিকোয়েস্ট, তারপর `acting_as(&merchant)` দিয়ে ইনভ্যালিড পেলোড, এবং শেষে `app.travel(25.hours())` চেক করো।

## পরবর্তী ধাপ

এই ৫টি কোর ব্যাকএন্ড গাইড (Validation, Middleware, Relationships, Authentication, Testing) শেষ করে এবার সংশ্লিষ্ট **১০টি Quick Tip** দেখে নাও, যেমন [সব ইনপুটেই অথরাইজেশন ঘোষণা করো](/tips/tip-input-says-who) এবং [সব টেস্ট এক বাইনারিতে রাখো](/tips/tip-one-test-program)।

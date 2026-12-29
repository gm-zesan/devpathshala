---
id: "routing-for-laravel-developers"
slug: "routing-for-laravel-developers"
locale: "bn"
translation_key: "routing-for-laravel-developers"
title_bn: "Laravel Rust-এ রাউটিং: টাইপড প্যারামিটার, মডেল বাইন্ডিং ও হ্যান্ডলার লিংকিং"
title_en: "Routing in Laravel Rust for Laravel Developers"
summary_bn: "Laravel PHP-এর web.php/api.php অভিজ্ঞতাকে কাজে লাগিয়ে Laravel Rust (v0.7.0)-এ টাইপড Params<T>, enum প্যারামিটার, স্কোপড মডেল বাইন্ডিং, route! ম্যাক্রো এবং ওয়েবহুক গ্রুপ শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "routing"
tags: ["routing", "handlers", "middleware", "model-binding", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 8
prerequisites: ["getting-started-with-laravel-rust", "rust-basics-for-laravel-developers"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Routing"
    url: "https://laravel.com/rust/docs/routing"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Handlers"
    url: "https://laravel.com/rust/docs/handlers"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Middleware"
    url: "https://laravel.com/rust/docs/middleware"
    kind: "official-docs"
  - label: "Laravel Rust Official Upgrade Guide (v0.2.0 - v0.7.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Rust-এ রাউটিং: টাইপড প্যারামিটার, মডেল বাইন্ডিং ও হ্যান্ডলার লিংকিং

Laravel PHP-তে আমরা `routes/web.php` আর `routes/api.php` দিয়ে কাজ করে অভ্যস্ত। Laravel Rust-এও ঠিক তেমনই `src/routes/web.rs` এবং `src/routes/api.rs` আছে, তবে দুটি বড় উন্নতি ঘটেছে:

1. রাউট প্যারামিটারের ভ্যালিডেশন রেজেক্স (`whereNumber`) দিয়ে নয়, সরাসরি **Rust টাইপ (`Params<u64>`, `enum`)** দিয়ে হয়।
2. স্ট্রিং-ভিত্তিক রাউট নামের (`route('parcels.show')`) বদলে সরাসরি **হ্যান্ডলার ফাংশন (`route!(parcels::show, &parcel)?`)** দিয়ে লিংক তৈরি হয়, ফলে টাইপো বা ভাঙা লিংক কম্পাইল-টাইমেই ধরা পড়ে।

## কী শিখবে

- `src/app.rs`-এ `web`, `api`, `api_prefix` এবং কাস্টম `routes` (যেমন ওয়েবহুক) রেজিস্টার করা
- `Params<u64>`, অপশনাল প্যারামিটার (`{year?}`), ওয়াইল্ডকার্ড (`{*path}`) এবং `enum` দিয়ে অটোমেটিক 404 ভ্যালিডেশন
- রুট মডেল বাইন্ডিং, কাস্টম ট্র্যাকিং কোড (`{parcel:tracking_code}`) ও v0.4.0+ স্কোপড বাইন্ডিং নিয়ম
- `route!`, `redirect!`, `resource!` এবং `laravel route:list` ফিল্টার দিয়ে রাউট ইন্সপেক্ট করা

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| রাউট ফাইল | `routes/web.php`, `routes/api.php` | `src/routes/web.rs`, `src/routes/api.rs` |
| সংখ্যা প্যারামিটার | `->whereNumber('id')` | `Params(id): Params<u64>` (ভুল হলে অটো 404) |
| কাস্টম কী বাইন্ডিং | `/parcels/{parcel:tracking_code}` | `/parcels/{parcel:tracking_code}` + `parcel: Parcel` |
| ইউআরএল জেনারেট | `route('parcels.show', $parcel)` | `route!(parcels::show, &parcel)?` |
| রিডাইরেক্ট | `redirect()->route('parcels.show', $parcel)` | `redirect!(parcels::show, &parcel)` |
| রিসোর্স রাউট | `Route::resource('parcels', ...)` | `resource!(route, "parcels", parcels)` |
| রাউট লিস্ট | `php artisan route:list` | `laravel route:list --handler=parcels -v` |

```php
// Laravel PHP - routes/web.php
Route::get('/parcels/{parcel:tracking_code}', [ParcelController::class, 'show'])
    ->name('parcels.show');
```

```rust
// Laravel Rust (v0.7.0) - src/routes/web.rs
use laravel::prelude::*;
use crate::http::handlers::parcels;

pub fn routes(route: &mut Router) {
    route.get("/parcels/{parcel:tracking_code}", parcels::show);
}
```

## রিকোয়েস্ট লাইফসাইকেল: রাউটার থেকে হ্যান্ডলার

```mermaid
flowchart LR
    REQ["HTTP Request: GET /parcels/DC-9021"] --> MATCH["Router Segment Match (Fixed > Param > Wildcard)"]
    MATCH --> MW["Middleware Group (web / api / custom)"]
    MW --> EXT["Typed Extractors (Params<T>, Model Binding, Valid<T>)"]
    EXT -->|Parse ব্যর্থ / মডেল না পেলে| E404["404 Not Found (হ্যান্ডলার রানই হয় না)"]
    EXT -->|সফল| HND["Async Handler (parcels::show)"]
    HND --> RES["Response (Inertia / Json / Redirect)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| রাউটিং পদ্ধতি | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `routing.web(...)` | সেশন, কুকি ও CSRF দরকার এমন ওয়েব পেজ / ড্যাশবোর্ড | থার্ড-পার্টি পেমেন্ট বা কুরিয়ার ওয়েবহুক |
| `routing.api(...)` | স্টেটলেস REST API (`/api` বা কাস্টম `api_prefix`, অটো JSON 404) | ব্রাউজার ফর্ম যেখানে CSRF প্রটেকশন লাগবে |
| `routing.routes(...)` | ওয়েবহুক বা হেলথ এন্ডপয়েন্ট যেখানে নিজের মিডলওয়্যার দিতে চাও | সাধারণ ইউজার-ফেসিং পেজে |
| `Params<Enum>` | নির্দিষ্ট কয়েকটি ভ্যালু (যেমন `dhaka`, `chattogram`, `sylhet`) | ডাইনামিক ডেটাবেস স্লাগ (সেখানে মডেল বাইন্ডিং ব্যবহার করো) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন: DeshCourier রাউট আর্কিটেকচার

### ধাপ ১: `src/app.rs`-এ রাউট গ্রুপ রেজিস্টার করো

```rust
// src/app.rs
use crate::routes;

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_routing(|routing, config| {
            routing
                .web(routes::web::routes)
                .api(routes::api::routes)
                .api_prefix("/api/v1")
                .routes(routes::webhooks::routes)
                .health("/up");

            if config.app.debug {
                routing.web(routes::debug::routes);
            }
        })
}
```

### ধাপ ২: টাইপড প্যারামিটার, `enum` এবং অপশনাল সেগমেন্ট

DeshCourier-এ আমরা নির্দিষ্ট জোন অনুযায়ী হাব খুঁজতে `enum` প্যারামিটার ব্যবহার করব। কেউ `/hubs/mars` দিলে হ্যান্ডলার রান হওয়ার আগেই Laravel `404` পাঠিয়ে দেবে!

```rust
// src/http/handlers/hubs.rs
use laravel::prelude::*;
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DeliveryZone {
    Dhaka,
    Chattogram,
    Sylhet,
    Rajshahi,
}

pub async fn by_zone(Params(zone): Params<DeliveryZone>) -> laravel::Result<Json<Vec<Hub>>> {
    let hubs = Hub::query().filter(Hub::zone.eq(zone)).get().await?;
    Ok(Json(hubs))
}
```

অপশনাল প্যারামিটার (`?`) সবসময় URI-এর শেষে বসে এবং `Option<T>` হিসেবে রিসিভ হয়:

```rust
// route.get("/reports/{year?}/{month?}", reports::monthly);
#[derive(Deserialize)]
pub struct ReportParams {
    year: Option<u16>,
    month: Option<u8>,
}

pub async fn monthly(Params(p): Params<ReportParams>) -> String {
    match p.year {
        Some(y) => format!("DeshCourier রিপোর্ট: {y}, মাস: {:?}", p.month),
        None => "সর্বমোট রিপোর্ট".to_owned(),
    }
}
```

> [!TIP]
> সেগমেন্ট অগ্রাধিকার নিয়ে দুশ্চিন্তা নেই: ফিক্সড সেগমেন্ট (`/parcels/create`) সবসময় প্যারামিটার (`/parcels/{parcel}`)-এর চেয়ে অগ্রাধিকার পায়, আর প্যারামিটার পায় ওয়াইল্ডকার্ড (`{*path}`)-এর চেয়ে।

### ধাপ ৩: মডেল বাইন্ডিং, স্কোপড নেস্টেড রাউট ও ওয়েবহুক

```rust
// src/routes/web.rs
use laravel::prelude::*;
use laravel::http::middleware::PreventRequestForgery;
use crate::http::handlers::{hubs, merchants, parcels, webhooks};

pub fn routes(route: &mut Router) {
    // ট্র্যাকিং কোড দিয়ে সরাসরি পার্সেল বাইন্ড
    route.get("/track/{parcel:tracking_code}", parcels::track);
    route.get("/hubs/{zone}", hubs::by_zone);

    // মার্চেন্টের অধীনে স্কোপড পার্সেল রাউট
    route.get(
        "/merchants/{merchant}/parcels/{parcel:tracking_code}",
        merchants::parcels::show,
    );

    // ওয়েবহুক গ্রুপ থেকে CSRF বাদ দেওয়া (সিগনেচার হ্যান্ডলারে যাচাই করতে হবে)
    route
        .prefix("/webhooks")
        .without_middleware::<PreventRequestForgery>()
        .group(|route| {
            route.post("/bkash", webhooks::bkash);
            route.post("/sslcommerz", webhooks::sslcommerz);
        });
}
```

> [!NOTE]
> **ভার্সন নোট (v0.3.0, v0.4.0 ও v0.6.0 আপডেট):**
> - **v0.3.0+**: Fallback রাউট শুধু `GET` ও `HEAD` হ্যান্ডেল করে, আর `api.rs` রেজিস্টার করলে অজানা API URL-এ অটোমেটিক JSON `404` (`{"message":"Not Found"}`) রিটার্ন হয়।
> - **v0.4.0+**: `/merchants/{merchant}/parcels/{parcel:tracking_code}`-এর মতো নেস্টেড স্কোপড বাইন্ডিংয়ে `Merchant` ও `Parcel`-এর মধ্যে রিলেশনশিপ না থাকলে রানটাইমে `500` এরর দেয়। সম্পর্কহীন মডেলের ক্ষেত্রে `.without_scoped_bindings()` কল করো।
> - **v0.6.0+**: রিসোর্স রাউটের ইংরেজি singularization আপডেট হয়েছে (যেমন `media` -> `{medium}`, `caches` -> `{cache}`, `data` -> `{data}`)।

### ধাপ ৪: নাম ছাড়াই সেফ লিংক তৈরি ও রাউট লিস্ট দেখা

```rust
// হ্যান্ডলারের ভেতরে:
let tracking_url = route!(parcels::track, &parcel)?;
let response = redirect!(parcels::track, &parcel);
```

টার্মিনালে নির্দিষ্ট হ্যান্ডলারের রাউট ও মিডলওয়্যার দেখতে:

```bash
laravel route:list --handler=parcels -v
laravel route:list --path=webhooks --json
```

## প্রোডাকশন গটচা ও ডিবাগিং

1. **নেস্টেড রাউটে `500 Internal Server Error` (কিন্তু কোড কম্পাইল হয়েছে):**
   - **কারণ:** v0.4.0+ এ `/merchants/{merchant}/parcels/{parcel:tracking_code}` স্কোপড বাইন্ডিং হিসেবে চলে, কিন্তু মডেল দুটির মধ্যে `#[has_many]` / `#[belongs_to]` রিলেশনশিপ ডিফাইন করা নেই।
   - **সমাধান:** মডেলে রিলেশনশিপ যোগ করো, অথবা দুটি মডেল সম্পর্কহীন হলে রাউটে `.without_scoped_bindings()` দাও।

2. **`without_middleware` দিয়ে গ্লোবাল মিডলওয়্যার বাদ দেওয়া যাচ্ছে না:**
   - **কারণ:** গ্লোবাল মিডলওয়্যার রাউট ম্যাচ হওয়ার আগেই চলে, তাই রুট লেভেলে `without_middleware` কাজ করে না।
   - **সমাধান:** গ্লোবাল মিডলওয়্যার বদলাতে `src/app.rs`-এর মিডলওয়্যার কনফিগারেশন থেকে কাস্টমাইজ করো।

3. **`route!(parcels::show, 1)?` কম্পাইল হচ্ছে না:**
   - **কারণ:** হ্যান্ডলারের নাম বদলেছ বা `use laravel::prelude::*;` ইমপোর্ট করোনি।
   - **সমাধান:** ফাংশন পাথ ঠিক করো - এটাই Rust-এর সুবিধা, ভাঙা লিংক প্রোডাকশনে যাওয়ার আগেই ধরা পড়ে!

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `src/routes/api.rs`-এ দুটি রাউট যোগ করো:
1. `GET /zones/{zone}/rates` যা `DeliveryZone` enum প্যারামিটার নেবে।
2. `POST /parcels` যা নতুন পার্সেল তৈরি করে `route!(parcels::track, &parcel)?` দিয়ে ট্র্যাকিং লিংক JSON-এ রিটার্ন করবে।
শেষে `laravel route:list --path=api -v` চালিয়ে ভেরিফাই করো।

<details>
<summary>সমাধানের হিন্ট দেখো</summary>

```rust
// src/routes/api.rs
use laravel::prelude::*;
use crate::http::handlers::{hubs, parcels};

pub fn routes(route: &mut Router) {
    route.get("/zones/{zone}/rates", hubs::rates);
    route.post("/parcels", parcels::api_store);
}
```
`api_prefix("/api/v1")` দেওয়া থাকলে এই দুটি `/api/v1/zones/{zone}/rates` ও `/api/v1/parcels` হিসেবে রেজিস্টার হবে।

</details>

## পরবর্তী ধাপ

রাউট থেকে সরাসরি মডেল বাইন্ড করার পর এবার চলো Eloquent-এর অভ্যাসগুলো Laravel Rust-এর টাইপড মডেলে নিয়ে আসি: [Eloquent ডেভেলপারদের জন্য টাইপড মডেল](/content/guide/typed-models-for-eloquent-developers.md)।

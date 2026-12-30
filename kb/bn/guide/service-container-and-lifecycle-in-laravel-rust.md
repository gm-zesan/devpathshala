---
id: "service-container-and-lifecycle-in-laravel-rust"
slug: "service-container-and-lifecycle-in-laravel-rust"
locale: "bn"
translation_key: "service-container-and-lifecycle-in-laravel-rust"
title_bn: "Laravel Rust-এ সার্ভিস কন্টেইনার ও রিকোয়েস্ট লাইফসাইকেল: #[singleton], #[bind] ও Inject<T>"
title_en: "Service Container and Request Lifecycle in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ অ্যাপ্লিকেশন বুট লাইফসাইকেল, #[singleton] বনাম #[bind], ট্রেইট কন্ট্রাক্ট (dyn Trait), Inject<T> এক্সট্র্যাক্টর এবং টেস্টে সার্ভিস সোয়াপ শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "getting-started"
tags: ["container", "lifecycle", "dependency-injection", "singleton", "architecture", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["getting-started-with-laravel-rust", "rust-basics-for-laravel-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Request Lifecycle"
    url: "https://laravel.com/rust/docs/lifecycle"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Service Container"
    url: "https://laravel.com/rust/docs/container"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/container.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/container.md"
    kind: "github"
---

## কী শিখবে

- Laravel PHP-এর প্রতি-রিকোয়েস্ট বুট বনাম Laravel Rust-এর একবার-বুট (long-lived process) লাইফসাইকেল কীভাবে কাজ করে।
- `src/app.rs`-এ `app.singleton()`, `app.bind()`, `app.instance()` এবং সরাসরি সার্ভিস ফাইলে `#[singleton]` / `#[bind]` অ্যাট্রিবিউট ব্যবহার করার নিয়ম।
- `async_trait` দিয়ে ট্রেইট কন্ট্রাক্ট (`Arc<dyn Trait>` ও `#[singleton(as = dyn Trait)]`) বানানো যাতে DeshCourier-এর পেমেন্ট বা ম্যাপ প্রোভাইডার সহজে বদলানো যায়।
- হ্যান্ডলারে `Inject<T>` এবং হ্যান্ডলারের বাইরে `laravel::resolve::<T>().await` দিয়ে সার্ভিস পাওয়া।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| বিষয় | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| অ্যাপ বুট কখন হয় | প্রতি HTTP রিকোয়েস্টে (Octane ছাড়া) | বাইনারি চালু হলে একবারই (`app::configure().run()`) |
| সিঙ্গলটন রেজিস্ট্রেশন | `$this->app->singleton(Stripe::class, ...)` | `app.singleton(async |app| ...)` অথবা `#[singleton]` |
| প্রতিবার নতুন ইনস্ট্যান্স | `$this->app->bind(...)` | `app.bind(async |app| ...)` অথবা `#[bind]` |
| ইন্টারফেস বাইন্ডিং | `$this->app->singleton(Geocoder::class, Mapbox::class)` | `#[singleton(as = dyn Geocoder)]` বা `app.singleton_as(...)` |
| হ্যান্ডলারে ইনজেকশন | কনস্ট্রাক্টর বা মেথড টাইপ-হিন্ট | `Inject<T>` বা `Inject<dyn Trait>` |
| যেকোনো জায়গায় রিজলভ | `app(Stripe::class)` | `laravel::resolve::<Stripe>().await?` |

## রিকোয়েস্ট ও অ্যাপ্লিকেশন লাইফসাইকেল

PHP-FPM-এ প্রতিটি রিকোয়েস্টের জন্য নতুন করে কন্টেইনার তৈরি হয় এবং রিকোয়েস্ট শেষে মেমোরি পরিষ্কার হয়ে যায়। Laravel Rust-এ বাইনারি একবার চালু হয়ে দীর্ঘ সময় চলে (Tokio অ্যাসিঙ্ক রানটাইমে)। সার্ভিসগুলো `Arc<T>` হিসেবে সব রিকোয়েস্টের মধ্যে শেয়ার হয়, তাই কোনো মিউটেবল রিকোয়েস্ট-স্পেসিফিক ডেটা সিঙ্গলটনের ভেতর রাখলে অন্য ইউজারের ডেটার সাথে মিশে যাবে।

```mermaid
flowchart TD
    A["main(): app::configure().run()"] --> B["1. Config ও .env লোড"]
    B --> C["2. Package Providers register()"]
    C --> D["3. App #[singleton]/#[bind] ও src/app.rs কলব্যাক"]
    D --> E["4. Validation (রুট কনফ্লিক্ট ও env চেক)"]
    E --> F["5. Provider boot() ও booted() হুক"]
    F --> G["HTTP Kernel: রিকোয়েস্ট গ্রহণ"]
    G --> H["Global Middleware -> Router -> Route Middleware"]
    H --> I["Handler (Extractors ও Inject#lt;T#gt; রিজলভ)"]
    I --> J["Response পাঠানো"]
```

> [!NOTE]
> `boot()` চলার সময় Laravel সব সার্ভিস একসাথে তৈরি করে না। সার্ভিসগুলো lazy ভাবে তৈরি হয়, অর্থাৎ প্রথম যে রিকোয়েস্ট বা কমান্ড `Inject<T>` চায়, তখনই ফ্যাক্টরি রান হয়। বুটের সময়েই কোনো সার্ভিস তৈরি ও যাচাই করতে চাইলে `src/app.rs`-এ `.booted(async |app| { ... })` কলব্যাকে `app.resolve::<T>().await?` কল করো।

## কখন ব্যবহার করবে, কখন করবে না

| প্যাটার্ন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `#[singleton]` / `app.singleton()` | HTTP ক্লায়েন্ট, পেমেন্ট গেটওয়ে, ম্যাপ/জিওকোডার বা কানেকশন পুল যাদের স্টেট শেয়ার করা নিরাপদ | রিকোয়েস্ট-ভিত্তিক ইউজার বা টেন্যান্ট ডেটা ধরে রাখার জন্য |
| `#[bind]` / `app.bind()` | প্রতি রিজলভে নতুন অবজেক্ট দরকার হলে, যেমন `context::get("merchant_id")` থেকে টেন্যান্ট রিপোর্ট জেনারেটর | ভারী কানেকশন বা TCP পুল তৈরিতে (প্রতি রিকোয়েস্টে ওভারহেড হবে) |
| `#[singleton(as = dyn Trait)]` | এক্সটার্নাল প্রোভাইডার (bKash বনাম SSLCommerz, Mapbox বনাম Google Maps) টেস্টে ফ্যাক্টরি সোয়াপ করতে চাইলে | অ্যাপের অভ্যন্তরীণ সিম্পল সার্ভিস যার দ্বিতীয় কোনো ইমপ্লিমেন্টেশন নেই |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `#[singleton]` দিয়ে সার্ভিস রেজিস্টার করা

ধরো DeshCourier-এর পার্সেল ক্যাশ-অন-ডেলিভারি (COD) পেমেন্ট লিংক তৈরি করার জন্য একটি `SslCommerz` সার্ভিস আছে। `src/app.rs` বড় না করে সরাসরি `src/services/sslcommerz.rs` ফাইলেই `#[singleton]` দিয়ে ফ্যাক্টরি লিখতে পারো:

```rust
// src/services/sslcommerz.rs
use laravel::config::Section;
use laravel::container::singleton;
use laravel::http::client;
use serde_json::json;

#[derive(Clone, Section)]
pub struct SslCommerzConfig {
    #[env("SSLCOMMERZ_STORE_ID", required)]
    pub store_id: String,
    #[env("SSLCOMMERZ_STORE_PASS", required)]
    pub store_pass: String,
}

pub struct SslCommerz {
    store_id: String,
    store_pass: String,
}

impl SslCommerz {
    pub fn new(store_id: &str, store_pass: &str) -> Self {
        Self {
            store_id: store_id.to_owned(),
            store_pass: store_pass.to_owned(),
        }
    }

    pub async fn init_cod_payment(&self, tracking_code: &str, amount_bdt: u64) -> laravel::Result<String> {
        let response: serde_json::Value = client::post("https://sandbox.sslcommerz.com/gwprocess/v4/api.php")
            .json(json!({
                "store_id": self.store_id,
                "store_passwd": self.store_pass,
                "tran_id": tracking_code,
                "total_amount": amount_bdt,
                "currency": "BDT",
            }))
            .ensure_successful()
            .await?
            .json()?;

        Ok(response["GatewayPageURL"].as_str().unwrap_or_default().to_owned())
    }
}

#[singleton]
async fn sslcommerz(config: Section<SslCommerzConfig>) -> laravel::Result<SslCommerz> {
    Ok(SslCommerz::new(&config.store_id, &config.store_pass))
}
```

> [!TIP]
> Rust শুধুমাত্র ডিক্লেয়ার করা মডিউলই কম্পাইল করে। তাই `src/lib.rs`-এ `pub mod services;` এবং `src/services/mod.rs`-এ `pub mod sslcommerz;` ডিক্লেয়ার না করলে Laravel `#[singleton]` ফাংশনটি খুঁজে পাবে না।

### ধাপ ২: `src/app.rs`-এ ম্যানুয়াল বাইন্ডিং ও `#[bind]`

যদি আগে থেকেই তৈরি কোনো ভ্যালু (যেমন ফিক্সড প্রাইসিং ক্যালকুলেটর) রেজিস্টার করতে চাও তবে `app.instance(...)` ব্যবহার করো, আর প্রতি রিকোয়েস্টের কনটেক্সট অনুযায়ী নতুন সার্ভিস চাইলে `#[bind]` বা `app.bind(...)` ব্যবহার করো:

```rust
// src/app.rs
use laravel::Application;
use laravel::context;
use laravel::foundation::ApplicationBuilder;

use crate::services::pricing::ZonePricing;
use crate::services::reports::MerchantReportBuilder;

pub fn configure() -> ApplicationBuilder {
    Application::configure().with_services(|app| {
        // আগে তৈরি করা ইনস্ট্যান্স সরাসরি রেজিস্টার
        app.instance(ZonePricing::dhaka_default());

        // প্রতি রিজলভে নতুন ইনস্ট্যান্স তৈরি হবে
        app.bind(async |_app| {
            let merchant_id: Option<String> = context::get("merchant_id");
            Ok(MerchantReportBuilder::new(merchant_id))
        });
    })
}
```

### ধাপ ৩: ট্রেইট কন্ট্রাক্ট (`dyn Trait`) ও `Inject<dyn Trait>`

DeshCourier-এ হাব থেকে কাস্টমারের ঠিকানার দূরত্ব মাপার জন্য যদি `DistanceCalculator` ট্রেইট রাখো, তাহলে প্রোডাকশনে `BarikoiMaps` আর টেস্টে ফেক ক্যালকুলেটর বসানো একদম সহজ:

```rust
// src/services/distance.rs
use async_trait::async_trait;
use laravel::config::Section;
use laravel::container::singleton;

#[async_trait]
pub trait DistanceCalculator: Send + Sync {
    async fn road_km(&self, from_hub: &str, to_address: &str) -> laravel::Result<f64>;
}

#[derive(Clone, Section)]
pub struct BarikoiConfig {
    #[env("BARIKOI_API_KEY", required)]
    pub api_key: String,
}

pub struct BarikoiMaps {
    api_key: String,
}

impl BarikoiMaps {
    pub fn new(api_key: &str) -> Self {
        Self { api_key: api_key.to_owned() }
    }
}

#[async_trait]
impl DistanceCalculator for BarikoiMaps {
    async fn road_km(&self, _from_hub: &str, _to_address: &str) -> laravel::Result<f64> {
        // Barikoi routing API কল করে দূরত্ব বের করো
        let _ = &self.api_key;
        Ok(12.4)
    }
}

#[singleton(as = dyn DistanceCalculator)]
async fn barikoi_maps(config: Section<BarikoiConfig>) -> laravel::Result<BarikoiMaps> {
    Ok(BarikoiMaps::new(&config.api_key))
}
```

এবার যেকোনো হ্যান্ডলারে `Inject<dyn DistanceCalculator>` নিলে Laravel নিজেই `Arc<dyn DistanceCalculator>` ইনজেক্ট করে দেবে। আর হ্যান্ডলারের বাইরে (যেমন শিডিউলড টাস্কে) `laravel::resolve` ব্যবহার করবে:

```rust
use laravel::prelude::*;

use crate::services::distance::DistanceCalculator;

pub async fn estimate(
    distance: Inject<dyn DistanceCalculator>,
) -> laravel::Result<String> {
    let km = distance.road_km("Dhaka-Motijheel", "Uttara Sector 7").await?;
    Ok(format!("Estimated distance: {km:.1} km"))
}

pub async fn background_check() -> laravel::Result<f64> {
    let distance = laravel::resolve::<dyn DistanceCalculator>().await?;
    distance.road_km("Chattogram-Agrabad", "GEC Circle").await
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`Send + Sync` ছাড়া ট্রেইট কম্পাইল হবে না:** কন্টেইনারে রাখা প্রতিটি সার্ভিস Tokio-এর একাধিক ওয়ার্কার থ্রেড থেকে অ্যাক্সেস হতে পারে। তাই ট্রেইটে অবশ্যই `Send + Sync` বাউন্ড রাখতে হবে।
- **মডিউল ডিক্লেয়ার করতে ভুলে যাওয়া:** `#[singleton]` লিখে রানটাইমে সার্ভিস না পেলে প্রথমেই চেক করো ফাইলটি `mod.rs` এবং `src/lib.rs`-এ যুক্ত আছে কিনা।
- **`#[singleton]`-এ মিউটেবল রিকোয়েস্ট স্টেট রাখা:** PHP-র মতো সিঙ্গলটনে `current_user` বা `current_merchant` সেভ কোরো না। রিকোয়েস্ট-স্কোপড ডেটার জন্য `laravel::context` ব্যবহার করো।
- **বুট টাইমে কানেকশন ফেইল ধরতে না পারা:** কন্টেইনার lazy হওয়ায় ভুল ক্রেডেনশিয়াল বা ডাউন সার্ভিস প্রথম রিকোয়েস্টে ধরা পড়তে পারে। জরুরি সার্ভিস হলে `.booted()` হুকের ভেতর `app.resolve::<T>().await?` কল করে স্টার্টআপেই যাচাই করে নাও।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য একটি `CourierSmsGateway` ট্রেইট তৈরি করো যেখানে `async fn send_otp(&self, phone: &str, code: &str) -> laravel::Result<()>` মেথড থাকবে।
1. `SslWirelessGateway` স্ট্রাক্টের জন্য ট্রেইটটি ইমপ্লিমেন্ট করে `#[singleton(as = dyn CourierSmsGateway)]` দিয়ে রেজিস্টার করো।
2. একটি হ্যান্ডলারে `Inject<dyn CourierSmsGateway>` দিয়ে OTP পাঠাও।
3. একটি `#[laravel::test]` লিখে ফিক্সড ফেক গেটওয়ে সোয়াপ করে কোনো আসল HTTP কল ছাড়াই হ্যান্ডলারটি টেস্ট করো।

## পরবর্তী ধাপ

- রিকোয়েস্ট এক্সট্র্যাক্টর, কোয়েরি স্ট্রিং ও স্ট্রিমিং রেসপন্স শিখতে পড়ো: [Laravel Rust-এ রিকোয়েস্ট ও রেসপন্স](/laravel-rust/requests-and-responses-in-laravel-rust)
- রাউটিং ও হ্যান্ডলারের বেসিক ঝালিয়ে নিতে পড়ো: [Laravel Rust-এ রাউটিং](/laravel-rust/routing-for-laravel-developers)

---
id: "http-client-in-laravel-rust"
slug: "http-client-in-laravel-rust"
locale: "bn"
translation_key: "http-client-in-laravel-rust"
title_bn: "Laravel Rust-এ HTTP Client: রিট্রাই, টাইমআউট, SSE স্ট্রিমিং, ডেডিকেটেড ক্লায়েন্ট ও client::fake()"
title_en: "HTTP Client in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::http::client দিয়ে JSON ও ফর্ম রিকোয়েস্ট, exponential backoff রিট্রাই, ensure_successful(), SSE স্ট্রিমিং, কাস্টম Client এবং client::fake() টেস্টিং শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "api"
tags: ["http-client", "api", "retries", "testing", "faking", "sse", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["service-container-and-lifecycle-in-laravel-rust", "testing-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - HTTP Client"
    url: "https://laravel.com/rust/docs/http-client"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/http-client.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/http-client.md"
    kind: "github"
---

## কী শিখবে

- `laravel::http::client` দিয়ে `get`, `post`, `token()`, `url_parameters()`, `query()` এবং `json()` রিকোয়েস্ট পাঠানো।
- `timeout()`, `total_timeout()`, `Backoff::exponential()` এবং `retry_when()` দিয়ে নির্ভরযোগ্য পার্টনার ওয়েবহুক ও API কল লেখা।
- `ensure_successful()` দিয়ে 4xx/5xx এরর ধরা এবং `stream().await?.events()` দিয়ে আপস্ট্রিম SSE স্ট্রিম পড়া।
- `Client::new()` দিয়ে ডেডিকেটেড সার্ভিস ক্লায়েন্ট বানানো এবং টেস্টে `let http = client::fake()` দিয়ে নেটওয়ার্ক কল ফেক ও অ্যাসার্ট করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP (`Http::`) | Laravel Rust (v0.7.0 `laravel::http::client`) |
|---|---|---|
| GET + Bearer টোকেন | `Http::withToken($k)->get($url)->json()` | `client::get(url).token(&k).await?.json()?` |
| 4xx/5xx-এ এরর ছোড়া | `->throw()` | `.ensure_successful().await?` |
| রিট্রাই ও ব্যাকঅফ | `->retry(3, 100)` | `.retry(3, Backoff::exponential(100.milliseconds()))` |
| মোট টাইমআউট বাজেট | ম্যানুয়ালি ক্যালকুলেট করতে হয় | `.timeout(2.seconds()).total_timeout(5.seconds())` |
| টেস্টে ফেক করা | `Http::fake(['api/*' => ...])` | `let http = client::fake().with("api/*", ...);` |
| সিকোয়েন্স রেসপন্স | `Http::sequence()->push(...)` | `client::sequence().push(503).push(json!({...}))` |

## আউটবাউন্ড HTTP রিকোয়েস্ট ও রিট্রাই ফ্লো

```mermaid
flowchart LR
    A["Handler / Job"] --> B["client::post(url).token().json()"]
    B --> C["before_sending() হুক"]
    C --> D["Timeout + Exponential Backoff Retry"]
    D --> E{"ensure_successful()?"}
    E -->|"2xx OK"| F["response.json#lt;T#gt;()"]
    E -->|"4xx / 5xx বা Connection Error"| G["client::Error রিটার্ন"]
```

## কখন ব্যবহার করবে, কখন করবে না

| অপশন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `client::get/post()` (ডিফল্ট ক্লায়েন্ট) | এক-দুটি সাধারণ API কল বা দ্রুত প্রোটোটাইপ | যখন কোনো থার্ড-পার্টি API-র আলাদা টাইমআউট, `user_agent` বা বেস হেডার লাগে |
| ডেডিকেটেড `Client::new()` + `#[singleton]` | পেমেন্ট গেটওয়ে (bKash/SSLCommerz) বা পার্টনার কুরিয়ার API যাদের আলাদা টাইমআউট ও অথ হেডার দরকার | সাধারণ একটি হেলথচেক পিংয়ের জন্য |
| `retry_when()` | শুধুমাত্র কানেকশন এরর বা 5xx-এ রিট্রাই করতে চাইলে (400/422-এ নয়) | নন-আইডেমপোটেন্ট পেমেন্ট চার্জ এন্ডপয়েন্টে আইডেমপোটেন্সি কী ছাড়া |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: রিট্রাই, টাইমআউট ও `ensure_successful()` দিয়ে ওয়েবহুক পাঠানো

DeshCourier-এর পার্সেল ডেলিভার হলে মার্চেন্টের ওয়েবহুকে নোটিফাই করার সময় `timeout`, `total_timeout` ও `Backoff::exponential` একসাথে ব্যবহার করো, যাতে ধীরগতির মার্চেন্ট সার্ভার তোমার ওয়ার্কার আটকে না রাখে:

```rust
use laravel::http::client::{self, Backoff, Error};
use laravel::prelude::*;
use serde_json::json;

pub async fn notify_merchant_webhook(
    webhook_url: &str,
    secret_token: &str,
    tracking_code: &str,
) -> laravel::Result<()> {
    client::post(webhook_url)
        .token(secret_token)
        .json(json!({
            "event": "parcel.delivered",
            "tracking_code": tracking_code,
        }))
        .timeout(2.seconds())
        .retry(4, Backoff::exponential(200.milliseconds()))
        .total_timeout(6.seconds())
        .retry_when(|error, _attempt| matches!(error, Error::Connection(_)))
        .ensure_successful()
        .await?;

    Ok(())
}
```

### ধাপ ২: ডেডিকেটেড `Client` সার্ভিস বানানো

পার্টনার API-র জন্য আলাদা টাইমআউট, `user_agent` এবং `before_sending` হুকসহ ডেডিকেটেড ক্লায়েন্ট বানিয়ে কন্টেইনারে সিঙ্গলটন হিসেবে রাখো:

```rust
// src/services/partner_hub.rs
use laravel::http::client::Client;
use laravel::prelude::*;
use serde::Deserialize;

#[derive(Deserialize)]
pub struct HubStatus {
    pub code: String,
    pub capacity_percent: u8,
}

pub struct PartnerHubClient {
    http: Client,
}

impl PartnerHubClient {
    pub fn new(api_token: String) -> Self {
        let http = Client::new()
            .timeout(10.seconds())
            .connect_timeout(3.seconds())
            .user_agent("DeshCourier/1.0")
            .before_sending(move |request| request.token(&api_token));

        Self { http }
    }

    pub async fn hub_status(&self, hub_code: &str) -> laravel::Result<HubStatus> {
        let response = self
            .http
            .get("https://partner.deshcourier.test/api/hubs/{code}")
            .url_parameters([("code", hub_code)])
            .ensure_successful()
            .await?;

        Ok(response.json()?)
    }
}
```

### ধাপ ৩: টেস্টে `client::fake()` ও `client::sequence()`

টেস্টে `client::fake()`-কে অবশ্যই একটি ভ্যারিয়েবলে বাইন্ড করে রাখবে (`let http = client::fake()...`), নইলে গার্ডটি তৎক্ষণাৎ ড্রপ হয়ে আসল নেটওয়ার্ক কল হয়ে যাবে:

```rust
use laravel::http::client;
use laravel::testing::prelude::*;
use serde_json::json;

#[laravel::test]
async fn retries_transient_webhook_failure(app: Application) {
    let http = client::fake().with(
        "merchant.example.com/webhooks/*",
        client::sequence()
            .push(client::failed_connection())
            .push(503)
            .push(json!({ "received": true })),
    );

    app.post("/internal/parcels/DC-1001/deliver")
        .await
        .assert_ok();

    http.assert_sent_count(3);
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`client::fake()` ভ্যারিয়েবলে না রাখা:** `client::fake();` শুধু এভাবে লিখলে Rust রিটার্ন ভ্যালু সঙ্গে সঙ্গে ড্রপ করে দেয় এবং ফেকিং বন্ধ হয়ে যায়। সবসময় `let http = client::fake();` লেখো।
- **`ensure_successful()` ভুলে যাওয়া:** ডিফল্টভাবে 404 বা 500 স্ট্যাটাস পেলেও `client::get(...).await` `Ok(response)` রিটার্ন করে। 4xx/5xx-কে `Err` হিসেবে পেতে অবশ্যই `.ensure_successful()` চেইন করো।
- **`total_timeout()` ছাড়া `retry()`:** প্রতিটি রিট্রাইয়ে আলাদা টাইমআউট যোগ হয়ে রিকোয়েস্ট অনেকক্ষণ ঝুলে থাকতে পারে। সবসময় `total_timeout()` দিয়ে মোট সময়সীমা বেঁধে দাও।
- **রিকোয়েস্ট প্রতি নতুন `Client::new()`:** প্রতি হ্যান্ডলারে নতুন `Client::new()` বানালে TLS ও TCP কানেকশন পুল রিইউজ হয় না। ক্লায়েন্টটি একবার বানিয়ে `#[singleton]` বা `app.instance()`-এ রাখো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য একটি `BkashClient` সার্ভিস লেখো যা `Client::new()` দিয়ে `timeout(8.seconds())` এবং `user_agent("DeshCourier-Billing/1.0")` সেট করে।
1. `verify_payment(&self, trx_id: &str)` মেথড লেখো যা `ensure_successful()` সহ JSON ডিকোড করে।
2. একটি `#[laravel::test]` লিখে `client::fake().with("tokenized.pay.bka.sh/*", ...)` দিয়ে 200 এবং 402 দুই কেসই টেস্ট করো।

## পরবর্তী ধাপ

- API এন্ডপয়েন্ট ও লগইন সুরক্ষায় রেট লিমিটিং শিখতে পড়ো: [Laravel Rust-এ রেট লিমিটিং](/laravel-rust/rate-limiting-in-laravel-rust)
- HTTP ফেকিংয়ের কুইক টিপ দেখো: [HTTP কল ফেক করতে client::fake() ভ্যারিয়েবলে রাখো](/laravel-rust/tip-fake-the-network)

---
id: "http-client-in-laravel-rust"
slug: "http-client-in-laravel-rust"
locale: "en"
translation_key: "http-client-in-laravel-rust"
title_bn: "Laravel Rust-এ HTTP Client: রিট্রাই, টাইমআউট, SSE স্ট্রিমিং, ডেডিকেটেড ক্লায়েন্ট ও client::fake()"
title_en: "HTTP Client in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::http::client দিয়ে JSON ও ফর্ম রিকোয়েস্ট, exponential backoff রিট্রাই, ensure_successful(), SSE স্ট্রিমিং, কাস্টম Client এবং client::fake() টেস্টিং শেখো।"
summary_en: "Learn laravel::http::client in Laravel Rust (v0.7.0): JSON and form requests, exponential backoff retries, ensure_successful(), SSE streaming, dedicated Client singletons, and client::fake() testing."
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

## What You Will Learn

- Sending `get`, `post`, `token()`, `url_parameters()`, `query()`, and `json()` requests with `laravel::http::client`.
- Building resilient partner API and webhook calls with `timeout()`, `total_timeout()`, `Backoff::exponential()`, and `retry_when()`.
- Catching 4xx/5xx failures with `ensure_successful()` and consuming upstream SSE streams via `stream().await?.events()`.
- Building dedicated `Client::new()` singletons and faking/asserting HTTP traffic in tests with `let http = client::fake()`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP (`Http::`) | Laravel Rust (v0.7.0 `laravel::http::client`) |
|---|---|---|
| GET + Bearer token | `Http::withToken($k)->get($url)->json()` | `client::get(url).token(&k).await?.json()?` |
| Throw on 4xx/5xx | `->throw()` | `.ensure_successful().await?` |
| Retry with backoff | `->retry(3, 100)` | `.retry(3, Backoff::exponential(100.milliseconds()))` |
| Total timeout cap | Calculated manually | `.timeout(2.seconds()).total_timeout(5.seconds())` |
| Fake in tests | `Http::fake(['api/*' => ...])` | `let http = client::fake().with("api/*", ...);` |
| Sequence responses | `Http::sequence()->push(...)` | `client::sequence().push(503).push(json!({...}))` |

## Outbound HTTP & Retry Flow

```mermaid
flowchart LR
    A["Handler / Job"] --> B["client::post(url).token().json()"]
    B --> C["before_sending() hook"]
    C --> D["Timeout + Exponential Backoff Retry"]
    D --> E{"ensure_successful()?"}
    E -->|"2xx OK"| F["response.json#lt;T#gt;()"]
    E -->|"4xx / 5xx or Connection Error"| G["Return client::Error"]
```

## When to Use Each Pattern

| Option | When to Use | When to Avoid |
|---|---|---|
| Default `client::get/post()` | Occasional API calls or quick prototypes | Third-party APIs requiring custom timeouts, `user_agent`, or auth hooks |
| Dedicated `Client::new()` + `#[singleton]` | Payment gateways (bKash/SSLCommerz) or partner courier APIs | One-off health pings |
| `retry_when()` | Retrying only connection errors or 5xx (never 400/422 validation errors) | Non-idempotent payment charge endpoints without an idempotency key |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Resilient Webhooks with Retries, Timeouts, and `ensure_successful()`

When DeshCourier notifies a merchant webhook on parcel delivery, cap total wait time with `total_timeout` so a slow merchant endpoint cannot stall your worker:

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

### Step 2: Dedicated `Client` Service Singleton

Wrap partner API settings (`timeout`, `connect_timeout`, `user_agent`, and `before_sending`) in a dedicated struct registered as a singleton:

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

### Step 3: Testing with `client::fake()` and `client::sequence()`

Always bind `client::fake()` to a variable (`let http = client::fake()...`) so the guard stays alive for the duration of the test:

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

## Production Gotchas & Debugging

- **Dropping `client::fake()` immediately:** Calling `client::fake();` without binding it drops the guard right away and lets real HTTP requests through.
- **Forgetting `ensure_successful()`:** By default, 404 and 500 responses still return `Ok(response)`. Chain `.ensure_successful()` whenever non-2xx should fail.
- **Retrying without `total_timeout()`:** Multiple retries can multiply request latency. Always bound the entire retry loop with `total_timeout()`.
- **Creating `Client::new()` per request:** Constructing a fresh `Client` inside a handler throws away connection pooling and TLS session reuse. Register it once as a singleton.

## Mini Challenge

Create a `BkashClient` service for DeshCourier using `Client::new()` with `timeout(8.seconds())` and `user_agent("DeshCourier-Billing/1.0")`.
1. Implement `verify_payment(&self, trx_id: &str)` using `ensure_successful()` and typed JSON decoding.
2. Add a `#[laravel::test]` with `client::fake().with("tokenized.pay.bka.sh/*", ...)` covering both 200 and 402 responses.

## Next Steps

- Protect your own API endpoints with rate limiting: [Rate Limiting in Laravel Rust](/laravel-rust/rate-limiting-in-laravel-rust)
- Quick reminder on HTTP faking: [Bind client::fake() to a variable to keep HTTP calls faked](/laravel-rust/tip-fake-the-network)

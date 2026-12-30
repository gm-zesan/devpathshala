---
id: "requests-and-responses-in-laravel-rust"
slug: "requests-and-responses-in-laravel-rust"
locale: "en"
translation_key: "requests-and-responses-in-laravel-rust"
title_bn: "Laravel Rust-এ রিকোয়েস্ট ও রেসপন্স: Request, Query<T>, Redirect, File ও SSE স্ট্রিমিং"
title_en: "Requests and Responses in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ Request হেডার, কন্টেন্ট নেগোসিয়েশন, #[laravel::query], Redirect ও ফ্ল্যাশ ডেটা, File ডাউনলোড, EventStream (SSE) এবং কাস্টম IntoResponse শেখো।"
summary_en: "Master Request headers, content negotiation, #[laravel::query], Redirect with flashed data, File downloads, EventStream (SSE), and custom IntoResponse types in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "routing"
tags: ["requests", "responses", "handlers", "sse", "streaming", "file-download", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["routing-for-laravel-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Requests"
    url: "https://laravel.com/rust/docs/requests"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Responses"
    url: "https://laravel.com/rust/docs/responses"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Handlers"
    url: "https://laravel.com/rust/docs/handlers"
    kind: "official-docs"
---

## What You Will Learn

- Reading paths, client IPs, headers, `bearer_token()`, cookies, and content negotiation (`wants_json()`, `prefers()`) via `Request`.
- Parsing typed query strings cleanly with `#[laravel::query]` and `Query<T>`.
- Returning `Json`, `Redirect`, `redirect!` with flashed session messages, `File::download()`, and `EventStream` (Server-Sent Events).
- Implementing `IntoResponse` for your own reusable response types.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Headers & bearer token | `$request->header('x-hub')`, `$request->bearerToken()` | `request.header("x-hub")`, `request.bearer_token()` |
| Query filters | `$request->query('page', 1)` | `#[laravel::query]` + `Query<ParcelFilters>` |
| JSON vs HTML check | `$request->wantsJson()` | `request.wants_json()` or `request.prefers(&[...])` |
| Route redirect | `redirect()->route('parcels.show', $parcel)->with('status', ...)` | `redirect!(parcels::show, &parcel).with("status", ...)` |
| File download | `response()->download($path)->deleteFileAfterSend()` | `File::download(path).name("...").delete_after_send()` |
| Live SSE stream | `response()->eventStream(fn () => ...)` | `EventStream::channel(async move |sender| { ... })` |

## Handler Extractor & Response Pipeline

In Laravel Rust, every handler is a plain async function. Each parameter is an extractor built from the incoming request, and the return value implements `IntoResponse`.

```mermaid
flowchart LR
    A["HTTP Request"] --> B["Extractors (Params, Query, Valid, Authenticated)"]
    B --> C["Request (must be last parameter)"]
    C --> D["Async Handler Function"]
    D --> E["IntoResponse (Json / Redirect / File / EventStream)"]
    E --> F["HTTP Response"]
```

> [!WARNING]
> Because `Request` can consume the request body, it must always be the **last** argument in a handler signature (for example, `Params(id): Params<u64>, request: Request`). Putting it earlier fails at compile time.

## When to Use Each Tool

| Response / Extractor | When to Use | When to Avoid |
|---|---|---|
| `Query<T>` (`#[laravel::query]`) | Listing filters, sorting, and pagination with defaults and validation | POST/PUT payloads (use `Valid<T>` + `#[laravel::input]`) |
| `request.prefers(&[...])` | Serving HTML, JSON, or Markdown/CSV from the same URL based on `Accept` | Separate versioned REST API endpoints |
| `EventStream` (SSE) | One-way live progress updates like bulk CSV exports or AI token streams | Bidirectional real-time chat (use WebSockets instead) |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Typed Parcel Filters with `#[laravel::query]`

For the DeshCourier merchant dashboard, define a typed query struct with defaults and validation:

```rust
use laravel::prelude::*;
use laravel::time::civil::Date;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum ParcelStatus {
    Pending,
    InTransit,
    Delivered,
}

#[laravel::query]
pub struct ParcelFilters {
    #[default]
    pub q: String,
    #[default = 1]
    #[validate(min_value(1))]
    pub page: u32,
    pub status: Option<ParcelStatus>,
    pub max_cod: Option<u64>,
    pub since: Option<Date>,
}

pub async fn index(
    Query(filters): Query<ParcelFilters>,
    request: Request,
) -> laravel::Result<Response> {
    let client_ip = request.ip();
    let max_cod = filters.max_cod.unwrap_or(50_000);

    if request.wants_json() {
        return Ok(Json(serde_json::json!({
            "query": filters.q,
            "page": filters.page,
            "max_cod": max_cod,
            "ip": client_ip.to_string(),
        }))
        .into_response());
    }

    Ok(format!("Page {} for '{}' up to {} BDT", filters.page, filters.q, max_cod).into_response())
}
```

### Step 2: Redirects, Flashed Data, and File Downloads

Use the `redirect!` macro for compile-time checked route redirects and `File::download()` for temporary manifest exports:

```rust
use laravel::http::File;
use laravel::prelude::*;

use crate::http::handlers::parcels;
use crate::models::Parcel;

pub async fn after_create(parcel: Parcel) -> Redirect {
    redirect!(parcels::show, &parcel)
        .with_query([("tab", "timeline")])
        .with("status", "Parcel created and assigned to hub")
}

pub async fn download_manifest(Params(hub_id): Params<u64>) -> File {
    File::download(format!("storage/exports/hub-{hub_id}-manifest.csv"))
        .name("deshcourier-manifest.csv")
        .delete_after_send()
}
```

### Step 3: Live Export Progress with `EventStream` (SSE)

When a merchant exports 10,000 monthly COD records, stream progress events instead of polling:

```rust
use laravel::http::sse::{Event, EventStream};
use laravel::prelude::*;
use laravel::task;
use serde_json::json;

use crate::models::CodExport;

pub async fn export_progress(mut export: CodExport) -> EventStream {
    EventStream::channel(async move |sender| {
        loop {
            sender
                .send(Event::new(
                    "export-progress",
                    Json(json!({ "percent": export.percent })),
                ))
                .await?;

            if export.percent >= 100 {
                break;
            }

            task::sleep(1.seconds()).await;

            let Some(updated) = CodExport::find(export.id).await? else {
                break;
            };

            export = updated;
        }

        Ok(())
    })
}
```

### Step 4: Custom `IntoResponse` Type

Wrap repeated status codes and JSON envelopes into a clean custom type:

```rust
use laravel::http::StatusCode;
use laravel::prelude::*;
use serde::Serialize;

pub struct Accepted<T>(pub T);

impl<T: Serialize> IntoResponse for Accepted<T> {
    fn into_response(self) -> Response {
        (StatusCode::ACCEPTED, Json(self.0)).into_response()
    }
}
```

## Production Gotchas & Debugging

- **Wrong `request.ip()` behind proxies:** Behind Nginx or Cloudflare, configure trusted proxies; otherwise `request.ip()` returns `127.0.0.1` and rate limiting blocks everyone together.
- **Ignoring `request.prefetch()`:** Modern browsers prefetch hovered links. Guard analytics counters with `if !request.prefetch()`.
- **Accidental deletion with `delete_after_send()`:** Only attach `delete_after_send()` to ephemeral export files, never permanent invoices.
- **Reverse-proxy buffering on SSE:** Disable response buffering in Nginx for `EventStream` routes so events arrive in real time.

## Mini Challenge

Write a `GET /parcels/{tracking_code}/label` handler for DeshCourier that:
1. Checks `request.prefers(&["application/pdf", "application/json"])`.
2. Returns parcel label metadata as `Json` when JSON is preferred, or serves `File::new(...).content_type("application/pdf")` otherwise.
3. Adds a `#[laravel::test]` sending `Accept: application/json` to verify content negotiation.

## Next Steps

- Learn signed URLs, encrypted cookies, and CSRF protection: [URLs, Cookies, and CSRF in Laravel Rust](/laravel-rust/urls-cookies-and-csrf-in-laravel-rust)
- Dive deeper into form validation: [Validation and Form Requests in Laravel Rust](/laravel-rust/validation-and-form-requests-in-laravel-rust)

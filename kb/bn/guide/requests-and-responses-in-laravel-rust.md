---
id: "requests-and-responses-in-laravel-rust"
slug: "requests-and-responses-in-laravel-rust"
locale: "bn"
translation_key: "requests-and-responses-in-laravel-rust"
title_bn: "Laravel Rust-এ রিকোয়েস্ট ও রেসপন্স: Request, Query<T>, Redirect, File ও SSE স্ট্রিমিং"
title_en: "Requests and Responses in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ Request হেডার, কন্টেন্ট নেগোসিয়েশন, #[laravel::query], Redirect ও ফ্ল্যাশ ডেটা, File ডাউনলোড, EventStream (SSE) এবং কাস্টম IntoResponse শেখো।"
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

## কী শিখবে

- `Request` এক্সট্র্যাক্টর দিয়ে পাথ, IP, হেডার, `bearer_token()`, কুকি এবং কন্টেন্ট নেগোসিয়েশন (`wants_json()`, `prefers()`) পরিচালনা করা।
- `#[laravel::query]` ও `Query<T>` দিয়ে সার্চ ও ফিল্টার প্যারামিটার টাইপ-সেফভাবে পার্স করা।
- `Json`, `Redirect`, `redirect!`, ফ্ল্যাশ মেসেজ, `File::download()` এবং `EventStream` (Server-Sent Events) দিয়ে লাইভ প্রোগ্রেস পাঠানো।
- নিজের কাস্টম রেসপন্স টাইপের জন্য `IntoResponse` ইমপ্লিমেন্ট করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| হেডার ও বিয়ারার টোকেন | `$request->header('x-hub')`, `$request->bearerToken()` | `request.header("x-hub")`, `request.bearer_token()` |
| কোয়েরি ফিল্টার | `$request->query('page', 1)` | `#[laravel::query]` + `Query<ParcelFilters>` |
| JSON নাকি HTML চেক | `$request->wantsJson()` | `request.wants_json()` বা `request.prefers(&[...])` |
| রাউটে রিডাইরেক্ট | `redirect()->route('parcels.show', $parcel)->with('status', ...)` | `redirect!(parcels::show, &parcel).with("status", ...)` |
| ফাইল ডাউনলোড | `response()->download($path)->deleteFileAfterSend()` | `File::download(path).name("...").delete_after_send()` |
| লাইভ SSE স্ট্রিম | `response()->eventStream(fn () => ...)` | `EventStream::channel(async move |sender| { ... })` |

## হ্যান্ডলার এক্সট্র্যাক্টর ও রেসপন্স পাইপলাইন

Laravel Rust-এ হ্যান্ডলার একটি সাধারণ অ্যাসিঙ্ক ফাংশন। ফাংশনের প্রতিটি আর্গুমেন্ট একটি এক্সট্র্যাক্টর যা HTTP রিকোয়েস্ট থেকে প্রয়োজনীয় অংশ বের করে দেয়, আর রিটার্ন টাইপটি `IntoResponse` ইমপ্লিমেন্ট করে।

```mermaid
flowchart LR
    A["HTTP Request"] --> B["Extractors (Params, Query, Valid, Authenticated)"]
    B --> C["Request (সবশেষে রাখতে হবে)"]
    C --> D["Async Handler ফাংশন"]
    D --> E["IntoResponse (Json / Redirect / File / EventStream)"]
    E --> F["HTTP Response"]
```

> [!WARNING]
> `Request` পুরো HTTP বডি কনজিউম করতে পারে, তাই হ্যান্ডলারের প্যারামিটার লিস্টে `Request`-কে সবসময় **সবার শেষে** রাখো (যেমন `Params(id): Params<u64>, request: Request`)। আগে রাখলে Rust কম্পাইলার এক্সট্র্যাক্টর অর্ডার এরর দেবে।

## কখন ব্যবহার করবে, কখন করবে না

| রেসপন্স / এক্সট্র্যাক্টর | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `Query<T>` (`#[laravel::query]`) | লিস্টিং পেজের ফিল্টার, সর্টিং, পেজিনেশন যেখানে ভুল মান এলে ডিফল্ট বা ভ্যালিডেশন দরকার | POST/PUT বডির জন্য (ওখানে `Valid<T>` + `#[laravel::input]` ব্যবহার করো) |
| `request.prefers(&[...])` | একই এন্ডপয়েন্ট থেকে HTML, JSON বা Markdown/CSV সার্ভ করতে চাইলে | আলাদা ভার্সনড REST API রাউটে |
| `EventStream` (SSE) | বাল্ক পার্সেল CSV এক্সপোর্ট বা AI রেসপন্সের একমুখী লাইভ আপডেট পাঠাতে | দুই-দিক থেকে রিয়েল-টাইম চ্যাটের জন্য (ওখানে WebSockets ব্যবহার করো) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `#[laravel::query]` দিয়ে টাইপ-সেফ পার্সেল ফিল্টার

DeshCourier-এর মার্চেন্ট ড্যাশবোর্ডে স্ট্যাটাস, ম্যাক্স COD এবং পেজ নম্বর দিয়ে পার্সেল ফিল্টার করার জন্য `#[laravel::query]` দারুণ পরিষ্কার সমাধান দেয়:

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

### ধাপ ২: Redirect, ফ্ল্যাশ ডেটা ও ফাইল ডাউনলোড

নতুন পার্সেল তৈরি করে শো পেজে রিডাইরেক্ট করতে `redirect!` ম্যাক্রো এবং অস্থায়ী CSV রিপোর্ট ডাউনলোড করিয়ে ডিলিট করতে `File::download()` ব্যবহার করো:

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

### ধাপ ৩: Server-Sent Events (`EventStream`) দিয়ে লাইভ এক্সপোর্ট প্রোগ্রেস

ধরো একটি মার্চেন্ট ১০,০০০ পার্সেলের মাসিক COD রিপোর্ট এক্সপোর্ট করছে। পোলিং না করে `EventStream::channel` দিয়ে ব্রাউজারে লাইভ পার্সেন্টেজ পাঠাতে পারো:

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

### ধাপ ৪: কাস্টম `IntoResponse` টাইপ

বারবার একই স্ট্যাটাস কোড আর JSON স্ট্রাকচার না লিখে নিজের `Accepted<T>` রেসপন্স টাইপ বানাতে পারো:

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

## প্রোডাকশন গটচা ও ডিবাগিং

- **প্রক্সির পেছনে ভুল `request.ip()`:** Nginx বা Cloudflare-এর পেছনে অ্যাপ চালালে trusted proxies কনফিগার না করলে `request.ip()` সবসময় `127.0.0.1` দেখাবে এবং রেট লিমিটিং সব ইউজারকে একসাথে ব্লক করে দেবে।
- **`request.prefetch()` ইগনোর করা:** আধুনিক ব্রাউজার লিংক হোভার করলেই prefetch রিকোয়েস্ট পাঠায়। পেজ ভিউ বা অ্যানালিটিক্স গোনার আগে `if !request.prefetch()` চেক করো।
- **`delete_after_send()` ও পারমিশন:** ফাইলটি যেন অবশ্যই টেম্পোরারি এক্সপোর্ট ডিরেক্টরিতে থাকে, স্থায়ী ইনভয়েসে কখনো `delete_after_send()` দেবে না।
- **SSE-এ Nginx বাফারিং:** প্রোডাকশনে Nginx-এর পেছনে `EventStream` চালালে প্রক্সি বাফারিং বন্ধ না করলে ক্লায়েন্ট রিয়েল-টাইমে ইভেন্ট পাবে না।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য `GET /parcels/{tracking_code}/label` হ্যান্ডলার লেখো যেখানে:
1. `request.prefers(&["application/pdf", "application/json"])` চেক করবে।
2. ক্লায়েন্ট JSON চাইলে পার্সেলের JSON মেটাডেটা রিটার্ন করবে, আর PDF চাইলে `File::new(...).content_type("application/pdf")` সার্ভ করবে।
3. একটি `#[laravel::test]` লিখে `Accept: application/json` হেডারসহ টেস্ট করো।

## পরবর্তী ধাপ

- URL জেনারেশন, সাইন্ড URL, কুকি ও CSRF সুরক্ষা শিখতে পড়ো: [Laravel Rust-এ URL, কুকি ও CSRF](/laravel-rust/urls-cookies-and-csrf-in-laravel-rust)
- ফর্ম ভ্যালিডেশন গভীরভাবে জানতে পড়ো: [Laravel Rust-এ ভ্যালিডেশন ও ফর্ম রিকোয়েস্ট](/laravel-rust/validation-and-form-requests-in-laravel-rust)

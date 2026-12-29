---
id: "sessions-and-stateless-routes-in-laravel-rust"
slug: "sessions-and-stateless-routes-in-laravel-rust"
locale: "bn"
translation_key: "sessions-and-stateless-routes-in-laravel-rust"
title_bn: "Laravel Rust-এ সেশন ও স্টেটলেস রাউট: Session এক্সট্রাক্টর, ফ্ল্যাশ ডেটা ও ওয়েবহুক রাউটিং"
title_en: "Sessions and Stateless Routes in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ Session এক্সট্রাক্টর, database/redis সেশন ড্রাইভার, ডট-নোটেশন গেট/পুট, ফ্ল্যাশ ডেটা, regenerate()/invalidate() এবং routing.routes() দিয়ে স্টেটলেস রাউট শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "sessions"
tags: ["sessions", "routing", "webhooks", "csrf", "redis", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["routing-for-laravel-developers", "middleware-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Session"
    url: "https://laravel.com/rust/docs/session"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Routing"
    url: "https://laravel.com/rust/docs/routing"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/session.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/session.md"
    kind: "github"
---

## কী শিখবে

- `database` এবং `redis` সেশন ড্রাইভার কনফিগারেশন ও `laravel::session::table!()` মাইগ্রেশন।
- হ্যান্ডলারে `Session` এক্সট্রাক্টর দিয়ে টাইপড ডেটা পড়া (`get`, `pull`), লেখা (`put`), এবং ডট-নোটেশন নেস্টেড অবজেক্ট ব্যবহার।
- `session.flash(...)`, `Redirect::to(...).with(...)`, `reflash()`, `keep(...)`, এবং নিরাপত্তার জন্য `regenerate()` ও `invalidate()`।
- কেন ওয়েবহুক ও হেলথ-চেক রাউট `routing.web()`-এ না রেখে `routing.routes()` দিয়ে স্টেটলেস রাখতে হয়।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| সেশন ভ্যালু পড়া | `session('hub.active_id')` | `let id: Option<i64> = session.get("hub.active_id");` |
| সেশন ভ্যালু লেখা | `session()->put('hub.active_id', 3)` | `session.put("hub.active_id", 3);` |
| ফ্ল্যাশ + রিডাইরেক্ট | `redirect('/parcels')->with('status', 'OK')` | `Redirect::to("/parcels").with("status", "OK")` |
| সেশন আইডি রিজেনারেট | `$request->session()->regenerate()` | `session.regenerate()?;` |
| সেশন টেবিল মাইগ্রেশন | `php artisan make:session-table` | `laravel::session::table!();` |
| সেশন ও CSRF ছাড়া রাউট | `Route::withoutMiddleware(['web'])` | `routing.routes(routes::webhooks::routes)` |

```mermaid
flowchart TD
    A["Incoming HTTP Request"] --> B{"Which router group?"}
    B -->|"routing.web()"| C["Start Session + Verify CSRF + Cookie"]
    B -->|"routing.api()"| D["Stateless + /api prefix"]
    B -->|"routing.routes()"| E["Zero Session, Zero CSRF, No prefix"]
    C --> F["Handler runs with Session extractor"]
    F --> G["Session saved before response body"]
    E --> H["Webhook / Health handler runs fast"]
```

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

DeshCourier-এর হাব ড্যাশবোর্ডে অপারেটর তার সিলেক্ট করা অ্যাক্টিভ হাব ও ডিসপ্যাচ ফিল্টার সেশনে রাখবে, কিন্তু bKash বা SSLCommerz-এর পেমেন্ট ওয়েবহুক সম্পূর্ণ স্টেটলেস রাউটে চলবে যেন অপ্রয়োজনীয় সেশন রো তৈরি না হয় এবং CSRF চেক ওয়েবহুক ব্লক না করে।

### ১. সেশন ড্রাইভার ও ডাটাবেস টেবিল সেটআপ

`.env` ফাইলে ড্রাইভার নির্ধারণ করো:

```ini
SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=false
```

ডাটাবেস সেশনের জন্য এক লাইনের ম্যাক্রো মাইগ্রেশন:

```rust
// database/migrations/2026_01_01_000000_create_sessions_table.rs
laravel::session::table!();
```

হাই-ট্রাফিক প্রোডাকশনে Redis সেশন চাইলে `Cargo.toml`-এ `redis` ফিচার যোগ করে `SESSION_DRIVER=redis` সেট করো।

### ২. `Session` এক্সট্রাক্টর দিয়ে টাইপড ডেটা ও ফ্ল্যাশ মেসেজ

```rust
// src/http/handlers/hub_preferences.rs
use laravel::prelude::*;
use serde::Deserialize;

#[derive(Deserialize)]
pub struct DispatchPrefs {
    pub hub_id: i64,
    pub zone: String,
}

pub async fn show_prefs(session: Session) -> String {
    let prefs: Option<DispatchPrefs> = session.get("dispatch");

    match prefs {
        Some(p) => format!("Active hub #{} ({})", p.hub_id, p.zone),
        None => "No hub selected".to_owned(),
    }
}

pub async fn switch_hub(
    session: Session,
    Params(hub_id): Params<i64>,
) -> laravel::Result<Redirect> {
    session.put("dispatch.hub_id", hub_id);
    session.put("dispatch.zone", "Dhaka-North");

    Ok(Redirect::to("/dispatch").with("status", "Active hub updated."))
}

pub async fn clear_and_logout(session: Session) -> laravel::Result<Redirect> {
    // Regenerates ID and flushes all session data safely
    session.invalidate()?;

    Ok(Redirect::to("/login"))
}
```

> [!NOTE]
> Laravel Rust হ্যান্ডলার রিটার্ন করার পর এবং রেসপন্স বডি পাঠানোর ঠিক আগে সেশন সেভ করে। তাই স্ট্রিমড রেসপন্স রিটার্ন করলে স্ট্রিম শুরু করার আগেই সব সেশন পরিবর্তন শেষ করে নাও।

### ৩. `routing.routes()` দিয়ে স্টেটলেস ওয়েবহুক ও হেলথ রাউট

```rust
// src/app.rs
use laravel::prelude::*;

use crate::routes;

pub fn build() -> Application {
    Application::configure()
        .with_routing(|routing, _| {
            routing
                .web(routes::web::routes)
                .api(routes::api::routes)
                .routes(routes::webhooks::routes);
        })
        .build()
}
```

```rust
// src/routes/webhooks.rs
use laravel::prelude::*;

use crate::http::handlers::webhooks;
use crate::http::middleware::verify_sslcommerz_signature;

pub fn routes(route: &mut Router) {
    route.get("/up", webhooks::health);

    route.middleware(verify_sslcommerz_signature).group(|route| {
        route.post("/webhooks/sslcommerz", webhooks::sslcommerz_ipn);
    });
}
```

## কখন ব্যবহার করবে, কখন করবে না

| রাউট বা কাজের ধরন | সঠিক রাউট গ্রুপ | কেন |
| --- | --- | --- |
| ব্রাউজার ড্যাশবোর্ড ও Inertia পেজ | `routing.web()` | সেশন কুকি, ফ্ল্যাশ মেসেজ ও CSRF প্রোটেকশন দরকার |
| মোবাইল অ্যাপ / পার্টনার REST API | `routing.api()` | `/api` প্রিফিক্সসহ স্টেটলেস, টোকেন অথের জন্য উপযুক্ত |
| পেমেন্ট ওয়েবহুক, হেলথ চেক, প্রোমিথিউস মেট্রিক্স | `routing.routes()` | কোনো কুকি, সেশন ডিবাই রাইট বা CSRF চেক নেই |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!WARNING]
> কখনোই ওয়েবহুক বা পাবলিক স্ক্র্যাপড এন্ডপয়েন্টকে `routing.web()`-এ রেখে শুধু CSRF স্কিপ করো না। তাতে প্রতিটি রিকোয়েস্টের জন্য ডাটাবেস বা Redis-এ খালি সেশন রো তৈরি হতে থাকবে এবং লোড বাড়লে সেশন স্টোর ভরে যাবে।

- **সেশন আইডি রিজেনারেট না করা:** লগইন বা প্রিভিলেজ পরিবর্তনের পর `session.regenerate()?;` কল না করলে সেশন ফিক্সেশন অ্যাটাকের ঝুঁকি থাকে (Laravel Rust-এর বিল্ট-ইন `Auth::login` এটি নিজে থেকেই করে, তবে কাস্টম ফ্লোতে মনে রাখবে)।
- **ফ্ল্যাশ ডেটা একই রিকোয়েস্টে ব্যবহার:** রিডাইরেক্ট ছাড়া বর্তমান রিকোয়েস্টেই ফ্ল্যাশ দেখাতে চাইলে `session.flash(...)` নয়, `session.now("status", "...")` ব্যবহার করো।
- **`has` বনাম `exists`:** কী আছে এবং ভ্যালু `null` নয় তা জানতে `session.has("key")`, আর ভ্যালু `null` হলেও কী আছে কিনা জানতে `session.exists("key")` ব্যবহার করো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য একটি `src/routes/public_hooks.rs` ফাইল বানাও এবং `routing.routes()`-এ রেজিস্টার করো:
1. `GET /health/ready` রাউট যা কোনো সেশন কুকি ছাড়াই `200 OK` রিটার্ন করে।
2. একটি ওয়েব রাউট `POST /dispatch/filter` যা সেশনে `filter.status` এবং `filter.hub_id` সেভ করে এবং `Redirect::back().with("status", "Filter saved")` রিটার্ন করে।

## পরবর্তী ধাপ

- কাস্টম এরর, HTTP অ্যাবর্ট এবং স্ট্রাকচার্ড লগিং শিখতে পড়ো: [Laravel Rust-এ এরর হ্যান্ডলিং ও লগিং](/laravel-rust/error-handling-and-logging-in-laravel-rust)
- ইভেন্ট ও রিয়েল-টাইম ব্রডকাস্টিং শিখতে পড়ো: [Laravel Rust-এ ইভেন্ট, লিসেনার ও ব্রডকাস্টিং](/laravel-rust/events-and-broadcasting-in-laravel-rust)

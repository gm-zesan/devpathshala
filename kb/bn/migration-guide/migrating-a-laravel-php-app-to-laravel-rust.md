---
id: "migrating-a-laravel-php-app-to-laravel-rust"
slug: "migrating-a-laravel-php-app-to-laravel-rust"
locale: "bn"
translation_key: "migrating-a-laravel-php-app-to-laravel-rust"
title_bn: "Laravel PHP অ্যাপকে Laravel Rust-এ মাইগ্রেট করা: Strangler Fig প্যাটার্নে ধাপে ধাপে রূপান্তর"
title_en: "Migrating a Laravel PHP App to Laravel Rust, One Route at a Time"
summary_bn: "পুরো Laravel PHP অ্যাপ একবারে না লিখে Strangler Fig প্যাটার্নে রিভার্স প্রক্সি, শেয়ার্ড PostgreSQL, রিড-অনলি রাউট এবং হাই-ট্রাফিক API ধাপে ধাপে Laravel Rust (v0.7.0)-এ মাইগ্রেট করার কৌশল শেখো।"
content_type: "migration-guide"
track: "laravel-rust"
category: "migration"
tags: ["migration", "php-to-rust", "architecture", "strangler-fig", "laravel-rust"]
difficulty: "advanced"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["laravel-rust-vs-laravel-php", "migrations-and-the-database-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Installation & Structure"
    url: "https://laravel.com/rust/docs/structure"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Database & Models"
    url: "https://laravel.com/rust/docs/models"
    kind: "official-docs"
---

## কী শিখবে

- কেন "Big Bang Rewrite" প্রায় সবসময় ব্যর্থ হয় এবং Strangler Fig প্যাটার্নে রুট ধরে ধরে মাইগ্রেট করা নিরাপদ।
- Nginx বা Caddy রিভার্স প্রক্সি বসিয়ে একই ডোমেইনে Laravel PHP ও Laravel Rust পাশাপাশি চালানো।
- একটি শেয়ার্ড PostgreSQL ডাটাবেসে সিঙ্গল মাইগ্রেশন ওনার (PHP অথবা Rust) রেখে স্কিমা কনফ্লিক্ট এড়ানো।
- কোন রাউটগুলো আগে মাইগ্রেট করলে সর্বোচ্চ পারফরম্যান্স ও রিটার্ন পাওয়া যায় (DeshCourier রোডম্যাপ)।

## সহজ তুলনা (মাইগ্রেশন ধাপ ও অগ্রাধিকার)

| ধাপ | কোন রাউট মাইগ্রেট করবে | ঝুঁকি | পারফরম্যান্স লাভ |
| --- | --- | --- | --- |
| ধাপ ১ | পাবলিক রিড-অনলি API (যেমন `/api/track/{code}`) | খুব কম | অনেক বেশি (উচ্চ ট্রাফিক, কম রাইট) |
| ধাপ ২ | হাই-ভলিউম ওয়েবহুক ইনজেস্ট (`/webhooks/carrier`) | কম | অনেক বেশি (কম RAM ও CPU) |
| ধাপ ৩ | ব্যাকগ্রাউন্ড কিউ ওয়ার্কার ও শিডিউলড রিপোর্ট | মাঝারি | সার্ভার খরচ কমে |
| ধাপ ৪ | অথেনটিকেটেড ড্যাশবোর্ড ও অ্যাডমিন প্যানেল | বেশি (সেশন/কুকি) | চাইলে PHP-তেই রাখা যায় |

```mermaid
flowchart LR
    A["Client Request (deshcourier.com)"] --> B["Reverse Proxy (Nginx / Caddy)"]
    B -->|"/api/track/* & /webhooks/*"| C["Laravel Rust Service (:8000)"]
    B -->|"/* (Admin, Billing, Legacy)"| D["Laravel PHP App (:9000)"]
    C --> E["Shared PostgreSQL + Redis"]
    D --> E
```

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier মাইগ্রেশন প্ল্যান)

### ১. সিঙ্গল স্কিমা ওনার নির্ধারণ

দুটো অ্যাপ একই ডাটাবেসে মাইগ্রেশন চালালে `migrations` টেবিলে কনফ্লিক্ট হবে। নিয়ম সহজ: মাইগ্রেশনের মালিকানা **একটি** অ্যাপের হাতে রাখো (প্রথম দিকে Laravel PHP)। Laravel Rust-এ বিদ্যমান টেবিলের সাথে ম্যাচ করে `#[model]` স্ট্রাক্ট লেখো, কিন্তু Rust থেকে পুরনো টেবিলের মাইগ্রেশন চালাবে না।

### ২. রিভার্স প্রক্সি দিয়ে রুট স্প্লিট করা (Caddy উদাহরণ)

```caddyfile
deshcourier.com {
    # Migrated high-traffic tracking and webhook routes -> Laravel Rust
    handle /api/track/* {
        reverse_proxy 127.0.0.1:8000
    }

    handle /webhooks/* {
        reverse_proxy 127.0.0.1:8000
    }

    # Everything else stays on existing Laravel PHP
    handle {
        reverse_proxy 127.0.0.1:9000
    }
}
```

### ৩. প্রথম মাইগ্রেটেড রাউট: পাবলিক ট্র্যাকিং এন্ডপয়েন্ট

```rust
// src/http/handlers/tracking.rs
use laravel::prelude::*;

use crate::models::{Parcel, ShipmentEvent};

pub async fn show(Params(code): Params<String>) -> laravel::Result<Json<serde_json::Value>> {
    let parcel = Parcel::query()
        .filter(Parcel::tracking_code.eq(code))
        .first()
        .await?
        .or_abort(404)?;

    let events = ShipmentEvent::query()
        .filter(ShipmentEvent::parcel_id.eq(parcel.id))
        .order_by(ShipmentEvent::occurred_at.desc())
        .get()
        .await?;

    Ok(Json(serde_json::json!({
        "tracking_code": parcel.tracking_code,
        "status": parcel.status,
        "events": events,
    })))
}
```

### ৪. শ্যাডো টেস্টিং ও রেসপন্স প্যারিটি যাচাই

ট্রাফিক পুরোপুরি Rust-এ সুইচ করার আগে একই টেস্ট কেস PHP ও Rust দুই এন্ডপয়েন্টে চালিয়ে JSON কী, স্ট্যাটাস কোড (200/404/422) এবং টাইমস্ট্যাম্প ফরম্যাট (ISO-8601 UTC) হুবহু মিলিয়ে নাও।

## কখন ব্যবহার করবে, কখন করবে না

| পরিস্থিতি | মাইগ্রেট করবে? | কেন |
| --- | --- | --- |
| হাই-থ্রুপুট ট্র্যাকিং API, ওয়েবহুক, পোলিং | হ্যাঁ, আগে করো | CPU/RAM খরচ 5x-10x কমতে পারে |
| জটিল Filament অ্যাডমিন বা CRUD ব্যাকঅফিস | না, PHP-তেই রাখো | Laravel PHP-র প্যাকেজ ইকোসিস্টেম এখানে অপরাজেয় |
| ছোট স্টার্টআপ MVP যেখানে প্রোডাক্ট প্রতিদিন বদলায় | না | PHP-র ডেভেলপমেন্ট স্পিড এখানে বেশি গুরুত্বপূর্ণ |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!WARNING]
> Laravel PHP-র এনক্রিপ্টেড সেশন কুকি এবং Laravel Rust-এর সেশন ফরম্যাট সরাসরি শেয়ার করার চেষ্টা করো না। অথেনটিকেশন শেয়ার করতে হলে স্ট্যান্ডার্ড JWT/Personal Access Token অথবা আলাদা সাবডোমেইন/বর্ডার রাখো।

- **JSON ফিল্ড কেসিং বদলে ফেলা:** PHP অ্যাপ যদি `snake_case` রিটার্ন করে, তবে Rust-এর সিরিয়ালাইজড স্ট্রাক্টেও `snake_case` রাখো যাতে মোবাইল অ্যাপ বা পার্টনার ইন্টিগ্রেশন না ভাঙে।
- **দুটো অ্যাপ থেকেই মাইগ্রেশন চালানো:** সবসময় একটাই মাইগ্রেশন ওনার রাখো যতক্ষণ না পুরনো PHP অ্যাপ সম্পূর্ণ বন্ধ হচ্ছে।
- **রোলব্যাক প্ল্যান ছাড়া সুইচ করা:** প্রক্সিতে এক লাইন বদলেই যেন 30 সেকেন্ডের মধ্যে PHP-তে ফিরে যাওয়া যায়, সেই ব্যবস্থা রাখো।

## নিজে চেষ্টা করো (Mini Challenge)

তোমার বর্তমান যেকোনো Laravel PHP অ্যাপের রাউট লিস্ট (`php artisan route:list`) থেকে:
1. ৩টি সবচেয়ে বেশি হিট হওয়া রিড-অনলি বা ওয়েবহুক রাউট চিহ্নিত করো।
2. Caddy বা Nginx-এর একটি `handle` / `location` ব্লক লিখে দেখাও কীভাবে শুধু ওই ৩টি রাউট `127.0.0.1:8000`-এ ফরওয়ার্ড হবে।

## পরবর্তী ধাপ

- মাইগ্রেশনের আগে ও পরে আসল স্পিড মাপতে পড়ো: [k6 দিয়ে Laravel অ্যাপ বেঞ্চমার্ক করা](/laravel-rust/benchmark-your-laravel-app-with-k6)
- Laravel PHP বনাম Laravel Rust-এর বিস্তারিত তুলনা পড়ো: [Laravel Rust বনাম Laravel PHP](/laravel-rust/laravel-rust-vs-laravel-php)

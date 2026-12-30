---
id: "websockets-in-laravel-rust"
slug: "websockets-in-laravel-rust"
locale: "bn"
translation_key: "websockets-in-laravel-rust"
title_bn: "Laravel Rust-এ WebSockets ও বিল্ট-ইন Reverb সার্ভার: কনফিগারেশন, TLS ও প্রোডাকশন"
title_en: "WebSockets and Built-in Reverb Server in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ reverb ফিচার চালু করে laravel reverb:start চালানো, অ্যালাউড অরিজিন, TLS, রেট লিমিটিং, মাল্টি-অ্যাপ কনফিগারেশন এবং প্রোডাকশন প্রক্সি শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "events"
tags: ["websockets", "reverb", "broadcasting", "realtime", "pusher", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: ["events-and-broadcasting-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - WebSockets"
    url: "https://laravel.com/rust/docs/websockets"
    kind: "official-docs"
---

## কী শিখবে

- `Cargo.toml`-এ `features = ["reverb"]` চালু করে Pusher-কম্প্যাটিবল WebSockets সার্ভার (`laravel reverb:start`) চালানো।
- `REVERB_APP_ALLOWED_ORIGINS`, TLS সার্টিফিকেট, ক্লায়েন্ট ইভেন্ট এবং WebSocket রেট লিমিটিং কনফিগার করা।
- `src/config/reverb.rs`-এ `#[config::section]` দিয়ে এক সার্ভার থেকেই একাধিক অ্যাপ (যেমন মার্চেন্ট ও অ্যাডমিন পোর্টাল) সার্ভ করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| বিষয় | Laravel PHP (Reverb) | Laravel Rust (v0.7.0 `reverb` ফিচার) |
|---|---|---|
| ইনস্টলেশন | `php artisan install:broadcasting` + আলাদা প্যাকেজ | `Cargo.toml`-এ `features = ["reverb"]` |
| সার্ভার চালানো | `php artisan reverb:start` | `laravel reverb:start --host=0.0.0.0 --port=8080` |
| প্রোটোকল | Pusher protocol + Laravel Echo | Pusher protocol + Laravel Echo (একই ফ্রন্টএন্ড কোড!) |

## WebSocket ব্রডকাস্ট আর্কিটেকচার

```mermaid
flowchart LR
    A["Rider GPS Update Handler"] --> B["Broadcast Event"]
    B --> C["Built-in Reverb Server (laravel reverb:start)"]
    C --> D["Merchant Browser (Laravel Echo)"]
    C --> E["Admin Hub Map (Laravel Echo)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| অপশন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| বিল্ট-ইন Reverb WebSockets | লাইভ রাইডার ম্যাপ ট্র্যাকিং, হাব ডিসপ্যাচ বোর্ড ও রিয়াল-টাইম চ্যাট | একমুখী সিম্পল এক্সপোর্ট প্রোগ্রেস বা AI স্ট্রিমিংয়ে (সেখানে `EventStream` SSE অনেক সহজ) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `.env` ও নিরাপত্তা সেটিংস

```ini
REVERB_APP_ID=deshcourier
REVERB_APP_KEY=dc-live-key
REVERB_APP_SECRET=dc-live-secret
REVERB_SERVER_HOST=0.0.0.0
REVERB_SERVER_PORT=8080
REVERB_APP_ALLOWED_ORIGINS=deshcourier.com,*.deshcourier.com
REVERB_APP_ACCEPT_CLIENT_EVENTS_FROM=none
REVERB_APP_RATE_LIMITING_ENABLED=true
REVERB_APP_RATE_LIMIT_MAX_ATTEMPTS=60
REVERB_APP_RATE_LIMIT_DECAY_SECONDS=60
```

### ধাপ ২: সার্ভার চালানো ও ডিবাগ মোড

```shell
laravel reverb:start --host=127.0.0.1 --port=8080 --debug
```

### ধাপ ৩: এক সার্ভারে মাল্টি-অ্যাপ (`src/config/reverb.rs`)

```rust
use laravel::config::reverb::{App, ClientEvents, Reverb};
use laravel::config::{self, Env};

#[config::section]
fn reverb(env: &Env) -> Reverb {
    let mut reverb = Reverb::from_env(env);

    let mut admin = App::new(
        env.require::<String>("ADMIN_REVERB_APP_ID"),
        env.require::<String>("ADMIN_REVERB_APP_KEY"),
        env.require::<String>("ADMIN_REVERB_APP_SECRET"),
    );

    admin.allowed_origins = vec!["admin.deshcourier.com".into()];
    admin.client_events = ClientEvents::None;

    reverb.apps.push(admin);
    reverb
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`REVERB_APP_ALLOWED_ORIGINS` খোলা রাখা:** প্রোডাকশনে সবসময় তোমার আসল ডোমেইন লিস্ট করে দাও যাতে বাইরের সাইট তোমার WebSocket সকেট ব্যবহার করতে না পারে।
- **Nginx WebSocket প্রক্সি:** Nginx-এর পেছনে চালালে `Upgrade` ও `Connection "upgrade"` হেডার ফরোয়ার্ড করতে হবে।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য `REVERB_APP_RATE_LIMITING_ENABLED=true` এবং `REVERB_APP_ALLOWED_ORIGINS` কনফিগার করে `laravel reverb:start --debug` চালাও এবং ব্রাউজারের Laravel Echo থেকে কানেকশন লগ দেখো।

## পরবর্তী ধাপ

- Slack Block Kit ও SMS নোটিফিকেশন শিখতে পড়ো: [Laravel Rust-এ Slack ও SMS](/laravel-rust/slack-and-sms-in-laravel-rust)

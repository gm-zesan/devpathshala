---
id: "websockets-in-laravel-rust"
slug: "websockets-in-laravel-rust"
locale: "en"
translation_key: "websockets-in-laravel-rust"
title_bn: "Laravel Rust-এ WebSockets ও বিল্ট-ইন Reverb সার্ভার: কনফিগারেশন, TLS ও প্রোডাকশন"
title_en: "WebSockets and Built-in Reverb Server in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ reverb ফিচার চালু করে laravel reverb:start চালানো, অ্যালাউড অরিজিন, TLS, রেট লিমিটিং, মাল্টি-অ্যাপ কনফিগারেশন এবং প্রোডাকশন প্রক্সি শেখো।"
summary_en: "Run Laravel Rust (v0.7.0)'s built-in Pusher-compatible Reverb WebSockets server with laravel reverb:start, allowed origins, TLS, rate limiting, and multi-app configuration."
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

## What You Will Learn

- Enabling `features = ["reverb"]` in `Cargo.toml` and running the built-in Pusher-compatible server via `laravel reverb:start`.
- Locking down `REVERB_APP_ALLOWED_ORIGINS`, TLS certificates, client events, and connection rate limits.
- Serving multiple applications (such as merchant and admin portals) from one Reverb instance via `src/config/reverb.rs`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Aspect | Laravel PHP (Reverb) | Laravel Rust (v0.7.0 `reverb` feature) |
|---|---|---|
| Install | `php artisan install:broadcasting` + separate package | `features = ["reverb"]` in `Cargo.toml` |
| Run server | `php artisan reverb:start` | `laravel reverb:start --host=0.0.0.0 --port=8080` |
| Protocol | Pusher protocol + Laravel Echo | Pusher protocol + Laravel Echo (same frontend code) |

## WebSocket Broadcast Architecture

```mermaid
flowchart LR
    A["Rider GPS Update Handler"] --> B["Broadcast Event"]
    B --> C["Built-in Reverb Server (laravel reverb:start)"]
    C --> D["Merchant Browser (Laravel Echo)"]
    C --> E["Admin Hub Map (Laravel Echo)"]
```

## When to Use WebSockets

| Option | When to Use | When to Avoid |
|---|---|---|
| Built-in Reverb WebSockets | Live rider map tracking, hub dispatch boards, real-time chat | Simple one-way export progress or AI streaming (use `EventStream` SSE instead) |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Environment and Security Settings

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

### Step 2: Running in Debug Mode

```shell
laravel reverb:start --host=127.0.0.1 --port=8080 --debug
```

### Step 3: Multi-App Configuration in `src/config/reverb.rs`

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

## Production Gotchas & Debugging

- **Lock down `REVERB_APP_ALLOWED_ORIGINS`:** Always restrict origins in production so third-party websites cannot connect to your WebSocket server.
- **Nginx reverse proxy headers:** Forward `Upgrade` and `Connection "upgrade"` headers when terminating TLS in Nginx.

## Mini Challenge

Configure `REVERB_APP_RATE_LIMITING_ENABLED=true` and `REVERB_APP_ALLOWED_ORIGINS` for DeshCourier, start `laravel reverb:start --debug`, and observe connection handshakes from Laravel Echo.

## Next Steps

- Send Slack Block Kit messages and queued SMS alerts: [Slack and SMS in Laravel Rust](/laravel-rust/slack-and-sms-in-laravel-rust)

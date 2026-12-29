---
id: "events-and-broadcasting-in-laravel-rust"
slug: "events-and-broadcasting-in-laravel-rust"
locale: "en"
translation_key: "events-and-broadcasting-in-laravel-rust"
title_bn: "Laravel Rust-এ ইভেন্ট, লিসেনার ও ব্রডকাস্টিং: #[derive(Event)], #[listener(queued)] ও Reverb"
title_en: "Events, Listeners, and Broadcasting in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[derive(Event)], #[listener(queued)] ও debounce_for, Reverb প্রাইভেট/প্রেজেন্স চ্যানেল অথরাইজেশন, Echo রিয়েল-টাইম আপডেট এবং event::fake() টেস্টিং শেখো।"
summary_en: "Learn events, queued and debounced listeners, Laravel Reverb private/presence channel authorization, Echo integration, and event::fake() testing in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "events"
tags: ["events", "listeners", "broadcasting", "reverb", "websockets", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["queues-and-jobs-in-laravel-rust", "authentication-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Events"
    url: "https://laravel.com/rust/docs/events"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Broadcasting"
    url: "https://laravel.com/rust/docs/broadcasting"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/events.md & docs/broadcasting.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/events.md"
    kind: "github"
---

## What You'll Learn

- Defining decoupled domain events with `#[derive(Event)]` and auto-discovered `#[listener]` functions.
- Running reliable background listeners via `#[derive(Event, Queueable)]` + `#[listener(queued, ...)]` and deduplicating bursts with `debounce_for`.
- Broadcasting real-time events over Laravel Reverb with `#[event(broadcast(private = "..."))]` and channel authorization.
- Inspecting listeners with `laravel event:list` and testing dispatches with `event::fake()`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| Event type | `class ParcelDispatched` + `Dispatchable` | `#[derive(Event)] pub struct ParcelDispatched` |
| Dispatch event | `ParcelDispatched::dispatch($parcel)` | `ParcelDispatched { ... }.dispatch().await?` |
| Queued listener | `implements ShouldQueue` | `#[listener(queued, tries = 3)]` |
| Broadcast channel | `implements ShouldBroadcast` + `broadcastOn()` | `#[event(broadcast(private = "parcels.{parcel_id}"))]` |
| Channel auth | `Broadcast::channel('parcels.{parcel}', ...)` | `channel.private("parcels.{parcel}", handler)` |
| List listeners | `php artisan event:list` | `laravel event:list` |

```mermaid
flowchart LR
    A["Handler dispatches ParcelDispatched"] --> B["Sync #[listener] runs inline"]
    A --> C["#[listener(queued)] pushed to Queue"]
    A --> D["#[event(broadcast)] sent to Reverb"]
    D --> E["Channel Auth (private/presence)"]
    E --> F["Browser / Echo Client receives live JSON"]
```

## Step-by-Step Implementation (DeshCourier Domain)

When a DeshCourier rider dispatches a parcel, three things happen together: (1) a queued listener emails the merchant receipt, (2) rapid parcel updates debounce search reindexing, and (3) Reverb pushes a live tracking update to the merchant's private channel.

### 1. Defining a Broadcastable, Queueable Event

```rust
// src/events/parcel_dispatched.rs
use laravel::event::Event;
use laravel::queue::Queueable;

#[derive(Event, Queueable)]
#[event(broadcast(
    name = "parcel.dispatched",
    private = "parcels.{parcel_id}",
))]
pub struct ParcelDispatched {
    pub parcel_id: i64,
    #[event(rename = "trackingCode")]
    pub tracking_code: String,
    pub merchant_email: String,
    #[event(skip)]
    pub internal_hub_note: String,
}
```

### 2. Queued and Debounced Listeners

```rust
// src/listeners/send_dispatch_email.rs
use laravel::event::{Event, listener};
use laravel::mail;
use laravel::time::ToSpan;

use crate::events::ParcelDispatched;
use crate::mail::DispatchNotice;

#[listener(
    queued,
    queue = "emails",
    delay = 30.seconds(),
    tries = 3,
    backoff = 1.minutes(),
)]
pub async fn send_dispatch_email(event: Event<ParcelDispatched>) -> laravel::Result<()> {
    mail::to(&event.merchant_email)
        .send(DispatchNotice {
            parcel_id: event.parcel_id,
            tracking_code: event.tracking_code.clone(),
        })
        .await?;

    Ok(())
}
```

When a model updates rapidly (such as multiple hub scans in 10 seconds), `debounce_for` collapses them into one listener execution:

```rust
use laravel::event::{Event, listener};
use laravel::model::Updated;
use laravel::time::ToSpan;

use crate::models::Parcel;

pub struct SyncParcelSearchIndex;

#[listener(queued, debounce_for = 1.minutes())]
impl SyncParcelSearchIndex {
    fn debounce_id(event: &Updated<Parcel>) -> i64 {
        event.model.id
    }

    async fn handle(event: Event<Updated<Parcel>>) -> laravel::Result<()> {
        tracing::info!(parcel.id = event.model.id, "Reindexing parcel in search");
        Ok(())
    }
}
```

### 3. Reverb Channel Authorization and Dispatching

Enable the `reverb` feature in `Cargo.toml`, run `laravel reverb:start`, and register your channel authorizers:

```rust
// src/routes/channels.rs
use laravel::broadcast::Channels;
use laravel::prelude::*;

use crate::models::{Parcel, User};

pub fn routes(channel: &mut Channels) {
    channel.private("parcels.{parcel}", authorize_parcel);
}

async fn authorize_parcel(parcel: Parcel, user: Authenticated<User>) -> bool {
    parcel.merchant_id == user.merchant_id
}
```

Dispatch the event from your handler:

```rust
ParcelDispatched {
    parcel_id: parcel.id,
    tracking_code: parcel.tracking_code.clone(),
    merchant_email: merchant.email.clone(),
    internal_hub_note: "Loaded in Dhaka-North van".into(),
}
.dispatch()
.await?;
```

### 4. Testing with `event::fake()`

```rust
use laravel::event;
use laravel::testing::prelude::*;

use app::events::ParcelDispatched;

#[laravel::test]
async fn dispatching_parcel_fires_event(app: Application) -> laravel::Result<()> {
    let events = event::fake();

    // Trigger handler...
    app.post("/parcels/1/dispatch").await.assert_ok();

    events.assert_dispatched::<ParcelDispatched>();

    Ok(())
}
```

## When to Use It, When Not To

| Workload | Best Choice | Why |
| --- | --- | --- |
| Emails, webhooks, analytics | `#[listener(queued)]` | Retries on failure without slowing HTTP responses |
| Non-critical fire-and-forget telemetry | `.dispatch_background()?` | Runs in-memory; no retry on process crash |
| Live browser status updates | `#[event(broadcast(...))]` + Reverb | Real-time WebSocket push to Echo clients |
| Multi-step payment/delivery orchestration | Durable Workflows | Persisted state and crash recovery across steps |

## Common Mistakes & Production Gotchas

> [!WARNING]
> Never manually register a `#[listener]` function via `events.listen(...)` as well, or it will execute twice per dispatch. Run `laravel event:list` to verify every registered listener.

- **Missing user extractor in channel auth:** A `channel.private(...)` callback that returns `true` without extracting `Authenticated<User>` permits guests to subscribe.
- **Using `dispatch_background()` for critical work:** In-memory background events are lost on restart or crash. Always use `#[listener(queued)]` for work that must complete.
- **Leaking private fields in broadcast payloads:** Every `pub` field on a broadcastable event is serialized unless marked `#[event(skip)]` or `pub(crate)`.

## Try It Yourself (Mini Challenge)

Build a `CodCollected` event for DeshCourier:
1. Annotate it with `#[derive(Event, Queueable)]` and broadcast on `private = "merchants.{merchant_id}"`.
2. Hide a `rider_secret_pin` field from the broadcast payload using `#[event(skip)]`.
3. Add a `#[listener(queued, tries = 5)]` to credit the merchant's settlement ledger.

## Next Steps

- Learn file uploads, S3 disks, and signed URLs: [File Storage and Uploads in Laravel Rust](/laravel-rust/file-storage-and-uploads-in-laravel-rust)
- Send multi-channel Mail, SMS, and Slack alerts: [Notifications in Laravel Rust](/laravel-rust/notifications-in-laravel-rust)

---
id: "events-and-broadcasting-in-laravel-rust"
slug: "events-and-broadcasting-in-laravel-rust"
locale: "bn"
translation_key: "events-and-broadcasting-in-laravel-rust"
title_bn: "Laravel Rust-এ ইভেন্ট, লিসেনার ও ব্রডকাস্টিং: #[derive(Event)], #[listener(queued)] ও Reverb"
title_en: "Events, Listeners, and Broadcasting in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[derive(Event)], #[listener(queued)] ও debounce_for, Reverb প্রাইভেট/প্রেজেন্স চ্যানেল অথরাইজেশন, Echo রিয়েল-টাইম আপডেট এবং event::fake() টেস্টিং শেখো।"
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

## কী শিখবে

- `#[derive(Event)]` এবং `#[listener]` দিয়ে ডিকাপল্ড ডোমেইন ইভেন্ট ও অটো-ডিসকভার্ড লিসেনার লেখা।
- `#[derive(Event, Queueable)]` + `#[listener(queued, ...)]` দিয়ে ব্যাকগ্রাউন্ডে নির্ভরযোগ্য কাজ চালানো এবং `debounce_for` দিয়ে ডুপ্লিকেট জব কমানো।
- `#[event(broadcast(private = "..."))]` দিয়ে Laravel Reverb-এ রিয়েল-টাইম ওয়েবসকেট ইভেন্ট পাঠানো ও চ্যানেল অথরাইজেশন।
- `laravel event:list` দিয়ে রেজিস্টার্ড লিসেনার যাচাই এবং `event::fake()` দিয়ে টেস্ট লেখা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| ইভেন্ট ক্লাস/স্ট্রাক্ট | `class ParcelDispatched` + `Dispatchable` | `#[derive(Event)] pub struct ParcelDispatched` |
| ইভেন্ট ডিসপ্যাচ | `ParcelDispatched::dispatch($parcel)` | `ParcelDispatched { ... }.dispatch().await?` |
| কিউড লিসেনার | `implements ShouldQueue` | `#[listener(queued, tries = 3)]` |
| ব্রডকাস্ট চ্যানেল | `implements ShouldBroadcast` + `broadcastOn()` | `#[event(broadcast(private = "parcels.{parcel_id}"))]` |
| চ্যানেল অথরাইজেশন | `Broadcast::channel('parcels.{parcel}', ...)` | `channel.private("parcels.{parcel}", handler)` |
| লিসেনার লিস্ট | `php artisan event:list` | `laravel event:list` |

```mermaid
flowchart LR
    A["Handler dispatches ParcelDispatched"] --> B["Sync #[listener] runs inline"]
    A --> C["#[listener(queued)] pushed to Queue"]
    A --> D["#[event(broadcast)] sent to Reverb"]
    D --> E["Channel Auth (private/presence)"]
    E --> F["Browser / Echo Client receives live JSON"]
```

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

DeshCourier-এ একজন রাইডার পার্সেল ডিসপ্যাচ করলে একসাথে তিনটি কাজ দরকার: (১) কিউতে মার্চেন্টের ইমেইল রসিদ পাঠানো, (২) প্রোফাইল/স্ট্যাটাস বারবার আপডেট হলে ডিবাইন্স করে সামারি পাঠানো, এবং (৩) Reverb প্রাইভেট চ্যানেলে মার্চেন্টের ড্যাশবোর্ডে লাইভ ট্র্যাকিং আপডেট দেখানো।

### ১. ব্রডকাস্টেবল ও কিউয়েবল ইভেন্ট তৈরি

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

### ২. কিউড লিসেনার ও কন্ডিশনাল `should_queue`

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

কোনো মডেল বারবার আপডেট হলে (যেমন হাব স্ক্যানার 10 সেকেন্ডে 3 বার আপডেট করল) `debounce_for` ব্যবহার করলে শেষ আপডেটের পর একবারই লিসেনার চলে:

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

### ৩. Reverb চ্যানেল অথরাইজেশন ও ইভেন্ট ডিসপ্যাচ

`Cargo.toml`-এ `reverb` ফিচার যুক্ত করে `laravel reverb:start` চালাও, তারপর চ্যানেল অথরাইজেশন লেখো:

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

হ্যান্ডলার থেকে ইভেন্ট ডিসপ্যাচ করো:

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

### ৪. `event::fake()` দিয়ে টেস্ট লেখা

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

## কখন ব্যবহার করবে, কখন করবে না

| কাজ | কী ব্যবহার করবে | কেন |
| --- | --- | --- |
| ইমেইল, ওয়েবহুক, অ্যানালিটিক্স | `#[listener(queued)]` | ফেল হলে রিট্রাই হয়, HTTP রেসপন্স স্লো করে না |
| অগুরুত্বপূর্ণ ফায়ার-অ্যান্ড-ফরগেট লগ | `.dispatch_background()?` | মেমোরিতে চলে, ক্র্যাশ করলে রিট্রাই নেই |
| ব্রাউজারে লাইভ স্ট্যাটাস আপডেট | `#[event(broadcast(...))]` + Reverb | রিয়েল-টাইম ওয়েবসকেট পুশ |
| জটিল মাল্টি-স্টেপ পেমেন্ট/ডেলিভারি ফ্লো | Durable Workflows | ধাপভিত্তিক স্টেট ও ক্র্যাশ-রিকভারি দরকার হলে |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!WARNING]
> `#[listener]` অ্যানোটেটেড ফাংশনকে কখনোই আবার `events.listen(...)` দিয়ে ম্যানুয়ালি রেজিস্টার করো না। তাহলে প্রতিটি ইভেন্ট ডিসপ্যাচে লিসেনার দুইবার চলবে! `laravel event:list` চালিয়ে সবসময় লিসেনার তালিকা মিলিয়ে নাও।

- **চ্যানেল অথরাইজেশনে ইউজার চেক বাদ দেওয়া:** `channel.private(...)` কলব্যাক যদি `Authenticated<User>` ছাড়াই `true` রিটার্ন করে, তবে গেস্টরাও সাবস্ক্রাইব করতে পারবে।
- **`dispatch_background()`-এ জরুরি কাজ দেওয়া:** ব্যাকগ্রাউন্ড ইভেন্ট শুধু মেমোরিতে থাকে এবং রিট্রাই হয় না। সার্ভার রিস্টার্ট হলে সেগুলো হারিয়ে যাবে; জরুরি কাজের জন্য সবসময় `#[listener(queued)]` ব্যবহার করো।
- **সেন্সিটিভ ফিল্ড ব্রডকাস্ট পেলোডে লিক করা:** ব্রডকাস্টেড স্ট্রাক্টের সব `pub` ফিল্ড JSON-এ যায়। ইন্টারনাল ফিল্ডে `#[event(skip)]` বা `pub(crate)` ব্যবহার করো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এ `CodCollected` ইভেন্ট তৈরি করো:
1. `#[derive(Event, Queueable)]` এবং `private = "merchants.{merchant_id}"` চ্যানেলে ব্রডকাস্ট কনফিগার করো।
2. `rider_secret_pin` ফিল্ডটিকে `#[event(skip)]` দিয়ে ব্রডকাস্ট পেলোড থেকে লুকাও।
3. একটি `#[listener(queued, tries = 5)]` লিখে মার্চেন্টের ওয়ালেট ব্যালেন্স আপডেট করো।

## পরবর্তী ধাপ

- ফাইল আপলোড, S3 ও প্রিসাইন্ড URL শিখতে পড়ো: [Laravel Rust-এ ফাইল স্টোরেজ ও আপলোড](/laravel-rust/file-storage-and-uploads-in-laravel-rust)
- এক স্ট্রাক্ট থেকে Mail, SMS ও Slack নোটিফিকেশন পাঠাতে পড়ো: [Laravel Rust-এ নোটিফিকেশন](/laravel-rust/notifications-in-laravel-rust)

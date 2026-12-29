---
id: "notifications-in-laravel-rust"
slug: "notifications-in-laravel-rust"
locale: "en"
translation_key: "notifications-in-laravel-rust"
title_bn: "Laravel Rust-এ নোটিফিকেশন: এক স্ট্রাক্ট থেকেই Mail, SMS ও Slack ডেলিভারি"
title_en: "Notifications in Laravel Rust: Mail, SMS, and Slack from One Struct"
summary_bn: "Laravel Rust (v0.7.0)-এ #[notification] ম্যাক্রো, ReceivesMail/ReceivesSms/ReceivesSlack ট্রেইট, ডায়নামিক channels(), কিউড নোটিফিকেশন এবং notification::fake() টেস্টিং শেখো।"
summary_en: "Learn multi-channel notifications in Laravel Rust (v0.7.0) with #[notification], ReceivesMail/ReceivesSms/ReceivesSlack traits, dynamic channels(), queued delivery, and notification::fake() testing."
content_type: "guide"
track: "laravel-rust"
category: "notifications"
tags: ["notifications", "mail", "sms", "slack", "queues", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["sending-email-in-laravel-rust", "queues-and-jobs-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Notifications"
    url: "https://laravel.com/rust/docs/notifications"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/notifications.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/notifications.md"
    kind: "github"
---

## What You'll Learn

- Sending `mail`, `sms`, and `slack` messages from a single struct using `#[notification]`.
- Enforcing compile-time channel safety via `ReceivesMail`, `ReceivesSms`, and `ReceivesSlack`.
- Selecting channels dynamically per recipient with `channels(&self, user, &mut Selected<Self, User>)`.
- Offloading delivery with `notification::to(&user).queue(...)` and testing with `notification::fake()`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| Notification type | `class CodSettled extends Notification` | `pub struct CodSettled` + `#[notification] impl` |
| Choose channels | `public function via($notifiable): array` | `fn channels(&self, user: &User, channels: &mut Selected<Self, User>)` |
| Channel routing | `routeNotificationForSms()` | `impl ReceivesSms for User` |
| Queued send | `$user->notify(new CodSettled(...))` | `notification::to(&user).queue(CodSettled { ... }).await?` |
| Send to many | `Notification::send($users, ...)` | `notification::to(&users).send(...).await?` |
| Fake in tests | `Notification::fake()` | `let notifications = notification::fake();` |

```mermaid
flowchart LR
    A["notification::to(&merchant).queue(CodSettled)"] --> B["channels() selects Mail + optional SMS"]
    B --> C{"ReceivesMail / ReceivesSms returns Some?"}
    C -->|"Some(addr)"| D["Render & enqueue provider job"]
    C -->|"None"| E["Skip channel cleanly without error"]
    D --> F["Mail / SMS / Slack delivered"]
```

## Step-by-Step Implementation (DeshCourier Domain)

When a DeshCourier merchant's COD settlement completes, we always send an email, and we also send an SMS when the payout is at least 10,000 BDT and the merchant has `sms_alerts` enabled. Operations teams can receive Slack alerts from the same struct via a second `#[notification]` block.

### 1. Implementing `ReceivesMail` and `ReceivesSms`

```rust
// src/models/user.rs
use laravel::mail::Address;
use laravel::notification::{ReceivesMail, ReceivesSms};
use laravel::sms::PhoneNumber;

use crate::models::User;

impl ReceivesMail for User {
    fn mail_address(&self) -> Option<Address> {
        Some(Address::new(&self.email).with_name(&self.name))
    }
}

impl ReceivesSms for User {
    fn sms_number(&self) -> Option<PhoneNumber> {
        self.phone.as_deref().map(PhoneNumber::new)
    }
}
```

If a user has no phone number (`None`), Laravel Rust skips the SMS channel cleanly without throwing an error and still delivers the email.

### 2. Writing `#[notification]` with Dynamic `channels()`

```rust
// src/notifications/cod_settled.rs
use laravel::mail::Mailable;
use laravel::notification;
use laravel::notification::{Mail, Selected, Sms};

use crate::mail::CodSettledEmail;
use crate::models::{CodSettlement, User};

pub struct CodSettled {
    pub settlement: CodSettlement,
}

#[notification]
impl CodSettled {
    fn channels(&self, user: &User, channels: &mut Selected<Self, User>) {
        channels.add(Mail);

        if user.sms_alerts && self.settlement.amount_bdt >= 10_000 {
            channels.add(Sms);
        }
    }

    fn mail(&self, user: &User) -> impl Mailable {
        CodSettledEmail {
            name: user.name.clone(),
            settlement_id: self.settlement.id,
            amount_bdt: self.settlement.amount_bdt,
        }
    }

    fn sms(&self, _user: &User) -> String {
        format!(
            "DeshCourier: COD settlement #{} ({} BDT) has been transferred.",
            self.settlement.id, self.settlement.amount_bdt
        )
    }
}
```

### 3. Queueing Notifications from a Handler

```rust
// src/http/handlers/settlements.rs
use laravel::notification;
use laravel::prelude::*;
use laravel::time::ToSpan;

use crate::models::CodSettlement;
use crate::notifications::cod_settled::CodSettled;

pub async fn mark_paid(Params(id): Params<i64>) -> laravel::Result<Redirect> {
    let settlement = CodSettlement::query()
        .with(CodSettlement::merchant_user)
        .find_or_fail(id)
        .await?;

    notification::to(&settlement.merchant_user)
        .queue(CodSettled { settlement: settlement.clone() })
        .delay(10.seconds())
        .on_queue("notifications")
        .await?;

    Ok(Redirect::back())
}
```

### 4. Testing with `notification::fake()`

`notification::fake()` skips real provider calls while still building and rendering each message, catching template or phone formatting bugs inside tests:

```rust
use laravel::notification;
use laravel::testing::prelude::*;

#[laravel::test]
async fn settling_cod_notifies_merchant(app: Application) -> laravel::Result<()> {
    let notifications = notification::fake();

    app.post("/settlements/1/pay").await.assert_redirect();

    notifications.assert_count(1);

    Ok(())
}
```

## When to Use It, When Not To

| Scenario | Best Choice | Why |
| --- | --- | --- |
| Short alerts across Mail, SMS, Slack | `#[notification]` | Centralizes channel routing and user preferences |
| Rich transactional email with attachments | Direct `Mailable` + `mail::to()` | Simpler when only one custom email layout is needed |
| Multiple recipient types (`User` and `Team`) | Separate `#[notification] impl` blocks | Keeps each notifiable type compile-time checked |

## Common Mistakes & Production Gotchas

> [!WARNING]
> Channel methods (`mail`, `sms`, `slack`) are synchronous. Eager-load all required models and relations (`.with(...)`) before dispatching the notification.

- **Calling `.send()` in HTTP handlers:** `.send()` waits on external Mail/SMS provider round trips. Always use `.queue(...)` in request handlers.
- **Missing channel traits on the notifiable:** If your `#[notification]` implements `sms`, sending it to a type without `ReceivesSms` fails at compile time.
- **Sending Slack to a team:** Write a second `#[notification] impl CodSettled` whose methods take `&Team` (implementing `ReceivesSlack`).

## Try It Yourself (Mini Challenge)

For DeshCourier's `Hub` model (which has `slack_channel_id: Option<String>`):
1. Implement `ReceivesSlack` on `Hub`.
2. Create a `ParcelDelayed` notification with a `slack(&self, _hub: &Hub) -> laravel::Result<Message>` method that includes a "View Parcel" link button.

## Next Steps

- Automate recurring tasks with cron in code: [Task Scheduling in Laravel Rust](/laravel-rust/task-scheduling-in-laravel-rust)
- Deploy your Laravel Rust app to Laravel Cloud: [Deploying Laravel Rust to Laravel Cloud](/laravel-rust/deploying-laravel-rust-to-laravel-cloud)

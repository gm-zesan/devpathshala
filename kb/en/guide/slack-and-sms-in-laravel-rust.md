---
id: "slack-and-sms-in-laravel-rust"
slug: "slack-and-sms-in-laravel-rust"
locale: "en"
translation_key: "slack-and-sms-in-laravel-rust"
title_bn: "Laravel Rust-এ Slack Block Kit ও SMS: Message, ReceivesSlack, Telnyx ও কিউড SMS"
title_en: "Slack Block Kit and SMS in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::slack দিয়ে Block Kit মেসেজ, ReceivesSlack ও OAuth ওয়ার্কস্পেস ইনস্টল এবং laravel::sms দিয়ে Telnyx ও কিউড SMS পাঠানো শেখো।"
summary_en: "Send rich Slack Block Kit notifications with ReceivesSlack and OAuth workspace installs, and dispatch queued SMS alerts via laravel::sms and Telnyx in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "notifications"
tags: ["slack", "sms", "notifications", "telnyx", "block-kit", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["notifications-in-laravel-rust", "queues-and-jobs-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Slack"
    url: "https://laravel.com/rust/docs/slack"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - SMS"
    url: "https://laravel.com/rust/docs/sms"
    kind: "official-docs"
---

## What You Will Learn

- Building Slack Block Kit notifications with `laravel::slack::{Message, Section, Button, markdown!}` and routing via `ReceivesSlack`.
- Connecting customer Slack workspaces with `slack::authorize_url` and `slack::install`.
- Sending immediate and queued SMS via `laravel::sms::to(phone)`, `.queue()`, and named Telnyx senders.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Slack Block Kit | `SlackMessage` + `headerBlock` / `sectionBlock` | `Message::new(...).header(...).section(...).actions([...])` |
| Slack routing | `routeNotificationForSlack()` | `impl ReceivesSlack for Hub { fn slack_route(...) }` |
| Send SMS | Vonage / Twilio notification channel | Built-in `sms::to("+8801...").send(...).await?` |
| Queued SMS | `ShouldQueue` on notification | `sms::to(...).queue(...).delay(5.minutes()).on_queue("sms").await?` |

## Slack & SMS Delivery Flow

```mermaid
flowchart LR
    A["Parcel Delivered Event"] --> B["Slack: Message + Block Kit -> ReceivesSlack"]
    A --> C["SMS: sms::to(phone).queue(...).on_queue('sms')"]
    B --> D["Merchant Slack Channel / Webhook"]
    C --> E["Queue Worker -> Telnyx / Configured Sender"]
```

## When to Use Each Channel

| Channel | When to Use | When to Avoid |
|---|---|---|
| Slack Block Kit | Internal hub SLA alerts and enterprise merchant dispatch alerts | Personal customer OTPs |
| `sms::to().queue()` | Customer delivery updates and rider alerts without blocking HTTP handlers | Immediate login OTPs (use direct `.send().await?`) |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: `ReceivesSlack` and Block Kit Notifications

```rust
use laravel::notification::{ReceivesSlack, notification};
use laravel::slack::{self, Button, Message, Route, Section};

use crate::models::Hub;

impl ReceivesSlack for Hub {
    fn slack_route(&self) -> Option<Route> {
        self.slack_channel_id.as_deref().map(Route::channel)
    }
}

pub struct HubDelayAlert {
    pub hub_name: String,
    pub delayed_count: u64,
    pub dashboard_url: String,
}

#[notification]
impl HubDelayAlert {
    fn slack(&self, _hub: &Hub) -> Message {
        Message::new(format!("{} delayed parcels at {}", self.delayed_count, self.hub_name))
            .header("Hub SLA Alert")
            .section(Section::new(slack::markdown!(
                "*{}* has `{}` parcels past SLA.",
                self.hub_name,
                self.delayed_count,
            )))
            .actions([Button::link("Inspect Hub", &self.dashboard_url).primary()])
    }
}
```

### Step 2: Queued SMS Alerts

```rust
use laravel::prelude::*;
use laravel::sms;

pub async fn notify_recipient_sms(phone: &str, tracking_code: &str) -> laravel::Result<()> {
    sms::to(phone)
        .queue(format!("DeshCourier: Parcel {tracking_code} is out for delivery."))
        .delay(1.minute())
        .on_queue("sms")
        .await?;

    Ok(())
}
```

## Production Gotchas & Debugging

- **Validate Slack OAuth `state`:** Store a random `state` in session before redirecting and check it with `laravel::abort_unless(state == sent, 403)?` on callback.
- **Normalize phone numbers to E.164:** Always format numbers as `+8801XXXXXXXXX` before passing them to `sms::to`.

## Mini Challenge

Add a named `"alerts"` Telnyx sender in `src/app.rs` via `config.sms.add_sender("alerts", ...)` and send a delayed hub alert through `.sender("alerts")`.

## Next Steps

- Build reusable Laravel Rust library crates: [Package Development in Laravel Rust](/laravel-rust/package-development-in-laravel-rust)

---
id: "slack-and-sms-in-laravel-rust"
slug: "slack-and-sms-in-laravel-rust"
locale: "bn"
translation_key: "slack-and-sms-in-laravel-rust"
title_bn: "Laravel Rust-এ Slack Block Kit ও SMS: Message, ReceivesSlack, Telnyx ও কিউড SMS"
title_en: "Slack Block Kit and SMS in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::slack দিয়ে Block Kit মেসেজ, ReceivesSlack ও OAuth ওয়ার্কস্পেস ইনস্টল এবং laravel::sms দিয়ে Telnyx ও কিউড SMS পাঠানো শেখো।"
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

## কী শিখবে

- `laravel::slack::{Message, Section, Button, markdown!}` দিয়ে রিচ Slack Block Kit নোটিফিকেশন ও `ReceivesSlack` ট্রেইট ইমপ্লিমেন্ট করা।
- `slack::authorize_url` ও `slack::install` দিয়ে মার্চেন্টদের নিজস্ব Slack ওয়ার্কস্পেস কানেক্ট করা।
- `laravel::sms::to(phone).send()` ও `.queue().delay().on_queue("sms")` দিয়ে ডেলিভারি SMS ও মাল্টিপল Telnyx সেন্ডার পরিচালনা করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Slack Block Kit | `SlackMessage` + `headerBlock` / `sectionBlock` | `Message::new(...).header(...).section(...).actions([...])` |
| Slack রাউটিং | `routeNotificationForSlack()` | `impl ReceivesSlack for Hub { fn slack_route(...) }` |
| SMS পাঠানো | Vonage / Twilio নোটিফিকেশন চ্যানেল | বিল্ট-ইন `sms::to("+8801...").send(...).await?` |
| কিউড SMS | নোটিফিকেশনে `ShouldQueue` | `sms::to(...).queue(...).delay(5.minutes()).on_queue("sms").await?` |

## Slack ও SMS ডেলিভারি ফ্লো

```mermaid
flowchart LR
    A["Parcel Delivered Event"] --> B["Slack: Message + Block Kit -> ReceivesSlack"]
    A --> C["SMS: sms::to(phone).queue(...).on_queue('sms')"]
    B --> D["Merchant Slack Channel / Webhook"]
    C --> E["Queue Worker -> Telnyx / Configured Sender"]
```

## কখন ব্যবহার করবে, কখন করবে না

| চ্যানেল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| Slack Block Kit | DeshCourier-এর ইন্টারনাল হাব অ্যালার্ট ও এন্টারপ্রাইজ মার্চেন্টদের ডিসপ্যাচ অ্যালার্ট | সাধারণ কাস্টমারদের ব্যক্তিগত OTP-তে |
| `sms::to().queue()` | কাস্টমার ডেলিভারি আপডেট ও রাইডার অ্যালার্ট যাতে HTTP হ্যান্ডলার ধীর না হয় | তাৎক্ষণিক লগইন OTP-তে (সেখানে সরাসরি `.send().await?` ভালো) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `ReceivesSlack` ও Block Kit নোটিফিকেশন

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

### ধাপ ২: কিউড SMS ও কাস্টম সেন্ডার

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

## প্রোডাকশন গটচা ও ডিবাগিং

- **Slack OAuth স্টেট যাচাই:** মার্চেন্টদের ওয়ার্কস্পেস কানেক্ট করার সময় অবশ্যই `session.put("slack_state", &state)` সেভ করে কলব্যাকে `laravel::abort_unless(state == sent, 403)?` চেক করবে।
- **E.164 ফোন নম্বর ফরম্যাট:** SMS পাঠানোর আগে বাংলাদেশি নম্বর `+8801XXXXXXXXX` E.164 ফরম্যাটে নরমালাইজ করো।

## নিজে চেষ্টা করো (Mini Challenge)

`HubDelayAlert`-এ `sms` চ্যানেল যোগ করো এবং `src/app.rs`-এ `config.sms.add_sender("alerts", ...)` দিয়ে আলাদা অ্যালার্ট সেন্ডার কনফিগার করো।

## পরবর্তী ধাপ

- রিউজেবল Laravel Rust প্যাকেজ তৈরি শিখতে পড়ো: [Laravel Rust-এ প্যাকেজ ডেভেলপমেন্ট](/laravel-rust/package-development-in-laravel-rust)

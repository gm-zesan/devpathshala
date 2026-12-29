---
id: "notifications-in-laravel-rust"
slug: "notifications-in-laravel-rust"
locale: "bn"
translation_key: "notifications-in-laravel-rust"
title_bn: "Laravel Rust-এ নোটিফিকেশন: এক স্ট্রাক্ট থেকেই Mail, SMS ও Slack ডেলিভারি"
title_en: "Notifications in Laravel Rust: Mail, SMS, and Slack from One Struct"
summary_bn: "Laravel Rust (v0.7.0)-এ #[notification] ম্যাক্রো, ReceivesMail/ReceivesSms/ReceivesSlack ট্রেইট, ডায়নামিক channels(), কিউড নোটিফিকেশন এবং notification::fake() টেস্টিং শেখো।"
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

## কী শিখবে

- `#[notification]` দিয়ে এক স্ট্রাক্ট থেকেই `mail`, `sms`, এবং `slack` চ্যানেলে অ্যালার্ট পাঠানো।
- `ReceivesMail`, `ReceivesSms`, ও `ReceivesSlack` ট্রেইট ইমপ্লিমেন্ট করে কম্পাইল-টাইমে চ্যানেল সেফটি নিশ্চিত করা।
- `channels(&self, user, &mut Selected<Self, User>)` দিয়ে ইউজারের পছন্দ বা অ্যামাউন্ট অনুযায়ী ডায়নামিক চ্যানেল বাছাই।
- `notification::to(&user).queue(...)` দিয়ে ব্যাকগ্রাউন্ড ডেলিভারি এবং `notification::fake()` দিয়ে টেস্ট লেখা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| নোটিফিকেশন ক্লাস | `class CodSettled extends Notification` | `pub struct CodSettled` + `#[notification] impl` |
| চ্যানেল বাছাই | `public function via($notifiable): array` | `fn channels(&self, user: &User, channels: &mut Selected<Self, User>)` |
| রাউটিং মেথড | `routeNotificationForSms()` | `impl ReceivesSms for User` |
| কিউড সেন্ড | `$user->notify(new CodSettled(...))` | `notification::to(&user).queue(CodSettled { ... }).await?` |
| একসাথে অনেকজনকে | `Notification::send($users, ...)` | `notification::to(&users).send(...).await?` |
| টেস্ট ফেক | `Notification::fake()` | `let notifications = notification::fake();` |

```mermaid
flowchart LR
    A["notification::to(&merchant).queue(CodSettled)"] --> B["channels() selects Mail + optional SMS"]
    B --> C{"ReceivesMail / ReceivesSms returns Some?"}
    C -->|"Some(addr)"| D["Render & enqueue provider job"]
    C -->|"None"| E["Skip channel cleanly without error"]
    D --> F["Mail / SMS / Slack delivered"]
```

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

DeshCourier-এ একজন মার্চেন্টের COD সেটেলমেন্ট সম্পন্ন হলে আমরা সবসময় ইমেইল পাঠাব, কিন্তু অ্যামাউন্ট 10,000 টাকার বেশি হলে এবং মার্চেন্ট `sms_alerts = true` চালু রাখলে সাথে SMS-ও পাঠাব। অপস টিমের জন্য একই স্ট্রাক্টে Slack চ্যানেলও যুক্ত করা যায়।

### ১. নোটিফায়েবল মডেলে `ReceivesMail`, `ReceivesSms`, `ReceivesSlack` ইমপ্লিমেন্ট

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

যদি কোনো ইউজারের ফোন নম্বর `None` হয়, Laravel Rust কোনো এরর না দিয়ে শুধু SMS চ্যানেলটি স্কিপ করে ইমেইল পাঠিয়ে দেয়।

### ২. `#[notification]` এবং ডায়নামিক `channels()` লেখা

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

### ৩. হ্যান্ডলার থেকে কিউতে নোটিফিকেশন পাঠানো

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

### ৪. `notification::fake()` দিয়ে টেস্ট লেখা

`notification::fake()` আসল প্রোভাইডারে কল না করলেও প্রতিটি চ্যানেলের মেসেজ রেন্ডার করে যাচাই করে, ফলে টেমপ্লেট বা ফোন নম্বরের ভুল টেস্টেই ধরা পড়ে:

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

## কখন ব্যবহার করবে, কখন করবে না

| পরিস্থিতি | কী ব্যবহার করবে | কেন |
| --- | --- | --- |
| ছোট অ্যালার্ট একাধিক চ্যানেলে (Mail + SMS + Slack) | `#[notification]` | এক স্ট্রাক্ট থেকে চ্যানেল রাউটিং ও প্রেফারেন্স হ্যান্ডল হয় |
| বড় অ্যাটাচমেন্ট বা কাস্টম ডিজাইনের ট্রানজ্যাকশনাল ইমেইল | সরাসরি `Mailable` + `mail::to()` | একক ইমেইল লেআউটের জন্য সরল |
| একাধিক নোটিফায়েবল টাইপ (`User` ও `Team`) | আলাদা দুটি `#[notification] impl` ব্লক | প্রতিটি ব্লক নিজস্ব টাইপের জন্য কম্পাইল-টাইম সেফ |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!WARNING]
> নোটিফিকেশনের `mail`, `sms`, `slack` মেথডগুলো সিঙ্ক্রোনাস। তাই প্রয়োজনীয় রিলেশন বা মডেল (`.with(...)`) নোটিফিকেশন পাঠানোর আগেই লোড করে নাও।

- **হ্যান্ডলারে `.send()` কল করা:** `.send()` এক্সটার্নাল Mail/SMS প্রোভাইডারের রেসপন্সের জন্য অপেক্ষা করে, যা HTTP রেসপন্স স্লো করে। প্রোডাকশনে সবসময় `.queue(...)` ব্যবহার করো।
- **ট্রেইট ইমপ্লিমেন্ট না করে চ্যানেল যুক্ত করা:** `CodSettled`-এ `sms` মেথড থাকলে যে টাইপে নোটিফিকেশন পাঠাচ্ছ তার ওপর `ReceivesSms` ইমপ্লিমেন্ট না থাকলে কোড কম্পাইলই হবে না।
- **টীম Slack অ্যালার্টের জন্য আলাদা `impl`:** `User`-এ Mail/SMS আর `Team`-এ Slack পাঠাতে চাইলে একই `CodSettled` স্ট্রাক্টের ওপর `&Team` প্যারামিটার নিয়ে দ্বিতীয় `#[notification] impl CodSettled` ব্লক লেখো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর `Hub` (যার `slack_channel_id: Option<String>` আছে) মডেলের জন্য:
1. `ReceivesSlack` ইমপ্লিমেন্ট করো।
2. `ParcelDelayed` নোটিফিকেশন তৈরি করে `&Hub`-এর জন্য একটি `slack(&self, _hub: &Hub) -> laravel::Result<Message>` মেথড লেখো যাতে একটি "View Parcel" লিংক বাটন থাকে।

## পরবর্তী ধাপ

- ক্রন শিডিউলিং ও সিঙ্গল-সার্ভার লক শিখতে পড়ো: [Laravel Rust-এ টাস্ক শিডিউলিং](/laravel-rust/task-scheduling-in-laravel-rust)
- Laravel Cloud-এ প্রোডাকশন ডিপ্লয়মেন্ট শিখতে পড়ো: [Laravel Cloud-এ Laravel Rust ডিপ্লয় করা](/laravel-rust/deploying-laravel-rust-to-laravel-cloud)

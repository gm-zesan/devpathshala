---
id: "sending-email-in-laravel-rust"
slug: "sending-email-in-laravel-rust"
locale: "bn"
translation_key: "sending-email-in-laravel-rust"
title_bn: "Laravel Rust-এ Email পাঠানো: Mailable, Resend, SES, Failover, Queueing ও mail::fake()"
title_en: "Sending Email in Laravel Rust"
summary_bn: "Laravel Rust v0.7.0-এ #[derive(Mailable)], Resend ও Amazon SES ট্রান্সপোর্ট, MailerConfig::failover, MAIL_TRIES/MAIL_BACKOFF, অ্যাটাচমেন্ট এবং mail::fake() টেস্টিং শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "mail"
tags: ["mail", "resend", "ses", "queues", "laravel-rust", "php-to-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 11
prerequisites: ["getting-started-with-laravel-rust", "queues-and-jobs-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Mail"
    url: "https://laravel.com/rust/docs/mail"
    kind: "official-docs"
  - label: "Laravel Rust GitHub - mail.md (0.x)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/mail.md"
    kind: "github"
---

# Laravel Rust-এ Email পাঠানো: Mailable, Resend, SES, Failover, Queueing ও mail::fake()

**DeshCourier**-এ প্রতিদিন হাজারো পার্সেল ডেলিভারি কনফার্মেশন আর COD সেটেলমেন্ট ইনভয়েস ইমেইল পাঠাতে হয়। Laravel PHP-তে আমরা `Mailable` ক্লাস আর SMTP/SES ব্যবহার করি। Laravel Rust (v0.7.0) একই ডেভেলপার-বান্ধব `#[derive(Mailable)]` দেয়, তবে আধুনিক HTTP API-ভিত্তিক ট্রান্সপোর্ট (`resend`, `ses`, `log`, `failover`) নিয়ে আসে এবং কিউ করার আগেই টেমপ্লেট ভ্যালিডেট করে ফেলে।

## কী শিখবে

- কেন Laravel Rust-এ বিল্ট-ইন SMTP নেই এবং কীভাবে `resend`, `ses`, `log` ও `MailerConfig::failover` সেটআপ করবে
- `#[derive(Mailable)]` দিয়ে স্ট্যাটিক ও ডাইনামিক সাবজেক্ট, ভিউ ও PDF অ্যাটাচমেন্ট
- `mail::to(...).queue(...)` বনাম `#[job]`-এর ভেতর `send()` করার গুরুত্বপূর্ণ পার্থক্য
- `MAIL_TRIES` ও `MAIL_BACKOFF` দিয়ে প্রোডাকশন রিট্রাই টিউনিং
- `mail::fake()` দিয়ে টেমপ্লেট ও অ্যাটাচমেন্টসহ সম্পূর্ণ ফিচার টেস্ট

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| ফিচার | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| মেইলেবল ডিফিনিশন | `class CodReceipt extends Mailable` | `#[derive(Mailable)] #[mail(subject = "...", view = "...")]` |
| ডিফল্ট ট্রান্সপোর্ট | `log` বা `smtp` | `log` (বিল্ট-ইন: `resend`, `ses`, `log`, `failover`; কোনো বিল্ট-ইন SMTP নেই) |
| কিউয়ে পাঠানো | `Mail::to($u)->queue($m)` (ওয়ার্কারে রেন্ডার হয়) | `mail::to(&u).queue(m).await?` (হ্যান্ডলারেই রেন্ডার ও এনক্রিপ্ট হয়) |
| ফেইলওভার মেইলার | `config/mail.php` failover | `MailerConfig::failover(["resend", "ses"])` |
| টেস্টিং ফেক | `Mail::fake()` | `let mail = mail::fake();` |

```php
// Laravel PHP
Mail::to($merchant)
    ->queue((new CodSettlementReceipt($settlement))->onQueue('mail'));
```

```rust
// Laravel Rust (v0.7.0)
use laravel::mail;
use laravel::time::ToSpan;

mail::to(&merchant)
    .queue(CodSettlementReceipt {
        settlement_id: settlement.id,
        total_bdt: settlement.total_bdt,
        dashboard_url: format!("https://deshcourier.bd/settlements/{}", settlement.id),
    })
    .on_connection("redis")
    .on_queue("mail")
    .delay(1.minutes())
    .await?;
```

### `mail::to().queue()` বনাম জবের ভেতর `send()`

```mermaid
flowchart TB
    subgraph A["প্যাটার্ন ১: mail::to(&merchant).queue(...)"]
        A1[HTTP Handler] --> A2[Template Render ও Validation]
        A2 --> A3[Encrypted Payload Queue-তে পুশ]
        A3 --> A4[Worker শুধু API দিয়ে Send করে]
    end
    subgraph B["প্যাটার্ন ২: Dispatch Job -> mail::to().send()"]
        B1[HTTP Handler] --> B2[Queue Job Push]
        B2 --> B3[Worker ফ্রেশ DB ডেটা পড়ে Render করে]
        B3 --> B4[API দিয়ে Send করে]
    end
```

## কখন ব্যবহার করবে, কখন করবে না

| মেইল স্ট্র্যাটেজি | সেরা ব্যবহার | সতর্কতা |
| --- | --- | --- |
| `mail::to().queue()` | তাৎক্ষণিক ডেলিভারি কনফার্মেশন, OTP বা রিসিট | ডিলেড মেইলে কিউ করার সময়ের পুরনো ডেটাই থাকবে |
| `#[job]` থেকে `mail::to().send()` | ২৪ ঘণ্টা পরের পেমেন্ট রিমাইন্ডার ("as of sending" ডেটা) | টেমপ্লেট বাগ রিকোয়েস্ট টাইমে ধরা পড়বে না |
| `MailerConfig::failover(["resend", "ses"])` | মিশন-ক্রিটিক্যাল ট্রানজ্যাকশনাল মেইল | দুটি প্রোভাইডারেই ডোমেইন DKIM/SPF ভেরিফাইড রাখতে হবে |
| কাস্টম `Transport` ট্রেইট | নিজস্ব অন-প্রেমিস SMTP সার্ভার | বিল্ট-ইন SMTP না থাকায় নিজে ইম্প্লিমেন্ট করতে হবে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. Resend, SES ও Failover মেইলার কনফিগারেশন

সবচেয়ে দ্রুত আসল ইমেইল পাঠাতে `.env`-এ Resend সেট করো:

```env
MAIL_MAILER=resend
RESEND_API_KEY=re_live_xxxxxxxxxxxx
MAIL_FROM_ADDRESS=noreply@deshcourier.bd
MAIL_FROM_NAME="DeshCourier"
MAIL_TRIES=8
MAIL_BACKOFF=10,60,600
```

প্রোডাকশনে Resend ও Amazon SES-এর মধ্যে অটো-ফেইলওভার রাখতে `src/config/mail.rs`-এ মেইলার যোগ করো:

```rust
// src/config/mail.rs
use laravel::config::mail::{Mail, MailerConfig, Resend};
use laravel::config::{self, Env};

#[config::section]
fn mail(env: &Env) -> Mail {
    let mut mail = Mail::from_env(env);

    mail.add_mailer("failover", MailerConfig::failover(["resend", "ses"]));
    mail.add_mailer(
        "campaigns",
        Resend::new(env.require::<String>("RESEND_CAMPAIGN_KEY")),
    );

    mail
}
```

### ২. `#[derive(Mailable)]` দিয়ে টাইপড ইমেইল তৈরি

```rust
// src/mail/cod_settlement_receipt.rs
use laravel::mail::Mailable;

#[derive(Mailable)]
#[mail(
    subject = "DeshCourier COD Settlement #{settlement_id} Paid",
    view = "mail.cod_settlement_receipt"
)]
pub struct CodSettlementReceipt {
    pub settlement_id: i64,
    pub total_bdt: i64,
    pub dashboard_url: String,
}
```

ডাইনামিক বা লোকালাইজড সাবজেক্টের জন্য `#[mail(subject = Self::subject)]` ব্যবহার করা যায়। এছাড়া Resend ব্যবহার করলে `resend::Template::new("welcome").variable(...)` এবং `resend::Topic::new(...)` সরাসরি `Message`-এ যোগ করা যায়।

### ৩. নির্দিষ্ট মেইলার, রিট্রাই ও `mail::fake()` টেস্টিং

```rust
use laravel::mail;
use laravel::testing::prelude::*;

use crate::mail::CodSettlementReceipt;

#[laravel::test]
async fn settling_cod_queues_merchant_receipt(app: Application) -> laravel::Result<()> {
    let fake_mail = mail::fake();

    app.post("/settlements/42/pay").await.assert_ok();

    fake_mail.assert_queued::<CodSettlementReceipt>();
    Ok(())
}
```

> [!NOTE]
> `mail::fake()` টেস্টের সময়ই তোমার মেইল ভিউ রেন্ডার করে এবং `from_path` বা `from_storage` অ্যাটাচমেন্ট ফাইল পড়ে দেখে। ফলে কিউড মেইল হলেও ব্রোকেন টেমপ্লেট বা মিসিং PDF ফাইল টেস্টেই ধরা পড়ে যায়!

## প্রোডাকশন গটচা ও ডিবাগিং

1. **`MAIL_MAILER=smtp` কাজ করছে না:** Laravel Rust-এ বিল্ট-ইন SMTP ড্রাইভার নেই। প্রোডাকশনে `resend`, `ses` বা `failover` ব্যবহার করো, অথবা নিজস্ব SMTP-র জন্য `Transport` ট্রেইট ইম্প্লিমেন্ট করো।
2. **ডিফল্ট ৩ রিট্রাই যথেষ্ট নাও হতে পারে:** প্রোভাইডার ৫-১০ মিনিট ডাউন থাকলে ডিফল্ট ৩ রিট্রাই (10s, 60s) শেষ হয়ে মেইল `failed_jobs`-এ চলে যেতে পারে। `.env`-এ `MAIL_TRIES=8` এবং `MAIL_BACKOFF=10,60,600` দিয়ে রাখো।
3. **ডিলেড মেইলে পুরনো ডেটা:** `mail::to(&merchant).queue(...).delay(24.hours())` দিলে ২৪ ঘণ্টা আগের রেন্ডার করা ডেটাই যাবে। পাঠানোর মুহূর্তের ফ্রেশ ডেটা চাইলে একটা `#[job]` ডিসপ্যাচ করে তার ভেতর `mail::to(&merchant).send(...)` কল করো।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `ParcelDeliveredMail` মেইলেবল বানাও যেখানে:
- `tracking_code: String` ও `recipient_name: String` ফিল্ড থাকবে
- `#[mail(subject = "Parcel {tracking_code} Delivered", view = "mail.parcel_delivered")]` থাকবে
- টেস্টে `mail::fake()` দিয়ে প্রমাণ করো যে ডেলিভারি এন্ডপয়েন্ট কল করলে মেইলটি কিউ হয়েছে।

<details>
<summary>সমাধানের ইঙ্গিত (Hint)</summary>

`#[derive(Mailable)]` যোগ করে হ্যান্ডলারে `mail::to(&parcel.merchant).queue(ParcelDeliveredMail { tracking_code, recipient_name }).await?;` কল করো। টেস্টে `let fake = mail::fake();` নিয়ে `fake.assert_queued::<ParcelDeliveredMail>();` যাচাই করো।

</details>

## পরবর্তী ধাপ

তোমার অ্যাপ্লিকেশন Docker বা Linux VPS-এ প্রোডাকশন ডিপ্লয় করতে পরের গাইডটি পড়ো: [Laravel Rust VPS ও Docker ডিপ্লয়মেন্ট](/tracks/laravel-rust/deploying-laravel-rust-to-a-vps-or-docker)।

---
id: "sending-email-in-laravel-rust"
slug: "sending-email-in-laravel-rust"
locale: "en"
translation_key: "sending-email-in-laravel-rust"
title_bn: "Laravel Rust-এ Email পাঠানো: Mailable, Resend, SES, Failover, Queueing ও mail::fake()"
title_en: "Sending Email in Laravel Rust"
summary_bn: "Laravel Rust v0.7.0-এ #[derive(Mailable)], Resend ও Amazon SES ট্রান্সপোর্ট, MailerConfig::failover, MAIL_TRIES/MAIL_BACKOFF, অ্যাটাচমেন্ট এবং mail::fake() টেস্টিং শেখো।"
summary_en: "Learn how to use #[derive(Mailable)], Resend and Amazon SES transports, MailerConfig::failover, MAIL_TRIES/MAIL_BACKOFF, attachments, and mail::fake() testing in Laravel Rust v0.7.0."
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

# Sending Email in Laravel Rust: Mailable, Resend, SES, Failover, Queueing, and mail::fake()

At **DeshCourier**, we send thousands of parcel delivery confirmations and COD settlement invoices every day. In Laravel PHP, we rely on the `Mailable` class and SMTP/SES. Laravel Rust (v0.7.0) provides the same developer-friendly `#[derive(Mailable)]` experience, but introduces modern HTTP API-based transports (`resend`, `ses`, `log`, `failover`) and validates templates before they are even queued.

## What You Will Learn

- Why Laravel Rust lacks built-in SMTP and how to set up `resend`, `ses`, `log`, and `MailerConfig::failover`.
- Using `#[derive(Mailable)]` for static and dynamic subjects, views, and PDF attachments.
- The critical difference between `mail::to(...).queue(...)` and calling `send()` inside a `#[job]`.
- Tuning production retries using `MAIL_TRIES` and `MAIL_BACKOFF`.
- Testing full features, including templates and attachments, using `mail::fake()`.

## Quick Comparison (Laravel PHP vs. Laravel Rust)

| Feature | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| Mailable Definition | `class CodReceipt extends Mailable` | `#[derive(Mailable)] #[mail(subject = "...", view = "...")]` |
| Default Transport | `log` or `smtp` | `log` (Built-in: `resend`, `ses`, `log`, `failover`; no built-in SMTP) |
| Queueing | `Mail::to($u)->queue($m)` (rendered by worker) | `mail::to(&u).queue(m).await?` (rendered/encrypted in handler) |
| Failover Mailer | `config/mail.php` failover | `MailerConfig::failover(["resend", "ses"])` |
| Testing Fake | `Mail::fake()` | `let mail = mail::fake();` |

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

### `mail::to().queue()` vs. `send()` inside a Job

```mermaid
flowchart TB
    subgraph A["Pattern 1: mail::to(&merchant).queue(...)"]
        A1[HTTP Handler] --> A2[Template Render & Validation]
        A2 --> A3[Encrypted Payload Pushed to Queue]
        A3 --> A4[Worker sends via API]
    end
    subgraph B["Pattern 2: Dispatch Job -> mail::to().send()"]
        B1[HTTP Handler] --> B2[Queue Job Push]
        B2 --> B3[Worker reads fresh DB data & Renders]
        B3 --> B4[Sends via API]
    end
```

## When to Use Which Strategy

| Mail Strategy | Best Use Case | Warning |
| --- | --- | --- |
| `mail::to().queue()` | Instant delivery confirmations, OTPs, or receipts | Delayed emails will contain data from the time of queueing |
| `#[job]` to `mail::to().send()` | Payment reminders 24 hours later ("as of sending" data) | Template bugs won't be caught at request time |
| `MailerConfig::failover(["resend", "ses"])` | Mission-critical transactional mail | Domain DKIM/SPF must be verified for both providers |
| Custom `Transport` trait | On-premise SMTP servers | You must implement this yourself as there is no built-in SMTP |

## Step-by-Step Implementation

### 1. Resend, SES, and Failover Mailer Configuration

To send real emails quickly, set up Resend in your `.env`:

```env
MAIL_MAILER=resend
RESEND_API_KEY=re_live_xxxxxxxxxxxx
MAIL_FROM_ADDRESS=noreply@deshcourier.bd
MAIL_FROM_NAME="DeshCourier"
MAIL_TRIES=8
MAIL_BACKOFF=10,60,600
```

To maintain automatic failover between Resend and Amazon SES in production, add the mailer to `src/config/mail.rs`:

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

### 2. Creating Typed Emails with `#[derive(Mailable)]`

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

For dynamic or localized subjects, you can use `#[mail(subject = Self::subject)]`. Additionally, if using Resend, you can add `resend::Template::new("welcome").variable(...)` and `resend::Topic::new(...)` directly to the `Message`.

### 3. Specific Mailers, Retries, and `mail::fake()` Testing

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
> `mail::fake()` renders your mail view during the test and checks `from_path` or `from_storage` for attachment files. This means broken templates or missing PDF files are caught immediately during testing, even for queued mail!

## Production Gotchas and Debugging

1. **`MAIL_MAILER=smtp` is not working:** Laravel Rust does not have a built-in SMTP driver. Use `resend`, `ses`, or `failover` in production, or implement the `Transport` trait for your own SMTP server.
2. **Default 3 retries might not be enough:** If a provider is down for 5-10 minutes, the default 3 retries (10s, 60s) might expire, moving the mail to `failed_jobs`. Set `MAIL_TRIES=8` and `MAIL_BACKOFF=10,60,600` in your `.env`.
3. **Stale data in delayed mail:** If you use `mail::to(&merchant).queue(...).delay(24.hours())`, the data rendered at the time of queueing will be sent. If you need fresh data at the moment of sending, dispatch a `#[job]` and call `mail::to(&merchant).send(...)` inside it.

## Try It Yourself

Create a `ParcelDeliveredMail` mailable for DeshCourier where:
- It has `tracking_code: String` and `recipient_name: String` fields.
- It uses `#[mail(subject = "Parcel {tracking_code} Delivered", view = "mail.parcel_delivered")]`.
- Use `mail::fake()` in a test to verify that the mail is queued when the delivery endpoint is called.

<details>
<summary>Hint</summary>

Add `#[derive(Mailable)]` and call `mail::to(&parcel.merchant).queue(ParcelDeliveredMail { tracking_code, recipient_name }).await?;` in your handler. In your test, use `let fake = mail::fake();` and verify with `fake.assert_queued::<ParcelDeliveredMail>();`.

</details>

## Next Steps

To deploy your application to Docker or a Linux VPS, read the next guide: [Laravel Rust VPS and Docker Deployment](/tracks/laravel-rust/deploying-laravel-rust-to-a-vps-or-docker).

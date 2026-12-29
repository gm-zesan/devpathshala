---
id: "tip-mail-renders-on-queue"
slug: "tip-mail-renders-on-queue"
locale: "en"
translation_key: "tip-mail-renders-on-queue"
title_bn: "Queued Email কিউয়ে যাওয়ার আগেই রেন্ডার ও ভ্যালিডেট হয়ে যায়"
title_en: "Queued email renders before it is queued"
summary_bn: "mail::to().queue() হ্যান্ডলারেই ইমেইল রেন্ডার করে এনক্রিপ্টেড অবস্থায় কিউ করে; ডিলেড ইমেইলে পাঠানোর মুহূর্তের ফ্রেশ ডেটা চাইলে Job থেকে send() চালাও।"
summary_en: "mail::to().queue() renders the email within the handler and queues it in an encrypted state. If you need fresh data at the time of sending for delayed emails, use send() from within a Job."
content_type: "quick-tip"
track: "laravel-rust"
category: "mail"
tags: ["mail", "queues", "laravel-rust", "quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Mail (Queueing mail)"
    url: "https://laravel.com/rust/docs/mail#queueing-mail"
    kind: "official-docs"
---

# Queued email renders before it is queued

**The Problem:** You queued a payment reminder email with a 24-hour delay. However, even though the merchant paid their dues in the meantime, the email was still sent showing the old outstanding balance.

```rust
// If you need fresh data at the time of sending, call send() inside a Job
#[job(name = "deshcourier.send-cod-reminder", tries = 3)]
impl SendCodReminder {
    async fn handle(self) -> laravel::Result<()> {
        let merchant = Merchant::find_or_fail(self.merchant_id).await?;
        if merchant.pending_cod_bdt > 0 {
            mail::to(&merchant).send(CodReminderMail { merchant }).await?;
        }
        Ok(())
    }
}
```

**Why this works:** `mail::to(&merchant).queue(...)` renders and validates the template inside your HTTP handler before pushing the encrypted message to the queue. This is great for catching template errors immediately, but it means the data is "frozen" at the moment you queue the email.

> [!TIP]
> Use `mail::to().queue()` for instant receipts or OTPs. For long-delayed reminders, use `send()` inside a `#[job]`.

**Official Docs:** [Mail - Queueing mail](https://laravel.com/rust/docs/mail#queueing-mail)

---
id: "tip-no-smtp"
slug: "tip-no-smtp"
locale: "en"
translation_key: "tip-no-smtp"
title_bn: "Laravel Rust-এ বিল্ট-ইন SMTP মেইলার নেই: Resend বা SES ব্যবহার করো"
title_en: "There is no built-in SMTP mailer in Laravel Rust"
summary_bn: "বিল্ট-ইন মেইল ট্রান্সপোর্ট হলো resend, ses, log (ডিফল্ট) ও failover; দ্রুত আসল ইমেইল পাঠাতে MAIL_MAILER=resend সেট করো বা Transport ট্রেইট লেখো।"
summary_en: "Built-in mail transports include resend, ses, log (default), and failover. To send real emails quickly, set MAIL_MAILER=resend or implement the Transport trait."
content_type: "quick-tip"
track: "laravel-rust"
category: "mail"
tags: ["mail", "resend", "ses", "smtp", "laravel-rust", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Mail (Configuration)"
    url: "https://laravel.com/rust/docs/mail#configuration"
    kind: "official-docs"
---

# There is no built-in SMTP mailer in Laravel Rust

**The Problem:** You are used to Laravel PHP and tried setting `MAIL_MAILER=smtp` and `MAIL_HOST` in your `.env` file, but Laravel Rust cannot find an SMTP driver.

```env
# The easiest setup for production emails
MAIL_MAILER=resend
RESEND_API_KEY=re_live_xxxxxxxxxxxx
MAIL_FROM_ADDRESS=noreply@deshcourier.bd
MAIL_FROM_NAME="DeshCourier"
```

**Why this works:** Laravel Rust provides built-in support for modern HTTP API-based transports (`resend`, `ses`, `log`, and `failover`), with `log` being the default. Using Resend or Amazon SES in production ensures fast delivery without the overhead of connection pooling or TLS handshakes.

> [!TIP]
> If a client requires the use of their own SMTP server, you can add a custom mailer by implementing the `laravel::mail::Transport` trait.

**Official Docs:** [Mail - Configuration](https://laravel.com/rust/docs/mail#configuration)

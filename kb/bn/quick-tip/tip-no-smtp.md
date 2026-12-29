---
id: "tip-no-smtp"
slug: "tip-no-smtp"
locale: "bn"
translation_key: "tip-no-smtp"
title_bn: "Laravel Rust-এ বিল্ট-ইন SMTP মেইলার নেই: Resend বা SES ব্যবহার করো"
title_en: "There is no built-in SMTP mailer in Laravel Rust"
summary_bn: "বিল্ট-ইন মেইল ট্রান্সপোর্ট হলো resend, ses, log (ডিফল্ট) ও failover; দ্রুত আসল ইমেইল পাঠাতে MAIL_MAILER=resend সেট করো বা Transport ট্রেইট লেখো।"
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

# Laravel Rust-এ বিল্ট-ইন SMTP মেইলার নেই: Resend বা SES ব্যবহার করো

**সমস্যা:** Laravel PHP-এর অভ্যাসমতো `.env`-এ `MAIL_MAILER=smtp` ও `MAIL_HOST` বসিয়েছ, কিন্তু Laravel Rust-এ SMTP ড্রাইভার খুঁজে পাচ্ছে না।

```env
# দ্রুত প্রোডাকশন ইমেইলের সবচেয়ে সহজ সেটআপ
MAIL_MAILER=resend
RESEND_API_KEY=re_live_xxxxxxxxxxxx
MAIL_FROM_ADDRESS=noreply@deshcourier.bd
MAIL_FROM_NAME="DeshCourier"
```

**কেন এটি কাজ করে:** Laravel Rust আধুনিক HTTP API-ভিত্তিক ট্রান্সপোর্ট (`resend`, `ses`, `log`, `failover`) বিল্ট-ইন দেয়, যেখানে `log` হলো ডিফল্ট। প্রোডাকশনে Resend বা Amazon SES ব্যবহার করলে কানেকশন পুল ও TLS হ্যান্ডশেকের ঝামেলা ছাড়াই দ্রুত ডেলিভারি পাওয়া যায়।

> [!TIP]
> কোনো ক্লায়েন্টের নিজস্ব SMTP সার্ভার বাধ্যতামূলক হলে `laravel::mail::Transport` ট্রেইট ইম্প্লিমেন্ট করে কাস্টম মেইলার যোগ করা যায়।

**অফিশিয়াল ডক্স:** [Mail - Configuration](https://laravel.com/rust/docs/mail#configuration)

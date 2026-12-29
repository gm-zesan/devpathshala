---
id: "tip-mail-renders-on-queue"
slug: "tip-mail-renders-on-queue"
locale: "bn"
translation_key: "tip-mail-renders-on-queue"
title_bn: "Queued Email কিউয়ে যাওয়ার আগেই রেন্ডার ও ভ্যালিডেট হয়ে যায়"
title_en: "Queued email renders before it is queued"
summary_bn: "mail::to().queue() হ্যান্ডলারেই ইমেইল রেন্ডার করে এনক্রিপ্টেড অবস্থায় কিউ করে; ডিলেড ইমেইলে পাঠানোর মুহূর্তের ফ্রেশ ডেটা চাইলে Job থেকে send() চালাও।"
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

# Queued Email কিউয়ে যাওয়ার আগেই রেন্ডার ও ভ্যালিডেট হয়ে যায়

**সমস্যা:** ২৪ ঘণ্টা ডিলে দিয়ে একটা পেমেন্ট রিমাইন্ডার ইমেইল কিউ করেছিলে, কিন্তু এর মধ্যে মার্চেন্ট পেমেন্ট করে ফেলার পরেও পুরনো বকেয়া ব্যালেন্স নিয়ে ইমেইলটা চলে গেছে!

```rust
// পাঠানোর মুহূর্তের ফ্রেশ ডেটা চাইলে Job-এর ভেতর send() কল করো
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

**কেন এটি কাজ করে:** `mail::to(&merchant).queue(...)` তোমার HTTP হ্যান্ডলারের ভেতরেই টেমপ্লেট রেন্ডার ও ভ্যালিডেট করে এনক্রিপ্টেড মেসেজ কিউয়ে পুশ করে। এতে টেমপ্লেটের ভুল সাথে সাথেই ধরা পড়ে, কিন্তু ডিলেড মেইলে কিউ করার সময়ের ডেটাই স্থির হয়ে থাকে।

> [!TIP]
> তাৎক্ষণিক রিসিট বা OTP-র জন্য `mail::to().queue()` সেরা; আর লম্বা ডিলেড রিমাইন্ডারের জন্য `#[job]`-এর ভেতর `send()` ব্যবহার করো।

**অফিশিয়াল ডক্স:** [Mail - Queueing mail](https://laravel.com/rust/docs/mail#queueing-mail)

---
id: "tip-go-slog-context-not-plain"
slug: "tip-go-slog-context-not-plain"
translation_key: "tip-go-slog-context-not-plain"
title_bn: "slog.Info নয়, সবসময় slog.InfoContext(r, ...) ব্যবহার করো"
title_en: "Always use slog.InfoContext(r, ...) instead of plain slog.Info"
summary_bn: "Laravel Go-তে slog.InfoContext(r, ...) বা ctx পাস করলে প্রতিটি লগে অটোমেটিক request_id ও রিকোয়েস্ট কনটেক্সট যুক্ত হয়, যা সাধারণ slog.Info-তে হয় না।"
content_type: "quick-tip"
track: "laravel-go"
category: "errors-logging"
tags: ["logging","slog","context","quick-tip","laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Logging"
    url: "https://laravel.com/go/docs/logging"
    kind: "official-docs"
locale: "bn"
---

Laravel Go স্ট্যান্ডার্ড `log/slog` ব্যবহার করে। লগে অটোমেটিক `request_id` ও কনটেক্সট পেতে সবসময় `Context`-সাফিক্সওয়ালা ফাংশন কল করো:

```go
// ভালো: request_id ও scoped context অটোমেটিক যুক্ত হয়
slog.InfoContext(r, "Parcel booked.", "parcel_id", parcel.ID)

// এড়িয়ে চলো: request_id ছাড়া বিচ্ছিন্ন লগ তৈরি হয়
slog.Info("Parcel booked.", "parcel_id", parcel.ID)
```

হ্যান্ডলারে `r` এবং জব, লিসেনার বা CLI কমান্ডে `ctx` পাস করলেই একই কোড সব জায়গায় কাজ করে।

> [!TIP]
> নির্দিষ্ট প্যাকেজের ডিবাগ লগ চালু করতে `.env`-এ `LOG_LEVEL=info,app/parcels=debug` সেট করো।

**অফিশিয়াল ডক্স:** [Logging](https://laravel.com/go/docs/logging)

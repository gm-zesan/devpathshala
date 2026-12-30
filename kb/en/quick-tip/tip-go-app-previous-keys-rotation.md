---
id: "tip-go-app-previous-keys-rotation"
slug: "tip-go-app-previous-keys-rotation"
translation_key: "tip-go-app-previous-keys-rotation"
title_bn: "APP_KEY রোটেট করার সময় APP_PREVIOUS_KEYS দিতে ভুলো না"
title_en: "Set APP_PREVIOUS_KEYS when rotating APP_KEY to avoid breaking encrypted data"
summary_bn: "নতুন APP_KEY সেট করলে পুরনো কী APP_PREVIOUS_KEYS-এ কমা দিয়ে রাখলে পুরনো কুকি, Signed URL এবং crypt.Encrypted কলাম ডিক্রিপ্ট হতে থাকবে।"
content_type: "quick-tip"
track: "laravel-go"
category: "authentication"
tags: ["encryption","security","app-key","quick-tip","laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Encryption"
    url: "https://laravel.com/go/docs/encryption"
    kind: "official-docs"
locale: "en"
summary_en: "Listing retired keys in APP_PREVIOUS_KEYS keeps existing cookies, signed URLs, and crypt.Encrypted database columns readable during zero-downtime APP_KEY rotation."
---

When rotating `APP_KEY` in production, move the old key into `APP_PREVIOUS_KEYS` instead of deleting it immediately:

```ini
APP_KEY=base64:new-rotated-key...
APP_PREVIOUS_KEYS=base64:old-key-1...,base64:old-key-2...
```

New writes encrypt with `APP_KEY`, while decryption automatically falls back through `APP_PREVIOUS_KEYS` so cookies and `crypt.Encrypted` columns keep working.

> [!TIP]
> Remove retired keys from `APP_PREVIOUS_KEYS` only after existing rows have been re-encrypted.

**Official Docs:** [Encryption](https://laravel.com/go/docs/encryption)

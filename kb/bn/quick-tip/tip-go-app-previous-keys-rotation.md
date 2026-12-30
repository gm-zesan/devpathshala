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
locale: "bn"
---

প্রোডাকশনে `APP_KEY` বদলানোর সময় পুরনো কী-টা সরাসরি মুছে না দিয়ে `APP_PREVIOUS_KEYS`-এ রাখো:

```ini
APP_KEY=base64:new-rotated-key...
APP_PREVIOUS_KEYS=base64:old-key-1...,base64:old-key-2...
```

নতুন ডেটা এনক্রিপ্ট হবে `APP_KEY` দিয়ে, আর ডিক্রিপ্ট করার সময় Laravel Go প্রয়োজনে `APP_PREVIOUS_KEYS` থেকে পুরনো কীগুলো একে একে ট্রাই করবে।

> [!TIP]
> সব পুরনো এনক্রিপ্টেড রো রি-এনক্রিপ্ট হয়ে গেলে তবেই `APP_PREVIOUS_KEYS` থেকে পুরনো কী সরাও।

**অফিশিয়াল ডক্স:** [Encryption](https://laravel.com/go/docs/encryption)

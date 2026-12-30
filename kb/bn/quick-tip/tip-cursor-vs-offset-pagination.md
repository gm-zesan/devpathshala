---
id: "tip-cursor-vs-offset-pagination"
slug: "tip-cursor-vs-offset-pagination"
locale: "bn"
translation_key: "tip-cursor-vs-offset-pagination"
title_bn: "cursor_paginate()-এ সবসময় ইউনিক id টাই-ব্রেকার অর্ডারিংয়ে রাখো"
title_en: "Always include a unique id tie-breaker when using cursor_paginate()"
summary_bn: "শুধু created_at দিয়ে cursor_paginate() চালালে একই টাইমস্ট্যাম্পের পার্সেল ডুপ্লিকেট বা মিস হতে পারে; সবসময় দ্বিতীয় order_by(id.desc()) যোগ করো।"
content_type: "quick-tip"
track: "laravel-rust"
category: "database"
tags: ["pagination", "cursor-pagination", "database", "quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Pagination"
    url: "https://laravel.com/rust/docs/pagination"
    kind: "official-docs"
---

# cursor_paginate()-এ সবসময় ইউনিক id টাই-ব্রেকার অর্ডারিংয়ে রাখো

**সমস্যা:** DeshCourier-এর শিপমেন্ট টাইমলাইনে `cursor_paginate(25)` চালানোর পর একই সেকেন্ডে তৈরি দুটি পার্সেলের একটি পরের পেজে মিস হয়ে যাচ্ছে।

```rust
let parcels = Parcel::query()
    .order_by(Parcel::created_at.desc())
    .order_by(Parcel::id.desc())
    .cursor_paginate(25)
    .await?;
```

**কেন কাজ করে:** `cursor_paginate` SQL-এ `WHERE (created_at, id) < (?, ?)` চালায়। `id` ইউনিক হওয়ায় একই `created_at` থাকলেও প্রতিটি রো-র অবস্থান নির্ভুল থাকে এবং কোনো রো স্কিপ বা ডুপ্লিকেট হয় না।

> [!TIP]
> লক্ষ লক্ষ রো-র টেবিলে `paginate()`-এর বদলে `cursor_paginate()` ব্যবহার করলে ১০,০০০তম পেজেও `OFFSET` স্ক্যান হয় না।

**Official Docs:** [Pagination - Cursor pagination](https://laravel.com/rust/docs/pagination)

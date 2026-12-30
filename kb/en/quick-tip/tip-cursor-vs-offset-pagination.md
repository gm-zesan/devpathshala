---
id: "tip-cursor-vs-offset-pagination"
slug: "tip-cursor-vs-offset-pagination"
locale: "en"
translation_key: "tip-cursor-vs-offset-pagination"
title_bn: "cursor_paginate()-এ সবসময় ইউনিক id টাই-ব্রেকার অর্ডারিংয়ে রাখো"
title_en: "Always include a unique id tie-breaker when using cursor_paginate()"
summary_bn: "শুধু created_at দিয়ে cursor_paginate() চালালে একই টাইমস্ট্যাম্পের পার্সেল ডুপ্লিকেট বা মিস হতে পারে; সবসময় দ্বিতীয় order_by(id.desc()) যোগ করো।"
summary_en: "Always add a unique id column as the final order_by clause in cursor_paginate() so rows sharing a timestamp are never skipped or duplicated."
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

# Always include a unique id tie-breaker when using cursor_paginate()

**Problem:** Using `cursor_paginate(25)` ordered only by `created_at` skips or duplicates parcels created within the same second.

```rust
let parcels = Parcel::query()
    .order_by(Parcel::created_at.desc())
    .order_by(Parcel::id.desc())
    .cursor_paginate(25)
    .await?;
```

**Why it works:** `cursor_paginate` generates a tuple comparison `WHERE (created_at, id) < (?, ?)`. Adding unique `id` as the final sort key guarantees deterministic ordering across pages.

> [!TIP]
> On multi-million-row tables, `cursor_paginate()` stays constant-time even on deep pages because it avoids `OFFSET` scans.

**Official Docs:** [Pagination - Cursor pagination](https://laravel.com/rust/docs/pagination)

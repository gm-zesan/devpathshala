---
id: "tip-laravel-prelude"
slug: "tip-laravel-prelude"
locale: "bn"
translation_key: "tip-laravel-prelude"
title_bn: "এক লাইনেই সব কমন হ্যান্ডলার টাইপ ইমপোর্ট করো use laravel::prelude::* দিয়ে"
title_en: "Import common handler and route types in one line with laravel::prelude::*"
summary_bn: "Request, Response, Redirect, Json, Query, Router, Params, Inject, Valid এবং Authenticated আলাদা আলাদা ইমপোর্ট না করে use laravel::prelude::* ব্যবহার করো।"
content_type: "quick-tip"
track: "laravel-rust"
category: "getting-started"
tags: ["prelude", "imports", "handlers", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - The Prelude"
    url: "https://laravel.com/rust/docs/prelude"
    kind: "official-docs"
---

# এক লাইনেই সব কমন হ্যান্ডলার টাইপ ইমপোর্ট করো use laravel::prelude::* দিয়ে

**সমস্যা:** প্রতিটি হ্যান্ডলার ফাইলের শুরুতে `Request`, `Response`, `Redirect`, `Json`, `Params`, `Valid`, `Authenticated` আর `Inject` আলাদা আলাদা ইমপোর্ট করতে গিয়ে কোড বড় হয়ে যাচ্ছে।

```rust
use laravel::prelude::*;

pub async fn show(
    Authenticated(user): Authenticated<User>,
    Params(id): Params<i64>,
) -> laravel::Result<Json<Parcel>> {
    let parcel = Parcel::find_or_fail(id).await?;
    Ok(Json(parcel))
}
```

**কেন কাজ করে:** `laravel::prelude::*` হ্যান্ডলার ও রাউট ফাইলের সবচেয়ে বেশি ব্যবহৃত টাইপ, ম্যাক্রো এবং এক্সটেনশন ট্রেইট (যেমন `30.minutes()`, `.slug()`, `.or_abort(404)`) একসাথে স্কোপে আনে। আর টেস্ট ফাইলে ব্যবহার করো `use laravel::testing::prelude::*;`।

> [!TIP]
> ডাটাবেস, ক্যাশ বা মেইলের মতো স্পেসিফিক মডিউলগুলো (`laravel::db`, `laravel::cache`, `laravel::mail`) প্রিলুডে থাকে না, ওগুলো সরাসরি ইমপোর্ট করবে।

**Official Docs:** [The Prelude](https://laravel.com/rust/docs/prelude)

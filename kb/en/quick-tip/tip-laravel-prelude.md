---
id: "tip-laravel-prelude"
slug: "tip-laravel-prelude"
locale: "en"
translation_key: "tip-laravel-prelude"
title_bn: "এক লাইনেই সব কমন হ্যান্ডলার টাইপ ইমপোর্ট করো use laravel::prelude::* দিয়ে"
title_en: "Import common handler and route types in one line with laravel::prelude::*"
summary_bn: "Request, Response, Redirect, Json, Query, Router, Params, Inject, Valid এবং Authenticated আলাদা আলাদা ইমপোর্ট না করে use laravel::prelude::* ব্যবহার করো।"
summary_en: "Use use laravel::prelude::* to bring Request, Response, Redirect, Json, Query, Router, Params, Inject, Valid, Authenticated, and extension traits into scope in one line."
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

# Import common handler and route types in one line with laravel::prelude::*

**Problem:** Importing `Request`, `Response`, `Redirect`, `Json`, `Params`, `Valid`, `Authenticated`, and `Inject` one by one clutters the top of every handler file.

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

**Why it works:** `laravel::prelude::*` re-exports the core handler and router types plus extension traits like `30.minutes()`, `.slug()`, and `.or_abort(404)`. In test files, pair it with `use laravel::testing::prelude::*;`.

> [!TIP]
> Domain modules such as `laravel::db`, `laravel::cache`, and `laravel::mail` are intentionally left out of the prelude so their calls remain explicit.

**Official Docs:** [The Prelude](https://laravel.com/rust/docs/prelude)

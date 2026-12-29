---
id: "tip-camelcase-props"
slug: "tip-camelcase-props"
locale: "en"
translation_key: "tip-camelcase-props"
title_bn: "props! ম্যাক্রো তোমার লেখা কেসিং হুবহু রাখে: camelCase চাইলে alias লেখো"
title_en: "props! keeps the exact casing you write"
summary_bn: "props! { pending_cod } ফ্রন্টএন্ডে pending_cod হিসেবেই যায়; Vue বা React-এ camelCase চাইলে pendingCod => pending_cod লেখো।"
summary_en: "The props! { pending_cod } macro sends the key to the frontend exactly as pending_cod. If you want camelCase in Vue or React, use pendingCod => pending_cod."
content_type: "quick-tip"
track: "laravel-rust"
category: "frontend"
tags: ["inertia", "props", "vue", "react", "laravel-rust", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Inertia (Props)"
    url: "https://laravel.com/rust/docs/inertia#props"
    kind: "official-docs"
---

# props! keeps the exact casing you write: use an alias for camelCase

**The Problem:** You sent `props! { pending_cod }` from your Rust handler, but `props.pendingCod` is coming back as `undefined` in your Vue or TypeScript component.

```rust
use laravel::inertia::{self, Page, props};

pub async fn dashboard(pending_cod: i64, active_hubs: u64) -> Page {
    inertia::render("Dashboard", props! {
        pendingCod => pending_cod,
        activeHubs => active_hubs,
    })
}
```

**Why this works:** The `props!` macro does not automatically convert `snake_case` to `camelCase`. It uses the exact name you provide as the JSON key. To follow JavaScript or TypeScript naming conventions, use the `=>` syntax to explicitly define the key name you want.

> [!TIP]
> You can also use nested keys directly, for example: `"auth.canDispatch" => true`.

**Official Docs:** [Inertia - Props](https://laravel.com/rust/docs/inertia#props)

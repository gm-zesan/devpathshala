---
id: "tip-camelcase-props"
slug: "tip-camelcase-props"
locale: "bn"
translation_key: "tip-camelcase-props"
title_bn: "props! ম্যাক্রো তোমার লেখা কেসিং হুবহু রাখে: camelCase চাইলে alias লেখো"
title_en: "props! keeps the exact casing you write"
summary_bn: "props! { pending_cod } ফ্রন্টএন্ডে pending_cod হিসেবেই যায়; Vue বা React-এ camelCase চাইলে pendingCod => pending_cod লেখো।"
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

# props! ম্যাক্রো তোমার লেখা কেসিং হুবহু রাখে: camelCase চাইলে alias লেখো

**সমস্যা:** Rust হ্যান্ডলার থেকে `props! { pending_cod }` পাঠিয়েছ, কিন্তু Vue/TypeScript পেজে `props.pendingCod` আসছে `undefined`!

```rust
use laravel::inertia::{self, Page, props};

pub async fn dashboard(pending_cod: i64, active_hubs: u64) -> Page {
    inertia::render("Dashboard", props! {
        pendingCod => pending_cod,
        activeHubs => active_hubs,
    })
}
```

**কেন এটি কাজ করে:** `props!` ম্যাক্রো নিজে থেকে `snake_case`-কে `camelCase`-এ রূপান্তর করে না; তুমি যে নাম লেখো JSON কী-তে হুবহু সেটিই যায়। তাই JavaScript/TypeScript কনভেনশন অনুযায়ী `camelCase` চাইলে `=>` দিয়ে এক্সপ্লিসিট কী নাম দিয়ে দাও।

> [!TIP]
> নেস্টেড কী-ও সরাসরি লেখা যায়, যেমন `"auth.canDispatch" => true`।

**অফিশিয়াল ডক্স:** [Inertia - Props](https://laravel.com/rust/docs/inertia#props)

---
id: "tip-middleware-enum-params"
slug: "tip-middleware-enum-params"
locale: "bn"
translation_key: "tip-middleware-enum-params"
title_bn: "মিডলওয়্যার প্যারামিটারে স্ট্রিং নয়, টাইপড enum পাস করো"
title_en: "Middleware parameters can be typed enums"
summary_bn: "স্ট্রিং টাইপো থেকে নীরব 403 বাগ এড়াতে #[middleware] ফাংশনে next-এর পর টাইপড enum প্যারামিটার নেওয়ার নিয়ম।"
content_type: "quick-tip"
track: "laravel-rust"
category: "routing"
tags: ["routing","middleware","enum","quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Middleware"
    url: "https://laravel.com/rust/docs/middleware"
    kind: "official-docs"
---

# মিডলওয়্যার প্যারামিটারে স্ট্রিং নয়, টাইপড enum পাস করো

**সমস্যা:** PHP-তে `->middleware('role:hub_manger')` লিখলে বানান ভুলে নীরবে সবার জন্য 403 আসে, কম্পাইলার কিছু বলে না।

```rust
use laravel::auth::Auth;
use laravel::http::{Next, Request, Response, middleware};

#[derive(Clone, Copy, PartialEq)]
pub enum StaffRole {
    Rider,
    HubManager,
    Admin,
}

#[middleware]
pub async fn ensure_role(
    auth: Auth<User>,
    request: Request,
    next: Next,
    role: StaffRole,
) -> laravel::Result<Response> {
    let user = auth.user().await?;
    laravel::abort_unless(user.is_some_and(|u| u.role == role), 403)?;
    Ok(next.run(request).await)
}

// রাউটে ব্যবহার:
// route.post("/hubs/dispatch", hubs::dispatch).middleware(ensure_role(StaffRole::HubManager));
```

**কেন এটি কাজ করে:** `#[middleware]` ফাংশনে `next: Next`-এর পরের প্যারামিটারগুলো রাউট থেকে সরাসরি টাইপড আর্গুমেন্ট হিসেবে নেওয়া যায়। ভুল ভ্যারিয়েন্ট লিখলে প্রোডাকশনে নয়, কম্পাইল-টাইমেই এরর ধরা পড়ে।

> [!WARNING]
> প্রতিটি রিকোয়েস্টের জন্য Laravel প্যারামিটারটি ক্লোন করে, তাই তোমার enum বা স্ট্রাক্টে অবশ্যই `#[derive(Clone)]` থাকতে হবে।

**অফিশিয়াল ডক্স:** [Middleware - Middleware parameters](https://laravel.com/rust/docs/middleware)

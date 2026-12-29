---
id: "tip-middleware-enum-params"
slug: "tip-middleware-enum-params"
locale: "en"
translation_key: "tip-middleware-enum-params"
title_bn: "মিডলওয়্যার প্যারামিটারে স্ট্রিং নয়, টাইপড enum পাস করো"
title_en: "Middleware parameters can be typed enums"
summary_bn: "স্ট্রিং টাইপো থেকে নীরব 403 বাগ এড়াতে #[middleware] ফাংশনে next-এর পর টাইপড enum প্যারামিটার নেওয়ার নিয়ম।"
summary_en: "Use typed enums after 'next' in #[middleware] functions to avoid silent 403 errors caused by string typos."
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

# Middleware parameters can be typed enums

**The Problem:** In PHP, writing `->middleware('role:hub_manger')` often leads to silent 403 errors due to typos, as the compiler cannot validate string-based middleware arguments.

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

// Usage in routes:
// route.post("/hubs/dispatch", hubs::dispatch).middleware(ensure_role(StaffRole::HubManager));
```

**Why this works:** In a `#[middleware]` function, parameters defined after `next: Next` are treated as typed arguments directly from the route. If you provide an incorrect variant, the compiler catches the error immediately, rather than failing at runtime.

> [!WARNING]
> Laravel clones the parameter for every request, so your enum or struct must implement `#[derive(Clone)]`.

**Official Docs:** [Middleware - Middleware parameters](https://laravel.com/rust/docs/middleware)

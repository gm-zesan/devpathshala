---
id: "tip-logout-everywhere"
slug: "tip-logout-everywhere"
locale: "en"
translation_key: "tip-logout-everywhere"
title_bn: "auth.logout() এক কলেই সব ডিভাইসের remember-me বাতিল করে"
title_en: "auth.logout() invalidates remember-me cookies on all devices"
summary_bn: "Laravel Rust-এ auth.logout().await? সেশন ক্লিয়ার, CSRF রিজেনারেট এবং সব ডিভাইসের remember-me টোকেন একসাথে বাতিল করে।"
summary_en: "In Laravel Rust, auth.logout().await? clears the session, regenerates the CSRF token, and invalidates remember-me tokens across all devices simultaneously."
content_type: "quick-tip"
track: "laravel-rust"
category: "authentication"
tags: ["authentication", "logout", "security", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Logging out"
    url: "https://laravel.com/rust/docs/authentication#logging-out"
    kind: "official-docs"
---

# auth.logout() invalidates remember-me cookies on all devices

**Problem:** When logging out of the DeshCourier dashboard from a shared office PC, you want to ensure that remember-me cookies or sessions on other devices are not left vulnerable.

```rust
use laravel::auth::Auth;
use laravel::inertia::Inertia;
use laravel::prelude::*;

use crate::models::User;

pub async fn logout(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia.clear_history();

    Ok(Redirect::to("/"))
}
```

**Why it works:** `auth.logout().await?` handles everything in one go: it clears the session, regenerates the session ID and CSRF token, and rotates the `remember_token` in the database, effectively invalidating remember-me cookies across all of the user's devices.

> [!TIP]
> In an Inertia app, always call `inertia.clear_history()`. Otherwise, a user might be able to view previous private pages by clicking the browser's Back button.

**Official Docs:** [Authentication - Logging out](https://laravel.com/rust/docs/authentication#logging-out)

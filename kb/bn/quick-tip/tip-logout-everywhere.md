---
id: "tip-logout-everywhere"
slug: "tip-logout-everywhere"
locale: "bn"
translation_key: "tip-logout-everywhere"
title_bn: "auth.logout() এক কলেই সব ডিভাইসের remember-me বাতিল করে"
title_en: "auth.logout() invalidates remember-me cookies on all devices"
summary_bn: "Laravel Rust-এ auth.logout().await? সেশন ক্লিয়ার, CSRF রিজেনারেট এবং সব ডিভাইসের remember-me টোকেন একসাথে বাতিল করে।"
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

# auth.logout() এক কলেই সব ডিভাইসের remember-me বাতিল করে

**সমস্যা:** শেয়ার্ড অফিস পিসি থেকে DeshCourier ড্যাশবোর্ডে লগআউট করার পর অন্য ডিভাইসের remember-me কুকি বা সেশন যেন অরক্ষিত না থাকে।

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

**কেন এটি কাজ করে:** `auth.logout().await?` একাই সেশন মুছে ফেলে, সেশন আইডি ও CSRF টোকেন রিজেনারেট করে, এবং ডেটাবেসে `remember_token` ঘুরিয়ে দিয়ে ইউজারের সব ডিভাইসের remember-me কুকি অকার্যকর করে দেয়।

> [!TIP]
> Inertia অ্যাপে অবশ্যই `inertia.clear_history()` কল করো, নইলে ব্রাউজারের Back বাটনে ক্লিক করে আগের প্রাইভেট পেজ দেখা যেতে পারে।

**অফিশিয়াল ডক্স:** [Authentication - Logging out](https://laravel.com/rust/docs/authentication#logging-out)

---
id: "tip-before-skips-async-checks"
slug: "tip-before-skips-async-checks"
locale: "en"
translation_key: "tip-before-skips-async-checks"
title_bn: "পলিসির before() সব অ্যাবিলিটি (এমনকি অ্যাসিঙ্ক চেকও) স্কিপ করে"
title_en: "Policy before() short-circuits before ability methods and async queries"
summary_bn: "পলিসির before() যদি Some(true) দেয় তবে মূল অ্যাবিলিটি মেথড চলেই না; কোনো নির্দিষ্ট অ্যাবিলিটি অ্যাডমিনের জন্যও খোলা না রাখতে চাইলে ability নাম চেক করে None রিটার্ন করো।"
summary_en: "If a policy's before() returns Some(true), the main ability method is skipped entirely. To prevent admins from bypassing specific checks, verify the ability name and return None."
content_type: "quick-tip"
track: "laravel-rust"
category: "authentication"
tags: ["authorization", "policies", "before", "quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Authorization"
    url: "https://laravel.com/rust/docs/authorization"
    kind: "official-docs"
---

# Policy before() short-circuits before ability methods and async queries

**The Problem:** You used `Some(true)` in the `before()` method of your `ParcelPolicy` to grant full access to admins. As a result, admins can accidentally delete COD parcels that have already been delivered!

```rust
use laravel::auth::{Access, policy};

use crate::models::{Parcel, User};

#[policy]
impl ParcelPolicy {
    fn before(user: &User, ability: &str) -> Option<bool> {
        // Admins cannot skip the delete rule
        if ability == "delete" {
            return None;
        }
        user.is_admin.then_some(true)
    }

    pub fn delete(_user: &User, parcel: &Parcel) -> Access {
        if parcel.status == "delivered" {
            Access::deny("ডেলিভার্ড পার্সেল ডিলিট করা যাবে না।")
        } else {
            Access::allow()
        }
    }
}
```

**Why this works:** When `before` returns `Some(true)`, the main ability method (and any async database queries inside it) never executes. You must return `None` to allow the authorization flow to proceed to the specific ability method.

> [!TIP]
> Always return `None` in `before()` for audit-sensitive or financial invariants (like deleting delivered parcels or settled payouts) to ensure the logic in the main ability method is still evaluated.

**Official Docs:** [Authorization - Policy filters](https://laravel.com/rust/docs/authorization)

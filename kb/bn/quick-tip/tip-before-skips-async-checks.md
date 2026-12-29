---
id: "tip-before-skips-async-checks"
slug: "tip-before-skips-async-checks"
locale: "bn"
translation_key: "tip-before-skips-async-checks"
title_bn: "পলিসির before() সব অ্যাবিলিটি (এমনকি অ্যাসিঙ্ক চেকও) স্কিপ করে"
title_en: "Policy before() short-circuits before ability methods and async queries"
summary_bn: "পলিসির before() যদি Some(true) দেয় তবে মূল অ্যাবিলিটি মেথড চলেই না; কোনো নির্দিষ্ট অ্যাবিলিটি অ্যাডমিনের জন্যও খোলা না রাখতে চাইলে ability নাম চেক করে None রিটার্ন করো।"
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

# পলিসির before() সব অ্যাবিলিটি (এমনকি অ্যাসিঙ্ক চেকও) স্কিপ করে

**সমস্যা:** `ParcelPolicy`-তে অ্যাডমিনদের জন্য `before()`-এ `Some(true)` দিয়েছ, ফলে অ্যাডমিনরা ভুলে অলরেডি ডেলিভার্ড COD পার্সেলও ডিলিট করে দিতে পারছে!

```rust
use laravel::auth::{Access, policy};

use crate::models::{Parcel, User};

#[policy]
impl ParcelPolicy {
    fn before(user: &User, ability: &str) -> Option<bool> {
        // delete রুল অ্যাডমিনও স্কিপ করতে পারবে না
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

**কেন এটি কাজ করে:** `before` থেকে `Some(true)` এলে মূল অ্যাবিলিটি মেথড (এবং এর ভেতরের কোনো অ্যাসিঙ্ক ডেটাবেস কোয়েরি) কখনোই রান হয় না। `None` রিটার্ন করলে তবেই সেটি নির্দিষ্ট অ্যাবিলিটি মেথডে যায়।

> [!TIP]
> অডিট বা ফিন্যান্সিয়াল ইনভ্যারিয়েন্ট (যেমন ডেলিভার্ড পার্সেল বা সেটেল্ড পেআউট ডিলিট করা) সবসময় `before()`-এ `None` দিয়ে মূল অ্যাবিলিটিতে পাঠাও।

**অফিশিয়াল ডক্স:** [Authorization - Policy filters](https://laravel.com/rust/docs/authorization)

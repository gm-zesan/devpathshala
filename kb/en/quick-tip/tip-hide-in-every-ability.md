---
id: "tip-hide-in-every-ability"
slug: "tip-hide-in-every-ability"
locale: "en"
translation_key: "tip-hide-in-every-ability"
title_bn: "রেকর্ড লুকাতে হলে পলিসির প্রতিটি অ্যাবিলিটি থেকেই 404 দাও"
title_en: "Return deny_as_not_found() from every policy ability to hide records"
summary_bn: "শুধু view-এ Access::deny_as_not_found() দিয়ে update বা delete-এ 403 দিলে অন্য মার্চেন্টের রেকর্ডের অস্তিত্ব ফাঁস হয়ে যায়।"
summary_en: "If you only use Access::deny_as_not_found() in view but return 403 for update or delete, you might accidentally leak the existence of another merchant's records."
content_type: "quick-tip"
track: "laravel-rust"
category: "authentication"
tags: ["authorization", "policies", "security", "quick-tip"]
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

# Return deny_as_not_found() from every policy ability to hide records

**The Problem:** You used `Access::deny_as_not_found()` in your `view` policy to hide private `Parcel` records from other merchants. However, when you send a `PATCH /parcels/99` request, the system returns a `403 Forbidden` error. This leaks information to an attacker, confirming that record ID 99 actually exists.

```rust
use laravel::auth::{Access, policy};

use crate::models::{Merchant, Parcel};

#[policy]
impl ParcelPolicy {
    pub fn view(merchant: &Merchant, parcel: &Parcel) -> Access {
        if merchant.id == parcel.merchant_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }

    pub fn update(merchant: &Merchant, parcel: &Parcel) -> Access {
        if merchant.id != parcel.merchant_id {
            return Access::deny_as_not_found();
        }
        if parcel.status == "delivered" {
            return Access::deny("ডেলিভার্ড পার্সেল এডিট করা যাবে না।");
        }
        Access::allow()
    }
}
```

**Why this works:** By checking "Can this user see this record?" at the start of every ability and returning `Access::deny_as_not_found()`, unauthorized users will receive a consistent `404` response across all endpoints.

> [!WARNING]
> Always perform the ownership check first in all abilities (view, update, delete), and then proceed to your business-logic `403` checks.

**Official Docs:** [Authorization - Writing policies](https://laravel.com/rust/docs/authorization)

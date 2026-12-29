---
id: "tip-hide-in-every-ability"
slug: "tip-hide-in-every-ability"
locale: "bn"
translation_key: "tip-hide-in-every-ability"
title_bn: "রেকর্ড লুকাতে হলে পলিসির প্রতিটি অ্যাবিলিটি থেকেই 404 দাও"
title_en: "Return deny_as_not_found() from every policy ability to hide records"
summary_bn: "শুধু view-এ Access::deny_as_not_found() দিয়ে update বা delete-এ 403 দিলে অন্য মার্চেন্টের রেকর্ডের অস্তিত্ব ফাঁস হয়ে যায়।"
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

# রেকর্ড লুকাতে হলে পলিসির প্রতিটি অ্যাবিলিটি থেকেই 404 দাও

**সমস্যা:** অন্য মার্চেন্টের প্রাইভেট `Parcel` লুকাতে `view`-এ `Access::deny_as_not_found()` দিয়েছ, কিন্তু `PATCH /parcels/99` পাঠালে `403 Forbidden` আসছে, ফলে আক্রমণকারী বুঝে যাচ্ছে আইডি `99` আসলেই আছে!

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

**কেন এটি কাজ করে:** প্রতিটি অ্যাবিলিটির শুরুতেই "এই ইউজার কি রেকর্ডটি দেখতে পাবে?" চেক করে `Access::deny_as_not_found()` রিটার্ন করলে অননুমোদিত ইউজার প্রতিটি এন্ডপয়েন্টেই অভিন্ন `404` পায়।

> [!WARNING]
> `view`, `update`, `delete` সব অ্যাবিলিটিতে মালিকানা চেক প্রথমে রাখো, তারপর বিজনেস-লজিক `403` চেক বসাও।

**অফিশিয়াল ডক্স:** [Authorization - Writing policies](https://laravel.com/rust/docs/authorization)

---
id: "authorization-and-policies-in-laravel-rust"
slug: "authorization-and-policies-in-laravel-rust"
locale: "bn"
translation_key: "authorization-and-policies-in-laravel-rust"
title_bn: "Laravel Rust-এ অথরাইজেশন ও পলিসি: #[policy], before(), Access ও হাইডেন রেকর্ড"
title_en: "Authorization and Policies in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[policy] ম্যাক্রো, Access::deny_as_not_found(), before() অ্যাডমিন বাইপাস, async ডাটাবেস চেক, গেস্ট অথরাইজেশন এবং Inertia প্রপসে পারমিশন পাঠানো শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "authorization"
tags: ["authorization", "policies", "security", "inertia", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["authentication-in-laravel-rust", "typed-models-for-eloquent-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Authorization"
    url: "https://laravel.com/rust/docs/authorization"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/authorization.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/authorization.md"
    kind: "github"
---

## কী শিখবে

- Laravel PHP-এর স্ট্রিং-ভিত্তিক `Gate::authorize('update', $parcel)` বনাম Laravel Rust-এর কম্পাইল-টাইম টাইপ-সেফ `user.authorize(ParcelPolicy::update, &parcel).await?` কীভাবে কাজ করে।
- `#[policy]` ব্লকে `bool`, `Access::deny(...)`, এবং ইনফরমেশন লিক ঠেকাতে `Access::deny_as_not_found()` (404) ব্যবহার করার নিয়ম।
- `before()` মেথড দিয়ে সুপার-অ্যাডমিন বাইপাস, `async` ডাটাবেস পলিসি চেক, এবং `Option<&User>` দিয়ে গেস্ট অ্যাক্সেস।
- `user.can(...)` দিয়ে Inertia পেজে পারমিশন পাঠানো এবং `acting_as` দিয়ে পলিসি টেস্ট লেখা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| পলিসি তৈরি | `ParcelPolicy` ক্লাস + অটো-ডিসকভারি | `#[policy]` অ্যানোটেটেড `impl ParcelPolicy` |
| অ্যাকশন অনুমোদন | `$this->authorize('update', $parcel)` | `user.authorize(ParcelPolicy::update, &parcel).await?` |
| বুলিয়ান চেক | `$user->can('cancel', $parcel)` | `user.can(ParcelPolicy::cancel, &parcel).await?` |
| রেকর্ড লুকানো (404) | `Response::denyAsNotFound()` | `Access::deny_as_not_found()` |
| অ্যাডমিন বাইপাস | `public function before(User $user, string $ability)` | `fn before(user: &User, ability: &str) -> Option<bool>` |
| রেকর্ড ছাড়া অ্যাকশন | `Gate::authorize('create', Parcel::class)` | `user.authorize(ParcelPolicy::create, ()).await?` |

```mermaid
flowchart LR
    A["Request + Authenticated#lt;User#gt;"] --> B["user.authorize(ParcelPolicy::update, &parcel)"]
    B --> C{"before() returns Some(bool)?"}
    C -->|"Some(true)"| D["Allow -> Run Handler"]
    C -->|"Some(false)"| E["Deny -> 403 Forbidden"]
    C -->|"None"| F["Run ParcelPolicy::update()"]
    F -->|"Access::allow()"| D
    F -->|"Access::deny(msg)"| E
    F -->|"Access::deny_as_not_found()"| G["404 Not Found"]
```

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

ধরো DeshCourier-এ একজন মার্চেন্ট শুধু নিজের `Parcel` এডিট বা ক্যানসেল করতে পারবে। অন্য মার্চেন্টের পার্সেল আইডি গেস করে রিকোয়েস্ট পাঠালে আমরা 403 নয় বরং 404 (`Access::deny_as_not_found()`) দেখাতে চাই, যাতে কেউ পার্সেল আইডি অনুমান করে ডেটা স্ক্র্যাপ করতে না পারে।

### ১. `#[policy]` দিয়ে `ParcelPolicy` লেখা

```rust
// src/policies/parcel.rs
use laravel::auth::{Access, policy};

use crate::models::{Parcel, ShipmentEvent, User};

pub struct ParcelPolicy;

#[policy]
impl ParcelPolicy {
    // Super admin bypass, except irreversible force_delete
    fn before(user: &User, ability: &str) -> Option<bool> {
        if ability == "force_delete" {
            return None;
        }

        user.is_admin.then_some(true)
    }

    // Record-less ability: verified merchants can book parcels
    pub fn create(user: &User) -> bool {
        user.email_verified_at.is_some()
    }

    // Hide another merchant's parcel as 404 instead of 403
    pub fn view(user: &User, parcel: &Parcel) -> Access {
        if user.merchant_id == parcel.merchant_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }

    // Async DB check: cannot cancel once picked up by a rider
    pub async fn cancel(user: &User, parcel: &Parcel) -> laravel::Result<Access> {
        if user.merchant_id != parcel.merchant_id {
            return Ok(Access::deny_as_not_found());
        }

        let picked_up = ShipmentEvent::query()
            .filter(ShipmentEvent::parcel_id.eq(parcel.id))
            .filter(ShipmentEvent::code.eq("PICKED_UP"))
            .exists()
            .await?;

        if picked_up {
            return Ok(Access::deny("Cannot cancel a parcel after rider pickup."));
        }

        Ok(Access::allow())
    }
}

// Helper methods stay in a separate plain impl block
impl ParcelPolicy {
    #[allow(dead_code)]
    fn same_merchant(user: &User, parcel: &Parcel) -> bool {
        user.merchant_id == parcel.merchant_id
    }
}
```

> [!NOTE]
> `#[policy]` ব্লকের ভেতরের প্রতিটি ফাংশনকেই Laravel Rust একটি ability হিসেবে ধরে নেয়। তাই যেকোনো প্রাইভেট হেল্পার মেথড সবসময় আলাদা সাধারণ `impl ParcelPolicy` ব্লকে রাখো।

### ২. হ্যান্ডলার ও Inertia পেজে পলিসি চেক করা

হ্যান্ডলারে সরাসরি পলিসি মেথড ফাংশন রেফারেন্স হিসেবে পাস করা হয়। ভুল নাম বা ভুল মডেল টাইপ দিলে রানটাইম নয়, কম্পাইল টাইমেই এরর ধরা পড়ে।

```rust
// src/http/handlers/parcels.rs
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{Parcel, User};
use crate::policies::parcel::ParcelPolicy;

pub async fn show(
    user: Authenticated<User>,
    parcel: Parcel,
) -> laravel::Result<Page> {
    user.authorize(ParcelPolicy::view, &parcel).await?;

    let can_cancel = user.can(ParcelPolicy::cancel, &parcel).await?;

    Ok(inertia::render("Parcels/Show", props! {
        "parcel" => &parcel,
        "canCancel" => can_cancel,
    }))
}

pub async fn create(user: Authenticated<User>) -> laravel::Result<Page> {
    // Pass unit () when the ability does not take a model
    user.authorize(ParcelPolicy::create, ()).await?;

    Ok(inertia::render("Parcels/Create", props! {}))
}
```

### ৩. গেস্ট ইউজারদের জন্য `Option<&User>`

পাবলিক ট্র্যাকিং পেজে লগইন না করা ইউজারও `is_public = true` পার্সেল দেখতে পারবে, কিন্তু প্রাইভেট পার্সেল শুধু তার মার্চেন্ট দেখবে:

```rust
#[policy]
impl ParcelPolicy {
    pub fn track(user: Option<&User>, parcel: &Parcel) -> bool {
        parcel.is_public
            || user.is_some_and(|u| u.merchant_id == parcel.merchant_id)
    }
}
```

### ৪. `acting_as` দিয়ে পলিসি টেস্ট লেখা

```rust
// tests/parcel_authorization.rs
use laravel::model::create;
use laravel::testing::prelude::*;

use app::models::{Parcel, User};

#[laravel::test]
async fn other_merchant_gets_404_not_403(app: Application) -> laravel::Result<()> {
    let owner = create!(User {
        name: "Rahim",
        email: "rahim@deshcourier.test",
        password: "password",
        merchant_id: 10,
    }).await?;

    let intruder = create!(User {
        name: "Karim",
        email: "karim@deshcourier.test",
        password: "password",
        merchant_id: 20,
    }).await?;

    let parcel = create!(Parcel {
        merchant_id: owner.merchant_id,
        tracking_code: "DC-2026-001",
    }).await?;

    app.get(format!("/parcels/{}", parcel.id))
        .acting_as(&intruder)
        .await
        .assert_not_found();

    Ok(())
}
```

## কখন ব্যবহার করবে, কখন করবে না

| পরিস্থিতি | কী ব্যবহার করবে | কেন |
| --- | --- | --- |
| রিসোর্স ওনারশিপ ও রোল চেক | `#[policy]` + `user.authorize(...)` | কম্পাইল-টাইম টাইপ-সেফ, এক জায়গায় রুল থাকে |
| মাল্টি-টেন্যান্ট প্রাইভেট রেকর্ড | `Access::deny_as_not_found()` | আইডি এনিউমারেশন ও ইনফরমেশন লিক আটকায় |
| শুধু লগইন আছে কিনা চেক | `Authenticated<User>` এক্সট্রাক্টর | পলিসি লেখার দরকার নেই, মিডলওয়্যার বা এক্সট্রাক্টরই যথেষ্ট |
| API টোকেন স্কোপ চেক | `token_can("parcels:write")` মিডলওয়্যার | পলিসির আগে রাউট লেভেলেই স্কোপ ফিল্টার হয় |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!WARNING]
> `before()` মেথড যখন `Some(true)` রিটার্ন করে, তখন মূল `async` পলিসি মেথড আর চলে না। তাই বিজনেস রুল (যেমন "রাইডার পিকআপ করার পর অ্যাডমিনও ক্যানসেল করতে পারবে না") বাইপাস করতে না চাইলে `before()`-এ `ability` চেক করে `None` রিটার্ন করো।

- **হেল্পার মেথড `#[policy]` ব্লকে লেখা:** `#[policy]` ব্লকের সব ফাংশনকে ম্যাক্রো ability হিসেবে রূপান্তর করে। হেল্পার মেথড আলাদা সাধারণ `impl` ব্লকে রাখো।
- **`view`-এ 404 কিন্তু `update`-এ 403 দেওয়া:** একজন অ্যাটাকার যদি `GET /parcels/99`-এ 404 পায় কিন্তু `DELETE /parcels/99`-এ 403 পায়, তবে সে বুঝে যাবে আইডি 99 আসলেই আছে। একই রিসোর্সের সব ability-তে কনসিস্টেন্টভাবে `Access::deny_as_not_found()` ব্যবহার করো।
- **রেকর্ড ছাড়া পলিসিতে আর্গুমেন্ট ভুলে যাওয়া:** `ParcelPolicy::create`-এর মতো মডেল-বিহীন ability কল করার সময় দ্বিতীয় আর্গুমেন্ট হিসেবে ইউনিট টাপল `()` পাস করতে হয়।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর `Hub` মডেলের জন্য একটি `HubPolicy` লেখো যেখানে:
1. শুধুমাত্র হাব ম্যানেজার (`user.hub_id == Some(hub.id)`) ওই হাবের পার্সেল ম্যানিফেস্ট জেনারেট করতে পারবে (`generate_manifest`)।
2. অন্য কোনো হাবের ম্যানেজার চেষ্টা করলে কাস্টম মেসেজসহ `Access::deny("You can only generate manifests for your own hub.")` রিটার্ন করবে।
3. একটি `#[laravel::test]` লিখে `acting_as` দিয়ে 403 স্ট্যাটাস এবং এরর মেসেজ যাচাই করো।

## পরবর্তী ধাপ

- সেশন ডেটা, ফ্ল্যাশ মেসেজ এবং স্টেটলেস ওয়েবহুক রাউট শিখতে পড়ো: [Laravel Rust-এ সেশন ও স্টেটলেস রাউট](/laravel-rust/sessions-and-stateless-routes-in-laravel-rust)
- কাস্টম এরর, স্ট্যাটাস কোড এবং স্ট্রাকচার্ড লগিংয়ের জন্য পড়ো: [Laravel Rust-এ এরর হ্যান্ডলিং ও লগিং](/laravel-rust/error-handling-and-logging-in-laravel-rust)

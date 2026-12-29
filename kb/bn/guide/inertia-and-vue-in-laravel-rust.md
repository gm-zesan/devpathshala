---
id: "inertia-and-vue-in-laravel-rust"
slug: "inertia-and-vue-in-laravel-rust"
locale: "bn"
translation_key: "inertia-and-vue-in-laravel-rust"
title_bn: "Laravel Rust-এ Inertia ও Vue: props!, Deferred Props, Shared Data, TokenMismatch ও Testing"
title_en: "Inertia and Vue in Laravel Rust"
summary_bn: "Laravel Rust v0.7.0-এ Inertia দিয়ে SPA তৈরি করো: HandleInertiaRequests, props! কেসিং, inertia::defer বোরো-চেকার রুল, v0.3.0+ CSRF TokenMismatch (403), SSR এবং assert_inertia() টেস্টিং।"
content_type: "guide"
track: "laravel-rust"
category: "frontend"
tags: ["inertia", "vue", "frontend", "ssr", "laravel-rust", "php-to-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 12
prerequisites: ["getting-started-with-laravel-rust", "routing-for-laravel-developers", "validation-and-form-requests-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Inertia"
    url: "https://laravel.com/rust/docs/inertia"
    kind: "official-docs"
  - label: "Laravel Rust GitHub - inertia.md (0.x)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/inertia.md"
    kind: "github"
  - label: "Laravel Rust Official Upgrade Guide (v0.3.0 - v0.7.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Rust-এ Inertia ও Vue: props!, Deferred Props, Shared Data, TokenMismatch ও Testing

**DeshCourier**-এর মার্চেন্ট ড্যাশবোর্ডে যখন আমরা পার্সেল ট্র্যাকিং, বাল্ক বুকিং ফর্ম আর লাইভ COD সামারি দেখাতে চাই, তখন আলাদা REST API বানিয়ে ক্লায়েন্ট-সাইড স্টেট আর রাউটিং ডুপ্লিকেট করার কোনো দরকার নেই। Laravel PHP-এর মতোই Laravel Rust (v0.7.0)-এ **Inertia** প্রথম-শ্রেণির সাপোর্ট হিসেবে বিল্ট-ইন আছে।

তোমার Rust হ্যান্ডলার সরাসরি টাইপড `inertia::Page` রিটার্ন করে, আর Vue (বা React) কম্পোনেন্টগুলো সেই প্রপস পেয়ে পুরো SPA-এর মতো নেভিগেট করে। সাথে থাকছে `inertia::defer` ব্যাকগ্রাউন্ড প্রপস, SSR এবং `assert_inertia()` টেস্টিং।

## কী শিখবে

- `HandleInertiaRequests` মিডলওয়্যার দিয়ে গ্লোবাল শেয়ার্ড ডেটা ও এরর পেজ সেটআপ
- `props!` ম্যাক্রো, কন্ডিশনাল প্রপস এবং `snake_case` থেকে `camelCase` ম্যাপিং
- `inertia::defer(async move || ...)` ব্যবহারের সময় Rust বোরো-চেকার প্যাটার্ন
- **v0.3.0+ ব্রেকিং চেঞ্জ:** এক্সপায়ার্ড ফর্মে `419`-এর বদলে `403` ও `TokenMismatch` হ্যান্ডলিং
- `assert_inertia()` দিয়ে পেজ ফাইল এক্সিস্টেন্স ও ডট-নোটেশন প্রপস টেস্টিং

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust Inertia)

| ফিচার | Laravel PHP + Inertia | Laravel Rust + Inertia (v0.7.0) |
| --- | --- | --- |
| পেজ রেন্ডার | `Inertia::render('Parcels/Show', [...])` | `inertia::render("Parcels/Show", props! { parcel })` |
| শেয়ার্ড ডেটা | `HandleInertiaRequests::share($req)` | `impl inertia::Middleware for HandleInertiaRequests` |
| ডেফার্ড প্রপস | `Inertia::defer(fn() => ...)` | `inertia::defer(async move || ...)` |
| প্রপস কেসিং | অ্যারে কী যেমন লেখো তেমন | `props!` হুবহু কী রাখে (`camelCase => snake_case`) |
| CSRF মিসম্যাচ | `419 Page Expired` | `403 Forbidden` + `TokenMismatch` + `X-CSRF-Error: token-mismatch` |
| পেজ টেস্টিং | `$res->assertInertia(fn($p) => ...)` | `res.assert_inertia().component(...).equals(...)` |

```php
// Laravel PHP + Inertia
public function show(Parcel $parcel)
{
    return Inertia::render('Parcels/Show', [
        'parcel' => $parcel,
        'timeline' => Inertia::defer(fn () => $parcel->events()->latest()->get()),
    ]);
}
```

```rust
// Laravel Rust (v0.7.0) + Inertia
use laravel::inertia::{self, Page, props};

use crate::models::{Parcel, ShipmentEvent};

pub async fn show(parcel: Parcel) -> Page {
    // defer ক্লোজার হ্যান্ডলার রিটার্ন হওয়ার পরে চলে, তাই ID আগে কপি করো
    let parcel_id = parcel.id;

    inertia::render("Parcels/Show", props! {
        parcel,
        timeline => inertia::defer(async move || {
            ShipmentEvent::query()
                .filter(ShipmentEvent::parcel_id.eq(parcel_id))
                .get()
                .await
        }),
    })
}
```

### Inertia প্রাথমিক লোড ও ডেফার্ড প্রপস ফ্লো

```mermaid
sequenceDiagram
    participant B as Browser (Vue SPA)
    participant R as Rust Handler (Inertia)
    participant DB as PostgreSQL

    B->>R: GET /parcels/42
    R->>DB: Fetch Parcel (দ্রুত কুয়েরি)
    R-->>B: Initial HTML/JSON (parcel আছে, timeline defer করা)
    Note over B: পেজ সাথে সাথে রেন্ডার হয় (Skeleton দেখায়)
    B->>R: Background Partial Reload (X-Inertia-Partial-Data: timeline)
    R->>DB: Fetch heavy ShipmentEvents
    R-->>B: JSON with timeline prop
    Note over B: টাইমলাইন স্মুথলি আপডেট হয়
```

## কখন ব্যবহার করবে, কখন করবে না

| আর্কিটেকচার | সেরা ক্ষেত্র | কখন এড়িয়ে যাবে |
| --- | --- | --- |
| Laravel Rust + Inertia (Vue/React) | অ্যাডমিন প্যানেল, মার্চেন্ট ড্যাশবোর্ড, SaaS, বাংলা লার্নিং প্ল্যাটফর্ম | শুধু থার্ড-পার্টি মোবাইল অ্যাপের জন্য পাবলিক REST API হলে |
| Inertia + SSR (`npm run build:ssr`) | SEO-গুরুত্বপূর্ণ পাবলিক পেজ, দ্রুত ফার্স্ট-পেইন্ট | শুধু লগইন-পেছনের ইন্টারনাল টুল যেখানে SEO দরকার নেই |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. `HandleInertiaRequests` মিডলওয়্যার রেজিস্টার করা

```rust
// src/middleware/inertia.rs
use laravel::inertia::{self, Props, props};
use laravel::prelude::*;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, _request: &Request) -> laravel::Result<Props> {
        Ok(props! {
            appName => laravel::config().app.name.clone(),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
```

`src/app.rs`-এ `web` মিডলওয়্যার গ্রুপে এটি যুক্ত করো:

```rust
.with_middleware(|middleware, _| {
    middleware.web(|web| {
        web.append(inertia::middleware(HandleInertiaRequests));
    });
})
```

### ২. কন্ডিশনাল `props!`, কেসিং ও ডেফার্ড প্রপস

`props!` ম্যাক্রোতে সরাসরি `if` এবং `if let` ব্লক লেখা যায়, এবং `camelCase => snake_case` দিয়ে Vue/TypeScript-এর সাথে মিল রাখা যায়:

```rust
use laravel::inertia::{self, Page, props};

pub async fn dashboard(merchant: Merchant) -> Page {
    let merchant_id = merchant.id;
    let pending_cod = merchant.pending_cod_bdt;
    let can_export = merchant.is_verified;

    inertia::render("Merchants/Dashboard", props! {
        merchant,
        pendingCod => pending_cod,
        if can_export {
            canExport => true,
        }
        recentSettlements => inertia::defer(async move || {
            CodSettlement::query()
                .filter(CodSettlement::merchant_id.eq(merchant_id))
                .limit(10)
                .get()
                .await
        }),
    })
}
```

> [!TIP]
> ভ্যালিডেশন হ্যান্ডলারে `Valid<BookParcelInput>` ব্যবহার করলে ভুল ইনপুটে Inertia স্বয়ংক্রিয়ভাবে আগের পেজে রিডাইরেক্ট করে এরর ব্যাগ Vue-এর `form.errors`-এ পৌঁছে দেয়।

### ৩. এক্সপায়ার্ড ফর্মে CSRF `TokenMismatch` হ্যান্ডলিং (v0.3.0+)

> [!WARNING]
> Laravel PHP-র মতো Laravel Rust `419 Page Expired` রিটার্ন করে না। v0.3.0 থেকে CSRF মিসম্যাচে ফ্রেমওয়ার্ক `403 Forbidden` সাথে `laravel::http::middleware::TokenMismatch` এরর এবং `X-CSRF-Error: token-mismatch` হেডার দেয়। তাই `src/app.rs`-এ কখনোই `status == 419` বা অন্ধভাবে সব `403` চেক করবে না, বরং নির্দিষ্টভাবে `TokenMismatch` ম্যাচ করো যাতে অথরাইজেশন `403` রিডাইরেক্ট না হয়ে যায়।

### ৪. `assert_inertia()` দিয়ে পেজ ও প্রপস টেস্টিং

```rust
use laravel::testing::prelude::*;

#[laravel::test]
async fn parcel_page_renders_with_expected_props(app: Application) {
    app.get("/parcels/1")
        .await
        .assert_inertia()
        .component("Parcels/Show")
        .has("parcel")
        .equals("parcel.status", "in_transit")
        .missing("parcel.internal_cost");
}
```

`component("Parcels/Show")` শুধু স্ট্রিং মেলায় না, `resources/js/pages/Parcels/Show.*` ফাইলটি আসলেই আছে কি না তাও যাচাই করে!

## প্রোডাকশন গটচা ও ডিবাগিং

1. **`inertia::defer`-এ বোরো-চেকার এরর (`parcel` does not live long enough):** ডেফার্ড ক্লোজার হ্যান্ডলার রিটার্ন হওয়ার পরে চলে। তাই ক্লোজারের ভেতর `&parcel` না নিয়ে আগে `let parcel_id = parcel.id;` কপি করে `async move ||`-এ মুভ করো।
2. **Vue কম্পোনেন্টে প্রপ `undefined` আসছে:** `props! { pending_cod }` পাঠালে জাভাস্ক্রিপ্টে `pending_cod` হিসেবেই যাবে, `pendingCod` নয়। camelCase চাইলে `pendingCod => pending_cod` লেখো।
3. **SSR চালু করতে গিয়ে অ্যাসেট মিসিং:** `npm run build:ssr` চালিয়ে `INERTIA_SSR=true` সেট করো এবং v0.7.0-এ `ASSET_URL` সেট থাকলে CDN-এ `public/build/` আপলোড নিশ্চিত করো।

## নিজে চেষ্টা করো

DeshCourier-এর `Hubs/Show` পেজের জন্য একটি হ্যান্ডলার ও টেস্ট লেখো:
- `hub: Hub` প্রপ পাঠাবে এবং `activeParcelCount => active_count` camelCase-এ পাঠাবে
- ভারী `riders` তালিকা `inertia::defer`-এ লোড করবে (`hub.id` আগে কপি করে)
- `assert_inertia()` টেস্টে `component("Hubs/Show")` ও `has("hub")` যাচাই করবে।

<details>
<summary>সমাধানের ইঙ্গিত (Hint)</summary>

হ্যান্ডলারে `let hub_id = hub.id;` কপি করে `props! { hub, activeParcelCount => active_count, riders => inertia::defer(async move || Rider::query().filter(Rider::hub_id.eq(hub_id)).get().await) }` রিটার্ন করো।

</details>

## পরবর্তী ধাপ

এখন আমাদের Laravel Rust ফাউন্ডেশন ও অ্যাডভান্সড ট্র্যাকের মূল গাইডগুলো শেষ! রিলেটেড সব দ্রুত সমাধানের জন্য [Quick Tips](/tips) সেকশন ঘুরে দেখো অথবা [Laravel Go ট্র্যাক](/tracks/laravel-go/getting-started-with-laravel-go) শুরু করো।

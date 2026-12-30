---
id: "localization-in-laravel-rust"
slug: "localization-in-laravel-rust"
locale: "bn"
translation_key: "localization-in-laravel-rust"
title_bn: "Laravel Rust-এ লোকালাইজেশন (i18n): lang::get!, lang::choice! ও বাংলা/ইংরেজি সুইচিং"
title_en: "Localization (i18n) in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ lang/bn.json ফাইল, lang::get! প্লেসহোল্ডার, lang::choice! প্লুরাল, টেমপ্লেটে __() এবং মিডলওয়্যারে lang::set_locale() দিয়ে মাল্টি-লিঙ্গুয়াল অ্যাপ শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "frontend"
tags: ["localization", "i18n", "translations", "bangla", "middleware", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: ["middleware-in-laravel-rust", "views-templates-and-head-metadata-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Localization"
    url: "https://laravel.com/rust/docs/localization"
    kind: "official-docs"
---

## কী শিখবে

- `lang/bn.json` তৈরি করে `APP_LOCALE` ও `APP_FALLBACK_LOCALE` কনফিগার করা।
- `lang::get!("Welcome back, :name!", name = user.name)` এবং `lang::choice!(count, ...)` দিয়ে প্লেসহোল্ডার ও প্লুরাল অনুবাদ করা।
- `lang::set_locale(request.preferred_locale())` মিডলওয়্যার এবং `laravel lang:publish bn` দিয়ে ফ্রেমওয়ার্ক ভ্যালিডেশন মেসেজ অনুবাদ করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0 `laravel::lang`) |
|---|---|---|
| ট্রান্সলেশন ফাইল | `lang/bn.json` | `lang/bn.json` (একই ফরম্যাট!) |
| স্ট্রিং অনুবাদ | `__('Welcome, :name', ['name' => $n])` | `lang::get!("Welcome, :name", name = n)` |
| প্লুরাল অনুবাদ | `trans_choice(':count parcel|:count parcels', $c)` | `lang::choice!(c, ":count parcel", ":count parcels")` |
| টেমপ্লেট হেল্পার | `{{ __('Dashboard') }}` | `{{ __("Dashboard") }}` এবং `{{ trans_choice(...) }}` |
| রিকোয়েস্ট লোকাল সেট | `App::setLocale($loc)` | `lang::set_locale(loc)` |

## লোকালাইজেশন ফ্লো

```mermaid
flowchart LR
    A["HTTP Request (Accept-Language বা /bn প্রেফিক্স)"] --> B["Localize Middleware: lang::set_locale()"]
    B --> C["Handler: lang::get!() / lang::choice!()"]
    C --> D{"lang/bn.json-এ কী আছে?"}
    D -->|"হ্যাঁ"| E["বাংলা অনুবাদ রিটার্ন"]
    D -->|"না"| F["APP_FALLBACK_LOCALE (ইংরেজি) ফলব্যাক"]
```

## কখন ব্যবহার করবে, কখন করবে না

| কৌশল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `lang/bn.json` + `lang::get!` | UI লেবেল, ফ্ল্যাশ মেসেজ, ইমেইল ও ভ্যালিডেশন এরর অনুবাদে | দীর্ঘ ব্লগ আর্টিকেল বা ডকুমেন্টেশন (সেগুলোর জন্য আলাদা লোকাল-ভিত্তিক Markdown বা DB কলাম রাখো) |
| `request.preferred_locale()` | ব্রাউজারের ভাষা অনুযায়ী অটো-ডিটেকশনে | SEO-ভিত্তিক পাবলিক সাইটে যেখানে URL প্রেফিক্স (`/bn`, `/en`) থাকা দরকার |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `lang/bn.json` ও মিডলওয়্যার

```json
{
    "Parcel dispatched.": "পার্সেল ডিসপ্যাচ হয়েছে।",
    "Welcome back, :name!": "স্বাগতম, :name!",
    ":count parcels": {
        "=0": "কোনো পার্সেল নেই",
        "one": ":countটি পার্সেল",
        "other": ":countটি পার্সেল"
    }
}
```

```rust
use laravel::http::{Next, Request, Response, middleware};
use laravel::lang;

#[middleware]
pub async fn localize(request: Request, next: Next) -> Response {
    lang::set_locale(request.preferred_locale());
    next.run(request).await
}
```

### ধাপ ২: হ্যান্ডলারে `lang::get!` ও `lang::choice!`

```rust
use laravel::lang;
use laravel::prelude::*;

pub async fn dispatch_summary(count: u64, merchant_name: &str) -> String {
    let greeting = lang::get!("Welcome back, :name!", name = merchant_name);
    let summary = lang::choice!(count, ":count parcel", ":count parcels");
    format!("{greeting} {summary}")
}
```

ফ্রেমওয়ার্কের ডিফল্ট ভ্যালিডেশন মেসেজ পাবলিশ করতে চালাও:

```shell
laravel lang:publish bn
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`config::app::App`-এ `locale` ফিল্ড (v0.5+):** ম্যানুয়ালি `App { ... }` বানালে `..App::from_env(env)` ব্যবহার করো যাতে `locale` ও `fallback_locale` ঠিক থাকে।
- **প্লেসহোল্ডার ক্যাপিটালাইজেশন:** `:Name` দিলে প্রথম অক্ষর বড় হাতের হয় আর `:NAME` দিলে পুরোটা বড় হাতের হয় (যেমন `taylor` -> `Taylor` / `TAYLOR`)।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য `lang/bn.json` বানিয়ে `Parcel created.` এবং `:count riders available` অনুবাদ যোগ করো এবং একটি `#[laravel::test]` লিখে `Accept-Language: bn` হেডারসহ বাংলা রেসপন্স যাচাই করো।

## পরবর্তী ধাপ

- কনফিগারেশন, `#[derive(Section)]` ও ডেভেলপমেন্ট ওয়ার্কফ্লো শিখতে পড়ো: [Laravel Rust-এ কনফিগারেশন ও ডেভেলপমেন্ট](/laravel-rust/configuration-and-development-in-laravel-rust)

---
id: "localization-in-laravel-rust"
slug: "localization-in-laravel-rust"
locale: "en"
translation_key: "localization-in-laravel-rust"
title_bn: "Laravel Rust-এ লোকালাইজেশন (i18n): lang::get!, lang::choice! ও বাংলা/ইংরেজি সুইচিং"
title_en: "Localization (i18n) in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ lang/bn.json ফাইল, lang::get! প্লেসহোল্ডার, lang::choice! প্লুরাল, টেমপ্লেটে __() এবং মিডলওয়্যারে lang::set_locale() দিয়ে মাল্টি-লিঙ্গুয়াল অ্যাপ শেখো।"
summary_en: "Build multilingual Bangla and English apps in Laravel Rust (v0.7.0) with lang/*.json files, lang::get!, lang::choice! plurals, template __() helpers, and lang::set_locale() middleware."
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

## What You Will Learn

- Organizing translations in `lang/bn.json` and configuring `APP_LOCALE` / `APP_FALLBACK_LOCALE`.
- Translating strings with placeholders via `lang::get!` and plural rules via `lang::choice!`.
- Switching locales per request with `lang::set_locale(request.preferred_locale())` and publishing validation strings with `laravel lang:publish bn`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0 `laravel::lang`) |
|---|---|---|
| Translation file | `lang/bn.json` | `lang/bn.json` (same JSON format) |
| Translate string | `__('Welcome, :name', ['name' => $n])` | `lang::get!("Welcome, :name", name = n)` |
| Pluralization | `trans_choice(':count parcel|:count parcels', $c)` | `lang::choice!(c, ":count parcel", ":count parcels")` |
| Template helpers | `{{ __('Dashboard') }}` | `{{ __("Dashboard") }}` and `{{ trans_choice(...) }}` |
| Set request locale | `App::setLocale($loc)` | `lang::set_locale(loc)` |

## Localization Flow

```mermaid
flowchart LR
    A["HTTP Request (Accept-Language or /bn prefix)"] --> B["Localize Middleware: lang::set_locale()"]
    B --> C["Handler: lang::get!() / lang::choice!()"]
    C --> D{"Key exists in lang/bn.json?"}
    D -->|"Yes"| E["Return Bangla translation"]
    D -->|"No"| F["Fallback to APP_FALLBACK_LOCALE (English)"]
```

## When to Use Each Approach

| Approach | When to Use | When to Avoid |
|---|---|---|
| `lang/bn.json` + `lang::get!` | UI labels, flash messages, emails, and validation errors | Long-form articles or docs (store per-locale Markdown or DB rows) |
| `request.preferred_locale()` | Automatic browser language detection for dashboards | SEO-indexed public sites that need explicit URL prefixes (`/bn`, `/en`) |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: `lang/bn.json` and Locale Middleware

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

### Step 2: Using `lang::get!` and `lang::choice!`

```rust
use laravel::lang;
use laravel::prelude::*;

pub async fn dispatch_summary(count: u64, merchant_name: &str) -> String {
    let greeting = lang::get!("Welcome back, :name!", name = merchant_name);
    let summary = lang::choice!(count, ":count parcel", ":count parcels");
    format!("{greeting} {summary}")
}
```

Publish Laravel's built-in validation messages for Bangla:

```shell
laravel lang:publish bn
```

## Production Gotchas & Debugging

- **`locale` fields on `config::app::App` (v0.5+):** Always spread `..App::from_env(env)` when building `App` manually.
- **Placeholder casing:** `:Name` capitalizes the first letter and `:NAME` uppercases the full value.

## Mini Challenge

Create `lang/bn.json` for DeshCourier with translations for `Parcel created.` and `:count riders available`, then write a `#[laravel::test]` sending `Accept-Language: bn` to verify the Bangla output.

## Next Steps

- Learn typed configuration and local development workflows: [Configuration and Development in Laravel Rust](/laravel-rust/configuration-and-development-in-laravel-rust)

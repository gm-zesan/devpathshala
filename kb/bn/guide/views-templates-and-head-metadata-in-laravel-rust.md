---
id: "views-templates-and-head-metadata-in-laravel-rust"
slug: "views-templates-and-head-metadata-in-laravel-rust"
locale: "bn"
translation_key: "views-templates-and-head-metadata-in-laravel-rust"
title_bn: "Laravel Rust-এ ভিউ, টেমপ্লেট ও হেড মেটাডেটা: MiniJinja, Html::raw ও laravel::head"
title_en: "Views, Templates, and Head Metadata in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ সার্ভার-রেন্ডারড View ও data! ম্যাক্রো, MiniJinja টেমপ্লেট সিনট্যাক্স, Html::raw এবং laravel::head দিয়ে SEO title, Open Graph ও Twitter কার্ড শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "frontend"
tags: ["views", "templates", "head", "seo", "minijinja", "frontend", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["routing-for-laravel-developers", "inertia-and-vue-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Views"
    url: "https://laravel.com/rust/docs/views"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Templates"
    url: "https://laravel.com/rust/docs/templates"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Head Metadata"
    url: "https://laravel.com/rust/docs/head"
    kind: "official-docs"
---

## কী শিখবে

- `view("parcels.track", data! { parcel })` দিয়ে `resources/views/` থেকে সার্ভার-রেন্ডারড HTML ভিউ তৈরি করা।
- `views.share()` দিয়ে গ্লোবাল ডেটা শেয়ার করা, `Html::raw()` দিয়ে নিরাপদ HTML পাস করা এবং স্ট্রিংয়ে রেন্ডার (`.render()?`) করে স্টোরেজে সেভ করা।
- `laravel::head` (`Head::new()`, `title_template`, `canonical`, `OgType`, `TwitterCard`, `Robots`) দিয়ে Views এবং Inertia দুই জায়গাতেই সার্ভার-সাইড SEO মেটাডেটা বসানো।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP (Blade) | Laravel Rust (v0.7.0 MiniJinja + Head) |
|---|---|---|
| ভিউ রেন্ডার | `view('parcels.show', ['parcel' => $parcel])` | `view("parcels.show", data! { parcel })` |
| স্ট্রিংয়ে রেন্ডার | `view('reports.monthly', ...)->render()` | `view("reports.monthly", ...).render()?` |
| গ্লোবাল শেয়ার্ড ডেটা | `View::share('support_email', ...)` | `.with_views(|views, config| views.share(...))` |
| রাউটে SEO হেড | আলাদা Blade `@section('title')` | `.with_head(Head::new().title("...").robots(Robots::None))` |
| Inertia সার্ভার হেড | আলাদা SSR বা `<Head>` কম্পোনেন্ট | `createInertiaApp({ serverHead: true })` + `head::merge(...)` |

## ভিউ ও হেড মেটাডেটা রেন্ডারিং ফ্লো

```mermaid
flowchart LR
    A["App defaults (.with_head)"] --> B["Route / Group .with_head()"]
    B --> C["Handler: head::merge(Head::new().title(...))"]
    C --> D["{{ head() }} ইন লেআউট HTML"]
    D --> E["View বা Inertia পেজ -> SEO-রেডি HTML"]
```

## কখন ব্যবহার করবে, কখন করবে না

| অপশন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| সার্ভার `View` (MiniJinja) | পাবলিক পার্সেল ট্র্যাকিং পেজ, প্রিন্টেবল চালান/লেবেল, ইমেইল/PDF HTML ও হালকা মার্কেটিং পেজ | জটিল মাল্টি-স্টেপ ইন্টারঅ্যাক্টিভ ড্যাশবোর্ড (সেখানে Inertia + Vue/React ভালো) |
| `laravel::head` | সব পাবলিক পেজের `<title>`, Open Graph, canonical ও অ্যাডমিন রাউটে `Robots::None` বসাতে | JSON-only API এন্ডপয়েন্টে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `src/app.rs`-এ গ্লোবাল হেড ডিফল্ট ও এরর পেজ `noindex`

```rust
use laravel::Application;
use laravel::foundation::ApplicationBuilder;
use laravel::head::{Head, OgType, Robots, TwitterCard};

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_views(|views, config| {
            views.share("support_email", config.mail.from.email());
        })
        .with_head(|head, config| {
            head.defaults(
                Head::new()
                    .title_template("%s | DeshCourier")
                    .description("Fast nationwide parcel delivery across Bangladesh.")
                    .canonical()
                    .og_type(OgType::Website)
                    .og_site_name(&config.app.name)
                    .twitter_card(TwitterCard::SummaryLargeImage),
            );
            head.errors(Head::new().robots([Robots::NoIndex, Robots::Follow]));
        })
}
```

### ধাপ ২: হ্যান্ডলারে `head::merge()` ও `view()`

```rust
use laravel::head::{self, Head};
use laravel::prelude::*;
use laravel::view::{Html, View};

use crate::models::Parcel;

pub async fn track(parcel: Parcel) -> laravel::Result<View> {
    head::merge(
        Head::new()
            .title(format!("Track {}", parcel.tracking_code))
            .description(format!("Live delivery status for parcel {}.", parcel.tracking_code)),
    );

    let timeline_html = Html::raw("<p>Dispatched from Dhaka Motijheel Hub</p>");

    Ok(view("parcels.track", data! { parcel }).with_html("timeline_html", timeline_html))
}
```

### ধাপ ৩: রাউট গ্রুপে `Robots::None`

```rust
use laravel::head::{Head, Robots};
use laravel::prelude::*;

use crate::http::handlers::admin;

pub fn routes(route: &mut Router) {
    route
        .with_head(Head::new().robots(Robots::None))
        .prefix("/admin")
        .group(|route| {
            route
                .get("/dashboard", admin::dashboard)
                .with_head(Head::new().title("Admin Dashboard"));
        });
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **আনস্যানিটাইজড ইউজার ইনপুটে `Html::raw()`:** MiniJinja ডিফল্টভাবে সব ভ্যারিয়েবল অটো-এসকেপ করে XSS আটকায়। ইউজার-সাবমিটেড ইনপুটে কখনো `Html::raw()` ব্যবহার কোরো না।
- **Inertia-তে ডুপ্লিকেট `<title>`:** Inertia পেজে সার্ভার `laravel::head` ব্যবহার করলে `createInertiaApp({ serverHead: true })` অন করো।
- **CDN অ্যাসেট ও `ASSET_URL` (v0.7.0):** v0.7.0 থেকে `ASSET_URL` সেট থাকলে টেমপ্লেটের Vite অ্যাসেট ওই CDN থেকে লোড হয়; ডিপ্লয়ের আগে `public/build` আপলোড নিশ্চিত করো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য `resources/views/invoices/receipt.html` টেমপ্লেট তৈরি করো, হ্যান্ডলারে `view("invoices.receipt", ...).render()?` দিয়ে HTML স্ট্রিং জেনারেট করে `storage::put("receipts/...", ...)`-এ সেভ করো।

## পরবর্তী ধাপ

- Laravel Rust-এর নিজস্ব AI SDK এজেন্ট ও টুলস শিখতে পড়ো: [Laravel Rust AI SDK: এজেন্ট, টুলস ও স্ট্রিমিং](/laravel-rust/ai-sdk-agents-and-tools-in-laravel-rust)
- Inertia + Vue ড্যাশবোর্ড গাইড পড়ো: [Laravel Rust-এ Inertia ও Vue](/laravel-rust/inertia-and-vue-in-laravel-rust)

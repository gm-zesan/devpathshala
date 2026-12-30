---
id: "views-templates-and-head-metadata-in-laravel-rust"
slug: "views-templates-and-head-metadata-in-laravel-rust"
locale: "en"
translation_key: "views-templates-and-head-metadata-in-laravel-rust"
title_bn: "Laravel Rust-এ ভিউ, টেমপ্লেট ও হেড মেটাডেটা: MiniJinja, Html::raw ও laravel::head"
title_en: "Views, Templates, and Head Metadata in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ সার্ভার-রেন্ডারড View ও data! ম্যাক্রো, MiniJinja টেমপ্লেট সিনট্যাক্স, Html::raw এবং laravel::head দিয়ে SEO title, Open Graph ও Twitter কার্ড শেখো।"
summary_en: "Build server-rendered MiniJinja views with view() and data!, pass trusted markup via Html::raw, and manage server-side SEO titles, Open Graph, and Robots metadata with laravel::head in Laravel Rust (v0.7.0)."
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

## What You Will Learn

- Rendering server-side HTML templates from `resources/views/` with `view("parcels.track", data! { parcel })`.
- Sharing global view data with `views.share()`, passing trusted HTML via `Html::raw()`, and rendering views to strings with `.render()?`.
- Managing SEO `<title>`, Open Graph, Twitter cards, canonical links, and `Robots` rules across Views and Inertia with `laravel::head`.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP (Blade) | Laravel Rust (v0.7.0 MiniJinja + Head) |
|---|---|---|
| Render view | `view('parcels.show', ['parcel' => $parcel])` | `view("parcels.show", data! { parcel })` |
| Render to string | `view('reports.monthly', ...)->render()` | `view("reports.monthly", ...).render()?` |
| Global shared data | `View::share('support_email', ...)` | `.with_views(|views, config| views.share(...))` |
| Route SEO head | Blade `@section('title')` | `.with_head(Head::new().title("...").robots(Robots::None))` |
| Inertia server head | Separate SSR / `<Head>` component | `createInertiaApp({ serverHead: true })` + `head::merge(...)` |

## View & Head Metadata Rendering Flow

```mermaid
flowchart LR
    A["App defaults (.with_head)"] --> B["Route / Group .with_head()"]
    B --> C["Handler: head::merge(Head::new().title(...))"]
    C --> D["{{ head() }} in layout HTML"]
    D --> E["View or Inertia page -> SEO-ready HTML"]
```

## When to Use Each Option

| Option | When to Use | When to Avoid |
|---|---|---|
| Server `View` (MiniJinja) | Public parcel tracking pages, printable receipts/labels, email HTML, lightweight marketing pages | Complex interactive dashboards (use Inertia + Vue/React) |
| `laravel::head` | Titles, Open Graph, canonical URLs, and `Robots::None` on admin groups | JSON-only API endpoints |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Global Head Defaults and Error Page `noindex` in `src/app.rs`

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

### Step 2: Merging Page Metadata and Rendering Views in Handlers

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

### Step 3: Applying `Robots::None` to an Admin Route Group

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

## Production Gotchas & Debugging

- **Never pass unsanitized user input to `Html::raw()`:** MiniJinja auto-escapes variables by default; bypassing escaping with untrusted text opens XSS vulnerabilities.
- **Duplicate `<title>` tags in Inertia:** Enable `serverHead: true` in `createInertiaApp` when driving metadata from `laravel::head`.
- **CDN assets and `ASSET_URL` (v0.7.0):** Starting in v0.7.0, setting `ASSET_URL` causes built Vite assets to load from that URL; upload `public/build` to your CDN before deploying.

## Mini Challenge

Create `resources/views/invoices/receipt.html` for DeshCourier, render it to a string with `view("invoices.receipt", ...).render()?`, and save it to disk using `storage::put`.

## Next Steps

- Build AI agents and tools with Laravel Rust's built-in AI SDK: [Laravel Rust AI SDK: Agents, Tools, and Streaming](/laravel-rust/ai-sdk-agents-and-tools-in-laravel-rust)
- Review Inertia + Vue dashboards: [Inertia and Vue in Laravel Rust](/laravel-rust/inertia-and-vue-in-laravel-rust)

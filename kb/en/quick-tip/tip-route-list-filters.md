---
id: "tip-route-list-filters"
slug: "tip-route-list-filters"
locale: "en"
translation_key: "tip-route-list-filters"
title_bn: "হ্যান্ডলার, পাথ ও মিডলওয়্যার অনুযায়ী route:list ফিল্টার করো"
title_en: "Filter route:list by handler and inspect middleware"
summary_bn: "বড় অ্যাপে নির্দিষ্ট মডিউলের রাউট, মিডলওয়্যার এবং স্ক্রিপ্টের জন্য JSON আউটপুট দেখতে laravel route:list-এর ফ্ল্যাগ ব্যবহার করো।"
summary_en: "Use laravel route:list flags to filter routes by module, inspect middleware, or generate JSON output for scripts in large applications."
content_type: "quick-tip"
track: "laravel-rust"
category: "routing"
tags: ["routing","cli","debugging","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Routing"
    url: "https://laravel.com/rust/docs/routing"
    kind: "official-docs"
---

# Filter route:list by handler and inspect middleware

**Problem:** Your DeshCourier app has grown to hundreds of routes, and you only want to see the routes handled by `parcels` along with their assigned middleware.

```bash
laravel route:list --handler=parcels -v
laravel route:list --path=webhooks --json
```

**Why it works:** The `--handler` flag filters routes by the handler module or function name. The `-v` flag displays the middleware attached to each route, and `--json` outputs the list in JSON format, making it easy to parse with `jq` or use within CI scripts.

> [!TIP]
> If you have API routes in v0.3.0+, you might see `/api/{fallback}` in the list. Laravel adds this automatically to return a JSON 404 response for undefined API URLs.

**Official Docs:** [Routing - Listing your routes](https://laravel.com/rust/docs/routing)

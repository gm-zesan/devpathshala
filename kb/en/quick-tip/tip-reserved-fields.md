---
id: "tip-reserved-fields"
slug: "tip-reserved-fields"
locale: "en"
translation_key: "tip-reserved-fields"
title_bn: "query বা update নামের কলাম থাকলে #[column] দিয়ে রিনেম করো"
title_en: "A column named query needs a rename with #[column]"
summary_bn: "#[model] ম্যাক্রোর রিজার্ভড মেথড নামগুলোর (query, find, create, update, delete, load_where) সাথে কলামের নাম মিললে #[column] দিয়ে সমাধান করো।"
summary_en: "If your column name conflicts with reserved method names in the #[model] macro (query, find, create, update, delete, load_where), use #[column] to resolve it."
content_type: "quick-tip"
track: "laravel-rust"
category: "models"
tags: ["models","columns","gotcha","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Models"
    url: "https://laravel.com/rust/docs/models"
    kind: "official-docs"
---

# A column named query needs a rename with #[column]

**Problem:** You have a column named `query` or `update` in your database table, and using that name in your `#[model]` struct is causing a compilation error.

```rust
use laravel::model::model;

#[model]
pub struct TrackingSearchLog {
    pub id: i64,
    #[column("query")]
    pub search_query: String,
}
```

**Why this works:** The `#[model]` macro generates methods on your struct named `query`, `find`, `create`, `update`, `delete`, and (since v0.4.0) `load_where`. By using a different name for the Rust field and mapping it with `#[column("query")]`, you resolve the naming conflict without having to change your database column name.

> [!NOTE]
> `load_where` was added in v0.4.0, and in v0.6.0, `two_factor` and `token_can` are also reserved when using `#[derive(Authenticatable)]`.

**Official Docs:** [Models - Table and column names](https://laravel.com/rust/docs/models)

---
id: "tip-reserved-fields"
slug: "tip-reserved-fields"
locale: "bn"
translation_key: "tip-reserved-fields"
title_bn: "query বা update নামের কলাম থাকলে #[column] দিয়ে রিনেম করো"
title_en: "A column named query needs a rename with #[column]"
summary_bn: "#[model] ম্যাক্রোর রিজার্ভড মেথড নামগুলোর (query, find, create, update, delete, load_where) সাথে কলামের নাম মিললে #[column] দিয়ে সমাধান করো।"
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

# query বা update নামের কলাম থাকলে #[column] দিয়ে রিনেম করো

**সমস্যা:** তোমার ডেটাবেস টেবিলে `query` বা `update` নামে কলাম আছে এবং `#[model]` স্ট্রাক্টে ওই নাম রাখায় কম্পাইল এরর দিচ্ছে।

```rust
use laravel::model::model;

#[model]
pub struct TrackingSearchLog {
    pub id: i64,
    #[column("query")]
    pub search_query: String,
}
```

**কেন এটি কাজ করে:** `#[model]` ম্যাক্রো স্ট্রাক্টের ওপর `query`, `find`, `create`, `update`, `delete` এবং (v0.4.0+) `load_where` মেথড জেনারেট করে। Rust ফিল্ডটি অন্য নামে রেখে `#[column("query")]` দিলে ডেটাবেস কলাম না বদলেই কনফ্লিক্ট মিটে যায়।

> [!NOTE]
> v0.4.0-এ `load_where` যোগ হয়েছে, আর v0.6.0-এ `#[derive(Authenticatable)]`-এ `two_factor` ও `token_can` রিজার্ভড হিসেবে ব্যবহৃত হয়।

**অফিশিয়াল ডক্স:** [Models - Table and column names](https://laravel.com/rust/docs/models)

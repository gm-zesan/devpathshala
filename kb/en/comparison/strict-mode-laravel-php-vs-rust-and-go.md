---
id: "strict-mode-laravel-php-vs-rust-and-go"
slug: "strict-mode-laravel-php-vs-rust-and-go"
locale: "en"
translation_key: "strict-mode-laravel-php-vs-rust-and-go"
title_bn: "Laravel PHP-র Model::shouldBeStrict() বনাম Laravel Rust ও Go: কীভাবে কম্পাইলারই বাগ আটকায়"
title_en: "Model::shouldBeStrict() in Laravel PHP vs What Laravel Rust and Go Do Instead"
summary_bn: "Laravel PHP-তে যে ৩টি বাগ ধরতে Model::shouldBeStrict() অন করতে হয় (লেজি লোডিং, অজানা অ্যাট্রিবিউট অ্যাক্সেস, সাইলেন্টলি ডিসকার্ডেড ফিল্ড), Laravel Rust ও Laravel Go কীভাবে সেগুলো ডিজাইন থেকেই নির্মূল করে।"
summary_en: "How Laravel Rust and Laravel Go eliminate the three silent Eloquent bugs that require Model::shouldBeStrict() in Laravel PHP: lazy loading, missing attribute typos, and silently discarded fields."
content_type: "comparison"
track: "shared"
category: "comparison"
tags: ["strict-mode", "models", "n+1", "eloquent", "laravel-rust", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: ["typed-models-for-eloquent-developers", "models-and-relationships-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel PHP Docs - Configuring Eloquent Strictness"
    url: "https://laravel.com/docs/eloquent#configuring-eloquent-strictness"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Model Relationships"
    url: "https://laravel.com/rust/docs/model-relationships"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Model Relationships"
    url: "https://laravel.com/go/docs/model-relationships"
    kind: "official-docs"
---

## What You'll Learn

- The exact three silent runtime bugs `Model::shouldBeStrict()` prevents in Laravel PHP.
- Why Laravel Rust (`v0.7.0`) and Laravel Go (`v0.7.0`) make those bug classes structurally impossible without a runtime toggle.
- Concrete DeshCourier `Parcel` + `Merchant` examples showing compile-time safety vs opt-in strictness.

## Side-by-Side Comparison (3 Strictness Checks: PHP vs Rust vs Go)

| Eloquent Strict Check | Laravel PHP (`shouldBeStrict()`) | Laravel Rust (`v0.7.0`) | Laravel Go (`v0.7.0`) |
| --- | --- | --- | --- |
| 1. Prevent lazy loading (N+1) | Opt-in runtime exception | No lazy loading by design (`.with()` required) | No lazy loading by design (`With(...)` + `model.Model`) |
| 2. Accessing missing attributes (`$parcel->tracking_cod`) | Opt-in runtime exception | Compile error (field does not exist on struct) | Compile error (field does not exist on struct) |
| 3. Silently discarded fields (`$fillable` miss) | Opt-in runtime exception | `create!(Parcel { ... })` checks every field at compile time | Struct fields are statically typed; unknown fields fail to compile |

```mermaid
flowchart LR
    A["Developer writes typo or forgets eager load"] --> B{"Framework?"}
    B -->|"Laravel PHP (default)"| C["Silent N+1 or null in Production"]
    B -->|"Laravel PHP (shouldBeStrict)"| D["Runtime Exception when code path executes"]
    B -->|"Laravel Rust / Laravel Go"| E["Compile Error or Explicit Unloaded Relation Guard"]
```

## Code Example: DeshCourier Parcel and Merchant

In Laravel PHP, you opt in inside `AppServiceProvider`:

```php
// Laravel PHP (AppServiceProvider::boot)
Model::shouldBeStrict(! app()->isProduction());
```

In Laravel Rust, typos fail compilation immediately and relations are loaded explicitly:

```rust
// Laravel Rust: eager load explicitly with .with()
let parcels = Parcel::query()
    .with(Parcel::merchant)
    .get()
    .await?;

for parcel in parcels {
    // parcel.tracking_cod -> compile-time error immediately!
    tracing::info!(code = %parcel.tracking_code, "Loaded parcel");
}
```

## When to Use It, When Not To

- **In Laravel PHP:** Always enable `Model::shouldBeStrict()` in local/testing environments and log violations in production via `Model::handleLazyLoadingViolationUsing(...)`.
- **In Laravel Rust and Go:** Strictness is built in; in Laravel Go `v0.4.0+`, embed `model.Model` by value on every model struct so the framework tracks which relations were loaded.

## Common Mistakes & Production Gotchas

> [!TIP]
> Embedding `model.Model` by value in Laravel Go (`v0.4.0+`) lets the framework distinguish an unloaded relation from an empty loaded slice, eliminating a classic subtle bug.

## Try It Yourself (Mini Challenge)

Turn on `Model::shouldBeStrict()` in one existing Laravel PHP app and run your test suite to see how many latent N+1 queries or attribute typos surface.

## Next Steps

- Read our analysis of PHP vs Go vs Rust CRUD benchmarks: [Laravel PHP vs Go vs Rust CRUD Benchmark](/shared/laravel-php-vs-go-vs-rust-crud-benchmark)
- Review 12 essentials before 1.0: [Before Laravel Rust 1.0: 12 Things to Know](/shared/before-laravel-rust-1-0)

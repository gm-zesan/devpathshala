---
id: "strict-mode-laravel-php-vs-rust-and-go"
slug: "strict-mode-laravel-php-vs-rust-and-go"
locale: "bn"
translation_key: "strict-mode-laravel-php-vs-rust-and-go"
title_bn: "Laravel PHP-র Model::shouldBeStrict() বনাম Laravel Rust ও Go: কীভাবে কম্পাইলারই বাগ আটকায়"
title_en: "Model::shouldBeStrict() in Laravel PHP vs What Laravel Rust and Go Do Instead"
summary_bn: "Laravel PHP-তে যে ৩টি বাগ ধরতে Model::shouldBeStrict() অন করতে হয় (লেজি লোডিং, অজানা অ্যাট্রিবিউট অ্যাক্সেস, সাইলেন্টলি ডিসকার্ডেড ফিল্ড), Laravel Rust ও Laravel Go কীভাবে সেগুলো ডিজাইন থেকেই নির্মূল করে।"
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

## কী শিখবে

- Laravel PHP-তে `Model::shouldBeStrict()` ঠিক কোন ৩টি সাইলেন্ট রানটাইম বাগ বন্ধ করে।
- কেন Laravel Rust (`v0.7.0`) এবং Laravel Go (`v0.7.0`)-এ এই ৩টির জন্য আলাদা "strict mode" ফ্ল্যাগ লাগে না।
- DeshCourier-এর `Parcel` ও `Merchant` মডেলের উদাহরণে N+1, টাইপো ও ম্যাস-অ্যাসাইনমেন্ট বাগ কীভাবে আগেভাগেই ধরা পড়ে।

## সহজ তুলনা (৩টি Strict Mode চেক: PHP বনাম Rust বনাম Go)

| Eloquent Strict চেক | Laravel PHP (`shouldBeStrict()`) | Laravel Rust (`v0.7.0`) | Laravel Go (`v0.7.0`) |
| --- | --- | --- | --- |
| ১. লেজি লোডিং (N+1) আটকানো | অপ্ট-ইন রানটাইম এক্সেপশন | ডিজাইন থেকেই লেজি লোডিং নেই (`.with()` বাধ্যতামূলক) | ডিজাইন থেকেই লেজি লোডিং নেই (`With(...)` ও `model.Model` ট্র্যাকিং) |
| ২. অনুপস্থিত অ্যাট্রিবিউট পড়া (`$parcel->tracking_cod`) | অপ্ট-ইন রানটাইম এক্সেপশন | কম্পাইল এরর (স্ট্রাক্টে ওই ফিল্ড নেই) | কম্পাইল এরর (স্ট্রাক্টে ওই ফিল্ড নেই) |
| ৩. সাইলেন্টলি ডিসকার্ডেড ফিল্ড (`$fillable` মিস) | অপ্ট-ইন রানটাইম এক্সেপশন | `create!(Parcel { ... })` কম্পাইল টাইমেই প্রতিটি ফিল্ড যাচাই করে | স্ট্রাক্ট ফিল্ড সরাসরি অ্যাসাইন হয়, অজানা ফিল্ড কম্পাইল হয় না |

```mermaid
flowchart LR
    A["Developer writes typo or forgets eager load"] --> B{"Framework?"}
    B -->|"Laravel PHP (default)"| C["Silent N+1 or null in Production"]
    B -->|"Laravel PHP (shouldBeStrict)"| D["Runtime Exception when code path executes"]
    B -->|"Laravel Rust / Laravel Go"| E["Compile Error or Explicit Unloaded Relation Guard"]
```

## কোড উদাহরণ: DeshCourier পার্সেল ও মার্চেন্ট

Laravel PHP-তে `AppServiceProvider`-এ অপ্ট-ইন করতে হয়:

```php
// Laravel PHP (AppServiceProvider::boot)
Model::shouldBeStrict(! app()->isProduction());
```

Laravel Rust-এ রিলেশন লোড না করে অ্যাক্সেস করা বা ভুল ফিল্ড নাম লেখা সম্ভবই নয়:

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

## কখন ব্যবহার করবে, কখন করবে না

- **Laravel PHP প্রোজেক্টে:** সবসময় ডেভেলপমেন্ট ও টেস্টিং-এ `Model::shouldBeStrict()` চালু রাখো এবং প্রোডাকশনে `Model::handleLazyLoadingViolationUsing(...)` দিয়ে লগ করো।
- **Laravel Rust ও Go প্রোজেক্টে:** আলাদা স্ট্রিক্ট মোডের দরকার নেই; শুধু Go `v0.4.0+` মডেলে `model.Model` এমবেড করতে ভুলো না যেন লোড-স্টেট ট্র্যাকিং কাজ করে।

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!TIP]
> Laravel Go `v0.4.0+`-এ প্রতিটি মডেল স্ট্রাক্টে `model.Model` ভ্যালু হিসেবে এমবেড করলে ফ্রেমওয়ার্ক জানতে পারে কোন রিলেশন লোড হয়েছে আর কোনটি হয়নি, ফলে খালি স্লাইস আর আনলোডেড রিলেশনের বিভ্রান্তি দূর হয়।

## নিজে চেষ্টা করো (Mini Challenge)

তোমার একটি Laravel PHP প্রোজেক্টে `Model::shouldBeStrict()` চালু করে টেস্ট সুইট চালাও, আর দেখো কতগুলো লুকানো N+1 বা অজানা অ্যাট্রিবিউট বাগ বের হয়ে আসে।

## পরবর্তী ধাপ

- PHP, Go এবং Rust-এর CRUD বেঞ্চমার্ক পড়ো: [Laravel PHP বনাম Go বনাম Rust CRUD বেঞ্চমার্ক](/shared/laravel-php-vs-go-vs-rust-crud-benchmark)
- 1.0-এর আগে ১২টি গুরুত্বপূর্ণ বিষয় পড়ো: [Laravel Rust 1.0-এর আগে যে ১২টি বিষয় জানা দরকার](/shared/before-laravel-rust-1-0)

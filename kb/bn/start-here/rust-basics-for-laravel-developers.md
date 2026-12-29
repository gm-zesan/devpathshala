---
id: "rust-basics-for-laravel-developers"
slug: "rust-basics-for-laravel-developers"
locale: "bn"
translation_key: "rust-basics-for-laravel-developers"
title_bn: "Laravel ডেভেলপারদের জন্য Rust বেসিকস: শুধু যেটুকু দরকার"
title_en: "Rust Basics for Laravel Developers: Only What Laravel Rust Needs"
summary_bn: "সম্পূর্ণ Rust বই মুখস্থ না করেই Laravel Rust-এ কাজ করার জন্য ৬টি অপরিহার্য কনসেপ্ট (struct, Option, Result + ?, borrowing, enum + match, async/await) PHP-এর তুলনাসহ সহজ বাংলায় শেখো।"
content_type: "start-here"
track: "laravel-rust"
category: "language-basics"
tags: ["rust-basics", "ownership", "option", "result", "async", "php-to-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 9
prerequisites: ["getting-started-with-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - The Prelude"
    url: "https://laravel.com/rust/docs/prelude"
    kind: "official-docs"
  - label: "The Rust Book - Understanding Ownership"
    url: "https://doc.rust-lang.org/book/ch04-01-what-is-ownership.html"
    kind: "official-docs"
  - label: "The Rust Book - Enums and Pattern Matching"
    url: "https://doc.rust-lang.org/book/ch06-01-defining-an-enum.html"
    kind: "official-docs"
  - label: "The Rust Book - Recoverable Errors with Result"
    url: "https://doc.rust-lang.org/book/ch09-02-recoverable-errors-with-result.html"
    kind: "official-docs"
---

# Laravel ডেভেলপারদের জন্য Rust বেসিকস: শুধু যেটুকু দরকার

অনেক PHP ডেভেলপার Rust শুনলেই ভয় পান - lifetimes, unsafe, pointer math এসবের কথা ভেবে। সত্যি কথা হলো, **Laravel Rust-এ ৯০% ডেইলি অ্যাপ্লিকেশন কোড লিখতে তোমার মাত্র ৬টি Rust কনসেপ্ট জানলেই যথেষ্ট**। বাকি জটিল অংশগুলো ফ্রেমওয়ার্কের ভেতরে লুকানো থাকে।

এই গাইডে আমরা আমাদের **DeshCourier** পার্সেল ডেলিভারি অ্যাপের বাস্তব কোড দিয়ে সেই ৬টি কনসেপ্ট PHP-এর সাথে মিলিয়ে শিখব।

## কী শিখবে

- PHP ক্লাসের বদলে Rust `struct` ও `impl` কীভাবে কাজ করে এবং কেন ভেরিয়েবল ডিফল্টভাবে immutable
- `null`-এর বদলে `Option<T>` এবং Exception-এর বদলে `laravel::Result<T>` ও `?` অপারেটর ব্যবহার
- Ownership ও Borrowing (`&`, `&mut`) এর সহজ মেন্টাল মডেল, যাতে কম্পাইলারের সাথে যুদ্ধ না লাগে
- ডেটা-সহ `enum` + exhaustive `match` এবং নন-ব্লকিং `async` / `.await` দিয়ে ডেটাবেস কাজ করা

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কনসেপ্ট | Laravel PHP | Laravel Rust (v0.7.0) | কেন Rust এভাবে কাজ করে |
| --- | --- | --- | --- |
| ডেটা মডেল | `class Parcel { ... }` | `pub struct Parcel { ... }` + `impl` | ডেটা ও মেথড আলাদা থাকে, মেমোরি লেআউট ফিক্সড |
| অনুপস্থিত ভ্যালু | `?string` / `null` | `Option<String>` (`Some` / `None`) | রানটাইমে `Call to member on null` বাগ অসম্ভব |
| এরর হ্যান্ডলিং | `throw` / `try-catch` | `laravel::Result<T>` + `?` | এরর স্পষ্ট রিটার্ন ভ্যালু; ইগনোর করা যায় না |
| অবজেক্ট পাস করা | স্বয়ংক্রিয় রেফারেন্স | Ownership, `&parcel`, `&mut parcel` | গার্বেজ কালেক্টর ছাড়াই সেফ মেমোরি ম্যানেজমেন্ট |
| স্ট্যাটাস / স্টেট | Backed `enum` + `match` | ডেটা-সহ `enum` + exhaustive `match` | নতুন কেস যোগ করলে কম্পাইলার সব জায়গায় মনে করিয়ে দেয় |
| I/O ও ডেটাবেস | ব্লকিং কল | `async fn` + `.await` (Tokio) | একটা রিকোয়েস্ট DB-র অপেক্ষায় থাকলে অন্য রিকোয়েস্ট ব্লক হয় না |

```php
// Laravel PHP - COD চার্জ ও ডেলিভারি স্ট্যাটাস
function deliveryNote(?string $riderName, int $codAmount): string {
    $rider = $riderName ?? 'অ্যাসাইন হয়নি';
    return "রাইডার: {$rider}, COD: {$codAmount} টাকা";
}
```

```rust
// Laravel Rust - কোনো null নেই, Option<T> দিয়ে স্পষ্ট হ্যান্ডলিং
pub fn delivery_note(rider_name: Option<&str>, cod_amount: i64) -> String {
    let rider = rider_name.unwrap_or("অ্যাসাইন হয়নি");
    format!("রাইডার: {rider}, COD: {cod_amount} টাকা")
}
```

## Ownership ও Borrowing: ১ মিনিটে মেন্টাল মডেল

Rust-এ প্রতিটি ভ্যালুর **একজনই মালিক (owner)** থাকে। ফাংশনে ভ্যালু সরাসরি পাস করলে মালিকানা চলে যায় (**move**), আর `&` দিয়ে পাস করলে শুধু ধার দেওয়া হয় (**borrow**)।

```mermaid
flowchart TD
    OWN["let parcel = Parcel { ... } (Owner)"]
    OWN -->|"parcel পাস করলে (Move)"| MOVED["ফাংশন মালিক হয়ে যায় - আগের ভেরিয়েবল আর ব্যবহার করা যাবে না"]
    OWN -->|"&parcel পাস করলে (Immutable Borrow)"| READ["অনেক ফাংশন একসাথে শুধু পড়তে পারবে"]
    OWN -->|"&mut parcel পাস করলে (Mutable Borrow)"| WRITE["এক সময়ে একজনই এডিট করতে পারবে"]
```

## কখন ব্যবহার করবে, কখন করবে না (Rust টুলের মধ্যে)

| প্যাটার্ন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `&parcel` (Borrow) | হ্যান্ডলার বা হেল্পারে শুধু ডেটা পড়তে হলে (`route!`, লগিং, ফরম্যাটিং) | যখন ফাংশনটিকে ডেটাটির পূর্ণ মালিকানা রাখতে হবে |
| `.clone()` | ছোট স্ট্রিং বা কনফিগ ভ্যালু নিয়ে দ্রুত কাজ এগোতে হলে | বড় লুপের ভেতর হাজারো ডেটা অপ্রয়োজনে কপি করা |
| `?` অপারেটর | যেকোনো `Result` রিটার্ন করা হ্যান্ডলার বা সার্ভিসে | যেখানে এররটা কাস্টম fallback দিয়ে হ্যান্ডেল করতে চাও |
| `.unwrap()` | শুধু টেস্টে বা যেখানে ১০০% নিশ্চিত ভ্যালু আছে | প্রোডাকশন HTTP হ্যান্ডলারে (ক্র্যাশ/প্যানিক ঘটাবে!) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন: ৬টি মূল কনসেপ্ট

### ১. Struct ও Immutable-by-Default ভেরিয়েবল

PHP-তে ক্লাসের প্রপার্টি যেকোনো সময় বদলানো যায়। Rust-এ `let` মানে পরিবর্তন করা যাবে না; বদলাতে চাইলে স্পষ্ট করে `let mut` লিখতে হয়।

```rust
pub struct ParcelSummary {
    pub tracking_code: String,
    pub cod_amount_bdt: i64,
    pub weight_grams: u32,
}

impl ParcelSummary {
    pub fn delivery_fee(&self) -> i64 {
        if self.weight_grams <= 1000 { 60 } else { 100 }
    }
}
```

### ২. `Option<T>`: Rust-এ কোনো `null` নেই

ডেটাবেসের যে কলাম `NULL` হতে পারে (যেমন `delivered_at`), Rust-এ তার টাইপ `Option<Timestamp>`। `laravel::prelude::*` তোমাকে `or_abort(404)` এর মতো দারুণ হেল্পার দেয়:

```rust
use laravel::prelude::*;
use crate::models::Parcel;

pub async fn show_by_code(Params(code): Params<String>) -> laravel::Result<Json<Parcel>> {
    let parcel = Parcel::query()
        .filter(Parcel::tracking_code.eq(&code))
        .first()
        .await?
        .or_abort(404)?;

    Ok(Json(parcel))
}
```

### ৩. `laravel::Result<T>` এবং `?` অপারেটর

PHP-তে Exception ভেতরে ভেতরে ওপরে উঠে যায়, সিগনেচার দেখে বোঝা যায় না কী ফেল করতে পারে। Rust-এ ফেল হতে পারে এমন প্রতিটি ফাংশন `laravel::Result<T>` রিটার্ন করে। কল করার শেষে `?` বসালে এরর হলে ফাংশন সেখান থেকেই এরর রিটার্ন করে, আর ঠিক থাকলে ভেতরের ভ্যালু বের করে দেয়।

> [!TIP]
> `use laravel::prelude::*;` ইমপোর্ট করলে `Result`-এ `.context("পার্সেল লোড ব্যর্থ")` মেথড পাওয়া যায়, যা প্রোডাকশন লগে ডিবাগিং অনেক সহজ করে।

### ৪. Borrowing (`&` ও `&mut`) এবং Move

Laravel Rust-এ `route!(parcels::show, &parcel)?` বা `create!(Parcel { merchant: &merchant, ... })` এ `&` দেখলে ঘাবড়াবে না। এর মানে হলো: "এই ফাংশনটাকে শুধু রেফারেন্স দাও, যাতে পরের লাইনেও আমি `parcel` বা `merchant` ব্যবহার করতে পারি।"

আর `parcel.delete().await?;` খেয়াল করো - এখানে `&` নেই! কারণ `delete()` পার্সেলটির মালিকানা নিয়ে নেয় (consume করে), ফলে ডিলিট করার পর তুমি ভুলেও আর ওই `parcel` ভেরিয়েবল ব্যবহার করতে পারবে না। কম্পাইলারই আটকে দেবে!

### ৫. ডেটা-সহ `enum` এবং Exhaustive `match`

Rust-এর `enum` PHP-এর চেয়ে অনেক শক্তিশালী, কারণ প্রতিটি ভ্যারিয়েন্টের ভেতরে নিজস্ব ডেটা রাখা যায়।

```rust
pub enum CodState {
    Prepaid,
    PendingCollection { due_bdt: i64 },
    Collected { amount_bdt: i64, hub_code: String },
    Returned { reason: String },
}

pub fn cod_banner(state: &CodState) -> String {
    match state {
        CodState::Prepaid => "প্রিপেইড পার্সেল".to_owned(),
        CodState::PendingCollection { due_bdt } => format!("সংগ্রহ বাকি: {due_bdt} টাকা"),
        CodState::Collected { amount_bdt, hub_code } => {
            format!("{hub_code} হাবে {amount_bdt} টাকা জমা হয়েছে")
        }
        CodState::Returned { reason } => format!("রিটার্ন হয়েছে: {reason}"),
    }
}
```

মডেল কলামে সাধারণ স্ট্রিং-ভিত্তিক `enum` রাখতে চাইলে `prelude`-এর `#[derive(Enum)]` ব্যবহার করো।

### ৬. `async` ও `.await`

Laravel Rust-এ সব হ্যান্ডলার `pub async fn`। ডেটাবেস কোয়েরি, ক্যাশ, মেইল, কিউ - যেকোনো I/O অপারেশনের শেষে `.await` দিতে হয়।

```rust
pub async fn mark_picked_up(mut parcel: Parcel) -> laravel::Result<Redirect> {
    update!(parcel { status: ParcelStatus::PickedUp }).await?;
    Ok(redirect!(parcels::show, &parcel))
}
```

> [!NOTE]
> **কোন জিনিসগুলো এখনই না শিখলেও চলবে?** Lifetimes (`'a`), `unsafe` কোড, `Pin`/`Unpin`, আর কাস্টম procedural macro লেখা - এগুলো ছাড়াই তুমি পূর্ণাঙ্গ প্রোডাকশন Laravel Rust অ্যাপ তৈরি করতে পারবে।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **`error[E0382]: borrow of moved value: parcel`:**
   - **কারণ:** আগের লাইনে `parcel` সরাসরি পাস করে দিয়েছ (যেমন `log_parcel(parcel)`), ফলে মালিকানা চলে গেছে।
   - **সমাধান:** ফাংশনের প্যারামিটার `&Parcel` করো এবং `log_parcel(&parcel)` হিসেবে কল করো।

2. **`warning: unused implementer of Future that must be used`:**
   - **কারণ:** `update!(parcel { ... })` বা `Parcel::query().get()` এর শেষে `.await?` দিতে ভুলে গেছ। Rust-এ `.await` না করলে কোয়েরিটা রানই হয় না!
   - **সমাধান:** শেষে `.await?` যোগ করো।

3. **`error[E0308]: expected String, found &str`:**
   - **কারণ:** `"DHAKA-01"` হলো `&str`, কিন্তু স্ট্রাক্টের ফিল্ড চায় owned `String`।
   - **সমাধান:** `"DHAKA-01".to_owned()` লেখো। (তবে `create!` ও `update!` ম্যাক্রোতে `&str` সরাসরিই কাজ করে!)

## নিজে চেষ্টা করো

DeshCourier-এর জন্য একটি `DeliveryPriority` enum লেখো যাতে তিনটি ভ্যারিয়েন্ট থাকবে: `Standard`, `Express { surcharge_bdt: i64 }`, এবং `SameDay { cutoff_hour: u8, surcharge_bdt: i64 }`। এরপর একটি `total_charge(base_bdt: i64, priority: &DeliveryPriority) -> i64` ফাংশন লেখো যা `match` দিয়ে মোট চার্জ রিটার্ন করে।

<details>
<summary>সমাধানের হিন্ট দেখো</summary>

```rust
pub enum DeliveryPriority {
    Standard,
    Express { surcharge_bdt: i64 },
    SameDay { cutoff_hour: u8, surcharge_bdt: i64 },
}

pub fn total_charge(base_bdt: i64, priority: &DeliveryPriority) -> i64 {
    match priority {
        DeliveryPriority::Standard => base_bdt,
        DeliveryPriority::Express { surcharge_bdt } => base_bdt + surcharge_bdt,
        DeliveryPriority::SameDay { surcharge_bdt, .. } => base_bdt + surcharge_bdt,
    }
}
```

</details>

## পরবর্তী ধাপ

Rust-এর মূল ৬টি কনসেপ্ট পরিষ্কার হয়ে গেলে এবার চলো দেখি Laravel Rust-এ টাইপড রাউটিং কীভাবে কাজ করে: [Laravel ডেভেলপারদের জন্য রাউটিং](/content/guide/routing-for-laravel-developers.md)।

---
id: "rust-basics-for-laravel-developers"
slug: "rust-basics-for-laravel-developers"
locale: "en"
translation_key: "rust-basics-for-laravel-developers"
title_bn: "Laravel ডেভেলপারদের জন্য Rust বেসিকস: শুধু যেটুকু দরকার"
title_en: "Rust Basics for Laravel Developers: Only What Laravel Rust Needs"
summary_bn: "সম্পূর্ণ Rust বই মুখস্থ না করেই Laravel Rust-এ কাজ করার জন্য ৬টি অপরিহার্য কনসেপ্ট (struct, Option, Result + ?, borrowing, enum + match, async/await) PHP-এর তুলনাসহ সহজ বাংলায় শেখো।"
summary_en: "Learn the 6 essential Rust concepts (struct, Option, Result + ?, borrowing, enum + match, async/await) needed for Laravel Rust without memorizing the entire Rust book, explained with PHP comparisons."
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

# Rust Basics for Laravel Developers: Only What Laravel Rust Needs

Many PHP developers feel intimidated by Rust when they hear about lifetimes, unsafe code, or pointer math. The truth is, **you only need 6 Rust concepts to write 90% of your daily application code in Laravel Rust.** The more complex parts are abstracted away by the framework.

In this guide, we will use real code from our **DeshCourier** parcel delivery app to learn these 6 concepts by comparing them to PHP.

## What You Will Learn

- How Rust `struct` and `impl` work instead of PHP classes, and why variables are immutable by default.
- Using `Option<T>` instead of `null`, and `laravel::Result<T>` with the `?` operator instead of exceptions.
- A simple mental model for Ownership and Borrowing (`&`, `&mut`) so you don't fight the compiler.
- Using `enum` with data + exhaustive `match`, and non-blocking `async` / `.await` for database operations.

## Simple Comparison (Laravel PHP vs. Laravel Rust)

| Concept | Laravel PHP | Laravel Rust (v0.7.0) | Why Rust works this way |
| --- | --- | --- | --- |
| Data Model | `class Parcel { ... }` | `pub struct Parcel { ... }` + `impl` | Data and methods are separated; fixed memory layout |
| Missing Values | `?string` / `null` | `Option<String>` (`Some` / `None`) | Prevents "Call to member on null" runtime bugs |
| Error Handling | `throw` / `try-catch` | `laravel::Result<T>` + `?` | Errors are explicit return values; cannot be ignored |
| Passing Objects | Automatic reference | Ownership, `&parcel`, `&mut parcel` | Safe memory management without a garbage collector |
| Status / State | Backed `enum` + `match` | `enum` with data + exhaustive `match` | Compiler forces you to handle new cases everywhere |
| I/O & Database | Blocking calls | `async fn` + `.await` (Tokio) | One request waiting for the DB doesn't block others |

```php
// Laravel PHP - COD charges and delivery status
function deliveryNote(?string $riderName, int $codAmount): string {
    $rider = $riderName ?? 'অ্যাসাইন হয়নি';
    return "রাইডার: {$rider}, COD: {$codAmount} টাকা";
}
```

```rust
// Laravel Rust - No nulls, explicit handling with Option<T>
pub fn delivery_note(rider_name: Option<&str>, cod_amount: i64) -> String {
    let rider = rider_name.unwrap_or("অ্যাসাইন হয়নি");
    format!("রাইডার: {rider}, COD: {cod_amount} টাকা")
}
```

## Ownership and Borrowing: A 1-Minute Mental Model

In Rust, every value has exactly one **owner**. Passing a value directly to a function transfers ownership (**move**), while passing it with `&` only lends it (**borrow**).

```mermaid
flowchart TD
    OWN["let parcel = Parcel { ... } (Owner)"]
    OWN -->|"Passing parcel (Move)"| MOVED["Function takes ownership - variable can no longer be used"]
    OWN -->|"Passing &parcel (Immutable Borrow)"| READ["Multiple functions can read simultaneously"]
    OWN -->|"Passing &mut parcel (Mutable Borrow)"| WRITE["Only one function can edit at a time"]
```

## When to Use (and When to Avoid)

| Pattern | When to use | When to avoid |
| --- | --- | --- |
| `&parcel` (Borrow) | When handlers or helpers only need to read data (`route!`, logging, formatting) | When the function needs to take full ownership of the data |
| `.clone()` | For small strings or config values to keep moving quickly | Copying massive amounts of data inside loops |
| `?` operator | In any handler or service that returns a `Result` | Where you want to handle the error with a custom fallback |
| `.unwrap()` | Only in tests or where you are 100% sure the value exists | In production HTTP handlers (it will cause a panic/crash!) |

## Step-by-Step Implementation: The 6 Core Concepts

### 1. Structs and Immutable-by-Default Variables

In PHP, class properties can be changed at any time. In Rust, `let` means the variable is immutable; you must explicitly use `let mut` if you need to change it.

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

### 2. `Option<T>`: No `null` in Rust

Database columns that can be `NULL` (like `delivered_at`) are typed as `Option<Timestamp>` in Rust. `laravel::prelude::*` provides great helpers like `or_abort(404)`:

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

### 3. `laravel::Result<T>` and the `?` Operator

In PHP, exceptions bubble up silently, and signatures don't tell you what might fail. In Rust, every function that can fail returns `laravel::Result<T>`. Adding `?` at the end of a call returns the error immediately if it fails, or unwraps the value if it succeeds.

> [!TIP]
> Importing `use laravel::prelude::*;` gives you the `.context("Failed to load parcel")` method on `Result`, which makes debugging production logs much easier.

### 4. Borrowing (`&` and `&mut`) and Move

Don't panic when you see `route!(parcels::show, &parcel)?` or `create!(Parcel { merchant: &merchant, ... })`. It simply means: "Give this function a reference so I can still use `parcel` or `merchant` on the next line."

Notice `parcel.delete().await?;`, there is no `&`! This is because `delete()` consumes the parcel (takes ownership), so you cannot use that `parcel` variable again. The compiler will stop you!

### 5. `enum` with Data and Exhaustive `match`

Rust enums are much more powerful than PHP's because each variant can hold its own data.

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

If you want a simple string-based enum for a model column, use `#[derive(Enum)]` from the `prelude`.

### 6. `async` and `.await`

In Laravel Rust, all handlers are `pub async fn`. You must add `.await` to the end of any I/O operation, such as database queries, cache, mail, or queues.

```rust
pub async fn mark_picked_up(mut parcel: Parcel) -> laravel::Result<Redirect> {
    update!(parcel { status: ParcelStatus::PickedUp }).await?;
    Ok(redirect!(parcels::show, &parcel))
}
```

> [!NOTE]
> **What can you skip for now?** Lifetimes (`'a`), `unsafe` code, `Pin`/`Unpin`, and writing custom procedural macros, you can build full-featured production Laravel Rust apps without these.

## Production Gotchas and Debugging

1. **`error[E0382]: borrow of moved value: parcel`:**
   - **Reason:** You passed `parcel` directly in the previous line (e.g., `log_parcel(parcel)`), transferring ownership.
   - **Fix:** Change the function parameter to `&Parcel` and call it as `log_parcel(&parcel)`.

2. **`warning: unused implementer of Future that must be used`:**
   - **Reason:** You forgot to add `.await?` to `update!(parcel { ... })` or `Parcel::query().get()`. In Rust, the query doesn't run unless you `.await` it!
   - **Fix:** Add `.await?` at the end.

3. **`error[E0308]: expected String, found &str`:**
   - **Reason:** `"DHAKA-01"` is a `&str`, but the struct field expects an owned `String`.
   - **Fix:** Use `"DHAKA-01".to_owned()`. (Note: `create!` and `update!` macros handle `&str` automatically!)

## Try It Yourself

Write a `DeliveryPriority` enum for DeshCourier with three variants: `Standard`, `Express { surcharge_bdt: i64 }`, and `SameDay { cutoff_hour: u8, surcharge_bdt: i64 }`. Then, write a `total_charge(base_bdt: i64, priority: &DeliveryPriority) -> i64` function that returns the total charge using `match`.

<details>
<summary>View Solution Hint</summary>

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

## Next Steps

Once you are comfortable with these 6 core Rust concepts, let's look at how typed routing works in Laravel Rust: [Routing for Laravel Developers](/content/guide/routing-for-laravel-developers.md).

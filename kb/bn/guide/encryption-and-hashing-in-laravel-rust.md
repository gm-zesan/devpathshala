---
id: "encryption-and-hashing-in-laravel-rust"
slug: "encryption-and-hashing-in-laravel-rust"
locale: "bn"
translation_key: "encryption-and-hashing-in-laravel-rust"
title_bn: "Laravel Rust-এ এনক্রিপশন ও হ্যাশিং: Encrypted<T>, APP_PREVIOUS_KEYS ও laravel::hash"
title_en: "Encryption and Hashing in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::crypt, Encrypted<T> মডেল কলাম, APP_PREVIOUS_KEYS দিয়ে জিরো-ডাউনটাইম কী রোটেশন এবং laravel::hash দিয়ে পাসওয়ার্ড হ্যাশিং ও রিহ্যাশিং শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "authentication"
tags: ["encryption", "hashing", "security", "crypt", "bcrypt", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: ["typed-models-for-eloquent-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Encryption"
    url: "https://laravel.com/rust/docs/encryption"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Hashing"
    url: "https://laravel.com/rust/docs/hashing"
    kind: "official-docs"
---

## কী শিখবে

- `laravel key:generate` এবং `APP_PREVIOUS_KEYS` দিয়ে কোনো ইউজারকে লগআউট না করেই `APP_KEY` রোটেট করা।
- `crypt::encrypt_string`, `crypt::encrypt` এবং টাইপ-সেফ `Encrypted<T>` মডেল কলাম দিয়ে মার্চেন্ট API সিক্রেট ডাটাবেসে এনক্রিপ্ট রাখা।
- `laravel::hash` (`make`, `check`, `needs_rehash`) এবং `Password` / `PasswordHash` টাইপ দিয়ে নিরাপদ পাসওয়ার্ড ম্যানেজমেন্ট।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| স্ট্রিং এনক্রিপ্ট | `Crypt::encryptString($v)` | `crypt::encrypt_string(&v)?` |
| এনক্রিপ্টেড মডেল কলাম | `'casts' => ['token' => 'encrypted']` | `pub webhook_secret: Option<Encrypted<String>>` |
| কী রোটেশন | `APP_PREVIOUS_KEYS=...` | `APP_PREVIOUS_KEYS=...` (একই!) |
| পাসওয়ার্ড হ্যাশ | `Hash::make($pw)` | `hash::make(&form.password).await?` |
| পাসওয়ার্ড মিলানো | `Hash::check($pw, $hash)` | `hash::check(&form.password, &user.password).await` |
| রিহ্যাশ দরকার কিনা | `Hash::needsRehash($hash)` | `hash::needs_rehash(&user.password)` |

## এনক্রিপশন বনাম হ্যাশিং: কখন কোনটি?

```mermaid
flowchart LR
    A["সংবেদনশীল ডেটা"] --> B{"পরে আসল মান পড়তে হবে?"}
    B -->|"হ্যাঁ (Webhook Secret, OAuth Token)"| C["laravel::crypt / Encrypted#lt;T#gt; (দ্বিমুখী, APP_KEY)"]
    B -->|"না (User Password, API PIN)"| D["laravel::hash::make (একমুখী Bcrypt, PasswordHash)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `Encrypted<T>` মডেল ফিল্ড | মার্চেন্ট ওয়েবহুক সিক্রেট, OAuth টোকেন, 2FA সিক্রেট | যে কলামে SQL `WHERE` বা `ORDER BY` চালাতে হবে (এনক্রিপ্টেড সাইফারটেক্সট সার্চযোগ্য নয়) |
| `crypt::encrypt<T>` | কাস্টম Serde স্ট্রাক্ট (যেমন `social::Token`) এনক্রিপ্ট করে রাখতে | ইউজার পাসওয়ার্ড স্টোর করতে |
| `hash::make` + `needs_rehash` | পাসওয়ার্ড বা ওয়ান-টাইম সিক্রেট ভেরিফিকেশনে | যখন ডেটা ডিক্রিপ্ট করে থার্ড-পার্টি API-তে পাঠাতে হবে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `Encrypted<String>` মডেল কলাম দিয়ে ওয়েবহুক সিক্রেট সংরক্ষণ

```rust
use laravel::crypt::Encrypted;
use laravel::model::{model, update};
use laravel::prelude::*;

#[model]
pub struct Merchant {
    pub id: i64,
    pub name: String,
    #[serde(skip)]
    pub webhook_secret: Option<Encrypted<String>>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct SaveWebhookSecret {
    #[validate(required, min_length(16))]
    pub secret: String,
}

pub async fn store_secret(
    mut merchant: Merchant,
    Valid(form): Valid<SaveWebhookSecret>,
) -> laravel::Result<Redirect> {
    update!(merchant { webhook_secret: &form.secret }).await?;
    Ok(Redirect::back())
}
```

### ধাপ ২: জিরো-ডাউনটাইম `APP_KEY` রোটেশন

পুরনো `APP_KEY`-কে `APP_PREVIOUS_KEYS`-এ সরিয়ে নতুন কী বসালে Laravel নতুন ডেটা নতুন কী দিয়ে এনক্রিপ্ট করবে আর পুরনো কুকি বা ডাটাবেস রো পুরনো কী দিয়ে ডিক্রিপ্ট করতে পারবে:

```ini
APP_KEY="base64:J63qRTDLub5NuZvP+kb8YIorGS6qFYHKVo6u7179stY="
APP_PREVIOUS_KEYS="base64:2nLsGFGzyoae2ax3EF2Lyq/hH6QghBGLIq5uL+Gp8/w="
```

### ধাপ ৩: `laravel::hash` দিয়ে পাসওয়ার্ড হ্যাশ ও লগইনে অটো-রিহ্যাশ

```rust
use laravel::hash::{self, Password};
use laravel::model::update;

use crate::models::User;

pub async fn verify_and_upgrade_password(
    mut user: User,
    submitted: &Password,
) -> laravel::Result<bool> {
    if !hash::check(submitted, &user.password).await {
        return Ok(false);
    }

    if hash::needs_rehash(&user.password) {
        let upgraded = hash::make(submitted).await?;
        update!(user { password: upgraded }).await?;
    }

    Ok(true)
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`APP_KEY` ছাড়া রান করা:** `APP_KEY` সেট না থাকলে `crypt::encrypt` এবং সাইন্ড URL উভয়ই ফেইল করবে।
- **`BCRYPT_ROUNDS` খুব কম রাখা:** প্রোডাকশনে `BCRYPT_ROUNDS=12` (বা তার বেশি) রাখো; টেস্টে গতি বাড়াতে কম রাউন্ড ব্যবহার করা যায়।
- **ডিক্রিপশন ফেইল হ্যান্ডেল না করা:** যদি কখনো পুরনো কী সরিয়ে ফেলা হয়, `crypt::decrypt_string` `Err` দেবে। ইউজারকে 500 পেজ না দেখিয়ে `if let Ok(secret) = ...` দিয়ে পুনরায় কানেক্ট করার মেসেজ দাও।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর `Merchant` মডেলে `#[serde(skip)] pub bkash_credentials: Option<Encrypted<BkashCredentials>>` যোগ করো যেখানে `BkashCredentials` একটি `Serialize + Deserialize` স্ট্রাক্ট। একটি টেস্ট লিখে যাচাই করো যে ডাটাবেস থেকে পড়ার সময় আসল স্ট্রাক্ট ফেরত আসে কিন্তু raw SQL কলামে প্লেইনটেক্সট থাকে না।

## পরবর্তী ধাপ

- সাইন্ড URL, এনক্রিপ্টেড কুকি ও CSRF শিখতে পড়ো: [Laravel Rust-এ URL, কুকি ও CSRF](/laravel-rust/urls-cookies-and-csrf-in-laravel-rust)
- v0.5, v0.6 ও v0.7 আপগ্রেড গাইড পড়ো: [Laravel Rust 0.5 থেকে 0.7 আপগ্রেড গাইড](/laravel-rust/upgrading-laravel-rust-to-0-7)

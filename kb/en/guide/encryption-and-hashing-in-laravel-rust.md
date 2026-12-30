---
id: "encryption-and-hashing-in-laravel-rust"
slug: "encryption-and-hashing-in-laravel-rust"
locale: "en"
translation_key: "encryption-and-hashing-in-laravel-rust"
title_bn: "Laravel Rust-এ এনক্রিপশন ও হ্যাশিং: Encrypted<T>, APP_PREVIOUS_KEYS ও laravel::hash"
title_en: "Encryption and Hashing in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::crypt, Encrypted<T> মডেল কলাম, APP_PREVIOUS_KEYS দিয়ে জিরো-ডাউনটাইম কী রোটেশন এবং laravel::hash দিয়ে পাসওয়ার্ড হ্যাশিং ও রিহ্যাশিং শেখো।"
summary_en: "Learn laravel::crypt, Encrypted<T> model columns, zero-downtime APP_KEY rotation via APP_PREVIOUS_KEYS, and laravel::hash password hashing and rehashing in Laravel Rust (v0.7.0)."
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

## What You Will Learn

- Rotating `APP_KEY` with zero downtime using `laravel key:generate` and `APP_PREVIOUS_KEYS`.
- Encrypting strings, Serde structs, and database columns with `crypt::encrypt_string`, `crypt::encrypt`, and `Encrypted<T>`.
- Hashing, verifying, and transparently upgrading passwords with `laravel::hash` (`make`, `check`, `needs_rehash`).

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
|---|---|---|
| Encrypt string | `Crypt::encryptString($v)` | `crypt::encrypt_string(&v)?` |
| Encrypted model column | `'casts' => ['token' => 'encrypted']` | `pub webhook_secret: Option<Encrypted<String>>` |
| Key rotation | `APP_PREVIOUS_KEYS=...` | `APP_PREVIOUS_KEYS=...` (identical!) |
| Hash password | `Hash::make($pw)` | `hash::make(&form.password).await?` |
| Verify password | `Hash::check($pw, $hash)` | `hash::check(&form.password, &user.password).await` |
| Check rehash | `Hash::needsRehash($hash)` | `hash::needs_rehash(&user.password)` |

## Encryption vs Hashing: Which One?

```mermaid
flowchart LR
    A["Sensitive Data"] --> B{"Need to read original value later?"}
    B -->|"Yes (Webhook Secret, OAuth Token)"| C["laravel::crypt / Encrypted#lt;T#gt; (two-way, APP_KEY)"]
    B -->|"No (User Password, API PIN)"| D["laravel::hash::make (one-way Bcrypt, PasswordHash)"]
```

## When to Use Each Tool

| Tool | When to Use | When to Avoid |
|---|---|---|
| `Encrypted<T>` model field | Merchant webhook secrets, OAuth tokens, 2FA secrets | Columns you need to filter with SQL `WHERE` or `ORDER BY` |
| `crypt::encrypt<T>` | Encrypting custom Serde structs (such as `social::Token`) | Storing user passwords |
| `hash::make` + `needs_rehash` | Passwords and one-time secret verification | Secrets that must be decrypted and sent to an external API |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Storing Webhook Secrets with `Encrypted<String>`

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

### Step 2: Zero-Downtime `APP_KEY` Rotation

Move the retiring key into `APP_PREVIOUS_KEYS` so new writes encrypt with the new key while existing cookies and DB rows still decrypt:

```ini
APP_KEY="base64:J63qRTDLub5NuZvP+kb8YIorGS6qFYHKVo6u7179stY="
APP_PREVIOUS_KEYS="base64:2nLsGFGzyoae2ax3EF2Lyq/hH6QghBGLIq5uL+Gp8/w="
```

### Step 3: Password Hashing and Automatic Rehash on Login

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

## Production Gotchas & Debugging

- **Missing `APP_KEY`:** Both `crypt::encrypt` and signed URLs fail when `APP_KEY` is unset.
- **Weak `BCRYPT_ROUNDS`:** Keep `BCRYPT_ROUNDS=12` (or higher) in production; lower values belong only in test environments.
- **Unhandled decryption failures:** If a retired key is removed, handle `Err` gracefully with a reconnect prompt instead of returning a 500 error.

## Mini Challenge

Add `#[serde(skip)] pub bkash_credentials: Option<Encrypted<BkashCredentials>>` to DeshCourier's `Merchant` model where `BkashCredentials` derives `Serialize, Deserialize`. Write a test confirming the model decrypts cleanly while raw SQL stores ciphertext.

## Next Steps

- Learn signed URLs, encrypted cookies, and CSRF protection: [URLs, Cookies, and CSRF in Laravel Rust](/laravel-rust/urls-cookies-and-csrf-in-laravel-rust)
- Review the v0.5, v0.6, and v0.7 upgrade guide: [Upgrading Laravel Rust to 0.7](/laravel-rust/upgrading-laravel-rust-to-0-7)

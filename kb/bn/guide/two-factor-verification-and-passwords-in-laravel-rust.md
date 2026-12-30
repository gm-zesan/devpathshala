---
id: "two-factor-verification-and-passwords-in-laravel-rust"
slug: "two-factor-verification-and-passwords-in-laravel-rust"
locale: "bn"
translation_key: "two-factor-verification-and-passwords-in-laravel-rust"
title_bn: "Laravel Rust-এ 2FA, ইমেইল ভেরিফিকেশন ও পাসওয়ার্ড রিসেট: সম্পূর্ণ অ্যাকাউন্ট সিকিউরিটি"
title_en: "Two-Factor Authentication, Email Verification, and Password Resets in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ TOTP 2FA (QR কোড, রিকভারি কোড ও চ্যালেঞ্জ), MustVerifyEmail ও সাইন্ড ভেরিফিকেশন লিংক এবং Passwords<User> দিয়ে নিরাপদ পাসওয়ার্ড রিসেট শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "authentication"
tags: ["2fa", "totp", "email-verification", "password-reset", "security", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["authentication-in-laravel-rust", "sending-email-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Two-Factor Authentication"
    url: "https://laravel.com/rust/docs/two-factor-authentication"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Email Verification"
    url: "https://laravel.com/rust/docs/verification"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Resetting Passwords"
    url: "https://laravel.com/rust/docs/passwords"
    kind: "official-docs"
---

## কী শিখবে

- `Encrypted<TwoFactorCredentials>`, `TwoFactor<User>` ও `RequirePassword` মিডলওয়্যার দিয়ে TOTP 2FA (QR SVG, রিকভারি কোড ও লগইন চ্যালেঞ্জ) ইমপ্লিমেন্ট করা।
- `#[derive(MustVerifyEmail)]` ও থ্রটলড রিসেন্ড রাউট দিয়ে ইমেইল ভেরিফিকেশন চালু করা।
- `Passwords<User>` এবং `#[laravel::auth::page(reset_password)]` দিয়ে নিরাপদ পাসওয়ার্ড রিসেট ফ্লো ও রিসেটের পর 2FA-সচেতন লগইন করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| ফিচার | Laravel PHP (Fortify / Built-in) | Laravel Rust (v0.7.0 বিল্ট-ইন) |
|---|---|---|
| 2FA স্টোরেজ | আলাদা `two_factor_secret` ও `recovery_codes` কলাম | একটিই এনক্রিপ্টেড `Option<Encrypted<TwoFactorCredentials>>` কলাম |
| 2FA চ্যালেঞ্জ পেজ | Fortify ভিউ কলব্যাক | `#[laravel::auth::page(two_factor_challenge)]` |
| পাসওয়ার্ড কনফার্মেশন | `middleware('password.confirm')` | `.middleware(RequirePassword::default())` |
| ইমেইল ভেরিফিকেশন | `implements MustVerifyEmail` | `#[derive(Authenticatable, MustVerifyEmail)]` |
| পাসওয়ার্ড রিসেট | `Password::reset(...)` | `passwords.reset(&email, &token, &password).await?` |

## সম্পূর্ণ অ্যাকাউন্ট সিকিউরিটি ফ্লো

```mermaid
flowchart TD
    A["মার্চেন্ট সাইনআপ"] --> B["MustVerifyEmail: সাইন্ড ভেরিফিকেশন মেইল"]
    B --> C["ইমেইল ভেরিফায়েড -> COD পেআউট অ্যাক্সেস"]
    C --> D["Settings (RequirePassword) -> two_factor.enable()"]
    D --> E["QR SVG স্ক্যান -> two_factor.confirm(code)"]
    E --> F["পরবর্তী লগইন / পাসওয়ার্ড রিসেট"]
    F --> G["auth.login(&user).with_two_factor() -> 2FA Challenge"]
```

## কখন ব্যবহার করবে, কখন করবে না

| ফিচার | কখন বাধ্যতামূলক করবে | কখন ঐচ্ছিক রাখবে |
|---|---|---|
| TOTP 2FA | DeshCourier অ্যাডমিন, হাব অ্যাকাউন্ট্যান্ট ও COD ব্যাংক অ্যাকাউন্ট পরিবর্তনকারী মার্চেন্ট | সাধারণ পার্সেল রিসিভারদের জন্য |
| `MustVerifyEmail` | যেকোনো পেআউট, API টোকেন বা নোটিফিকেশন সেটিংস খোলার আগে | পাবলিক ট্র্যাকিং পেজে |
| `RequirePassword` | 2FA অন/অফ করা, রিকভারি কোড দেখা বা ব্যাংক অ্যাকাউন্ট বদলানোর আগে | সাধারণ প্রোফাইল নাম আপডেটে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: ইউজার মডেলে 2FA ও `MustVerifyEmail` যোগ করা

`two_factor` কলামটি `Option<Encrypted<TwoFactorCredentials>>` টাইপে রাখলে ডাটাবেসে সেভ হওয়ার সময় স্বয়ংক্রিয়ভাবে এনক্রিপ্ট হয় এবং `#[serde(skip)]` থাকায় কখনো JSON বা Inertia প্রপসে লিক হয় না:

```rust
use laravel::auth::{Authenticatable, MustVerifyEmail, RememberToken, TwoFactorCredentials};
use laravel::crypt::Encrypted;
use laravel::hash::PasswordHash;
use laravel::model::model;
use laravel::time::Timestamp;

#[model]
#[derive(Authenticatable, MustVerifyEmail)]
pub struct User {
    pub id: i64,
    pub name: String,
    pub email: String,
    pub email_verified_at: Option<Timestamp>,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    #[serde(skip)]
    pub two_factor: Option<Encrypted<TwoFactorCredentials>>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
```

### ধাপ ২: 2FA চ্যালেঞ্জ ও সেটিংস ম্যানেজমেন্ট

লগইনের সময় 2FA চ্যালেঞ্জ হ্যান্ডলারে `#[laravel::auth::page(two_factor_challenge)]` অ্যাট্রিবিউট দাও, আর সেটিংস রাউটগুলো `RequirePassword::default()` মিডলওয়্যার দিয়ে ঘিরে রাখো:

```rust
use laravel::auth::TwoFactor;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::{auth, dashboard};
use crate::models::User;

#[laravel::auth::page(two_factor_challenge)]
pub async fn show_challenge(two_factor: TwoFactor<User>) -> laravel::Result<Response> {
    if two_factor.challenged_user().await?.is_none() {
        return Ok(redirect!(auth::show_login).into_response());
    }

    Ok(inertia::render("Auth/TwoFactorChallenge", props! {}).into_response())
}

#[laravel::input]
#[validate(anyone)]
pub struct TwoFactorCode {
    #[validate(required)]
    pub code: Password,
}

pub async fn challenge(
    two_factor: TwoFactor<User>,
    form: Valid<TwoFactorCode>,
) -> laravel::Result<Redirect> {
    two_factor.challenge(&form.code).await?;
    Ok(Redirect::intended(dashboard::show, ()))
}

pub async fn show_settings(two_factor: TwoFactor<User>) -> laravel::Result<Page> {
    let setup = match two_factor.pending()? {
        Some(pending) => Some(json!({
            "qrCode": pending.qr_code_svg()?,
            "secret": pending.secret(),
        })),
        None => None,
    };

    Ok(inertia::render("Settings/TwoFactor", props! { "setup" => setup }))
}
```

### ধাপ ৩: পাসওয়ার্ড রিসেট ও রিসেটের পর 2FA-সচেতন লগইন

পাসওয়ার্ড রিসেট হ্যান্ডলারে `passwords.validate(&email, &token)` দিয়ে ফর্ম দেখানোর আগেই টোকেনের মেয়াদ চেক করে নাও, আর রিসেটের পর সরাসরি লগইন করালে অবশ্যই `.with_two_factor()` চেইন করো যাতে পাসওয়ার্ড রিসেট করে কেউ 2FA বাইপাস করতে না পারে:

```rust
use laravel::auth::{Auth, Passwords};
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::http::handlers::dashboard;
use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct ResetPasswordInput {
    #[validate(required)]
    pub token: String,
    #[transform(lowercase)]
    #[validate(required, email)]
    pub email: String,
    #[validate(required, password, confirmed)]
    pub password: Password,
}

#[laravel::query]
pub struct ResetLinkQuery {
    #[default]
    pub email: String,
}

#[laravel::auth::page(reset_password)]
pub async fn show_reset_password(
    passwords: Passwords<User>,
    Params(token): Params<String>,
    Query(ResetLinkQuery { email }): Query<ResetLinkQuery>,
) -> laravel::Result<Page> {
    if passwords.validate(&email, &token).await?.is_none() {
        return Ok(inertia::render("Auth/ResetLinkExpired", props! {}));
    }

    Ok(inertia::render(
        "Auth/ResetPassword",
        props! { "token" => token, "email" => email },
    ))
}

pub async fn reset_password(
    passwords: Passwords<User>,
    auth: Auth<User>,
    Valid(form): Valid<ResetPasswordInput>,
) -> laravel::Result<Redirect> {
    let user = passwords.reset(&form.email, &form.token, &form.password).await?;
    auth.login(&user).with_two_factor().await?;

    Ok(redirect!(dashboard::show))
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **পাসওয়ার্ড রিসেটের পর `.with_two_factor()` ভুলে যাওয়া:** শুধু `auth.login(&user).await?` কল করলে 2FA চালু থাকা অ্যাকাউন্টেও পাসওয়ার্ড রিসেট করে সরাসরি ঢোকা যাবে। সবসময় `.with_two_factor()` ব্যবহার করো।
- **ভেরিফিকেশন রিসেন্ডে থ্রটল না দেওয়া:** `POST /verify-email` রাউটে `Throttle::per_minute(6)` না দিলে অ্যাটাকার তোমার মেইল কোটা শেষ করে দিতে পারে।
- **`#[serde(skip)]` বাদ পড়া:** `two_factor` বা `password` ফিল্ডে `#[serde(skip)]` না থাকলে Inertia প্রপস বা API JSON-এ সিক্রেট ডেটা চলে যেতে পারে।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর `/verify-email` রিসেন্ড রাউটে `Throttle::per_minute(6).bucket("verification-resend")` বসাও এবং একটি `#[laravel::test]` লিখে প্রমাণ করো যে আনভেরিফায়েড মার্চেন্ট COD পেআউট রাউটে গেলে ভেরিফিকেশন নোটিস পেজে রিডাইরেক্ট হয়।

## পরবর্তী ধাপ

- `Encrypted<T>`, `APP_KEY` রোটেশন ও `hash::make` গভীরভাবে জানতে পড়ো: [Laravel Rust-এ এনক্রিপশন ও হ্যাশিং](/laravel-rust/encryption-and-hashing-in-laravel-rust)
- সাইন্ড URL ও CSRF সুরক্ষা শিখতে পড়ো: [Laravel Rust-এ URL, কুকি ও CSRF](/laravel-rust/urls-cookies-and-csrf-in-laravel-rust)

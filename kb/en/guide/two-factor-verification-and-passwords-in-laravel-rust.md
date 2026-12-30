---
id: "two-factor-verification-and-passwords-in-laravel-rust"
slug: "two-factor-verification-and-passwords-in-laravel-rust"
locale: "en"
translation_key: "two-factor-verification-and-passwords-in-laravel-rust"
title_bn: "Laravel Rust-এ 2FA, ইমেইল ভেরিফিকেশন ও পাসওয়ার্ড রিসেট: সম্পূর্ণ অ্যাকাউন্ট সিকিউরিটি"
title_en: "Two-Factor Authentication, Email Verification, and Password Resets in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ TOTP 2FA (QR কোড, রিকভারি কোড ও চ্যালেঞ্জ), MustVerifyEmail ও সাইন্ড ভেরিফিকেশন লিংক এবং Passwords<User> দিয়ে নিরাপদ পাসওয়ার্ড রিসেট শেখো।"
summary_en: "Implement TOTP 2FA (QR SVG, recovery codes, login challenge), MustVerifyEmail signed verification links, and Passwords<User> reset flows in Laravel Rust (v0.7.0)."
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

## What You Will Learn

- Implementing TOTP 2FA (QR SVG, recovery codes, and login challenge) with `Encrypted<TwoFactorCredentials>`, `TwoFactor<User>`, and `RequirePassword`.
- Enabling email verification with `#[derive(MustVerifyEmail)]` and throttled resend endpoints.
- Building password reset flows with `Passwords<User>`, `#[laravel::auth::page(reset_password)]`, and 2FA-aware login after reset.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Feature | Laravel PHP (Fortify / Built-in) | Laravel Rust (v0.7.0 Built-in) |
|---|---|---|
| 2FA storage | Separate `two_factor_secret` and `recovery_codes` columns | Single encrypted `Option<Encrypted<TwoFactorCredentials>>` column |
| 2FA challenge page | Fortify view callback | `#[laravel::auth::page(two_factor_challenge)]` |
| Password confirmation | `middleware('password.confirm')` | `.middleware(RequirePassword::default())` |
| Email verification | `implements MustVerifyEmail` | `#[derive(Authenticatable, MustVerifyEmail)]` |
| Password reset | `Password::reset(...)` | `passwords.reset(&email, &token, &password).await?` |

## Complete Account Security Flow

```mermaid
flowchart TD
    A["Merchant Signup"] --> B["MustVerifyEmail: signed verification email"]
    B --> C["Email verified -> unlock COD payouts"]
    C --> D["Settings (RequirePassword) -> two_factor.enable()"]
    D --> E["Scan QR SVG -> two_factor.confirm(code)"]
    E --> F["Next login or password reset"]
    F --> G["auth.login(&user).with_two_factor() -> 2FA Challenge"]
```

## When to Require Each Control

| Feature | Make Mandatory For | Keep Optional For |
|---|---|---|
| TOTP 2FA | DeshCourier admins, hub accountants, merchants editing COD bank accounts | Public parcel recipients |
| `MustVerifyEmail` | Unlocking COD payouts, API tokens, and notification settings | Public parcel tracking pages |
| `RequirePassword` | Enabling/disabling 2FA, viewing recovery codes, changing payout bank details | Updating a display name |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Add 2FA and `MustVerifyEmail` to the User Model

Wrapping `TwoFactorCredentials` in `Encrypted<T>` encrypts secrets transparently at rest, while `#[serde(skip)]` keeps them out of Inertia props and JSON responses:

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

### Step 2: 2FA Challenge and Settings Management

Mark the challenge page with `#[laravel::auth::page(two_factor_challenge)]` and protect management routes with `RequirePassword::default()`:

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

### Step 3: Password Reset with 2FA-Aware Login

Validate the token before rendering the reset form, and chain `.with_two_factor()` if you log the user in immediately after resetting so 2FA cannot be bypassed:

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

## Production Gotchas & Debugging

- **Omitting `.with_two_factor()` after password reset:** Plain `auth.login(&user).await?` bypasses 2FA completely. Always chain `.with_two_factor()`.
- **Unthrottled verification resends:** Attach `Throttle::per_minute(6)` to `POST /verify-email` to protect your email quota.
- **Forgetting `#[serde(skip)]`:** Always skip serialization on `password` and `two_factor` model fields.

## Mini Challenge

Add `Throttle::per_minute(6).bucket("verification-resend")` to DeshCourier's `/verify-email` resend route and write a `#[laravel::test]` confirming that an unverified merchant is redirected to the verification notice when accessing COD payout routes.

## Next Steps

- Deep dive into `Encrypted<T>`, `APP_KEY` rotation, and `hash::make`: [Encryption and Hashing in Laravel Rust](/laravel-rust/encryption-and-hashing-in-laravel-rust)
- Learn signed URLs, cookies, and CSRF protection: [URLs, Cookies, and CSRF in Laravel Rust](/laravel-rust/urls-cookies-and-csrf-in-laravel-rust)

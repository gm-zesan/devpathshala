---
id: "authentication-in-laravel-rust"
slug: "authentication-in-laravel-rust"
locale: "en"
translation_key: "authentication-in-laravel-rust"
title_bn: "Laravel Rust-এ অথেনটিকেশন: সেশন লগইন, অটো থ্রটলিং, Authenticated<T> ও Personal Access Tokens"
title_en: "Authentication in Laravel Rust for Laravel Developers"
summary_bn: "Laravel Rust (v0.7.0)-এ #[derive(Authenticatable)], PasswordHash, Auth<User>, v0.6.0-এর বিল্ট-ইন লগইন থ্রটলিং, Authenticated<User>, নিরাপদ লগআউট এবং PersonalAccessToken ও token_can স্কোপ শেখো।"
summary_en: "Learn how to implement secure authentication in Laravel Rust (v0.7.0) using #[derive(Authenticatable)], PasswordHash, and Auth<User>. This guide covers built-in login throttling, the Authenticated<User> extractor, secure logout, and API authentication with Personal Access Tokens and token_can scopes."
content_type: "guide"
track: "laravel-rust"
category: "authentication"
tags: ["authentication", "sessions", "api-tokens", "security", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 10
prerequisites: ["routing-for-laravel-developers", "validation-and-form-requests-in-laravel-rust", "middleware-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Authentication"
    url: "https://laravel.com/rust/docs/authentication"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - API Authentication"
    url: "https://laravel.com/rust/docs/api-authentication"
    kind: "official-docs"
  - label: "Laravel Rust Official Upgrade Guide (v0.4.0 - v0.7.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Authentication in Laravel Rust: Session Login, Auto Throttling, Authenticated<T>, and Personal Access Tokens

A small mistake in authentication code (like leaking password hashes in JSON, case-sensitive email duplicates, or stale remember-me cookies after logout) can lead to major security vulnerabilities.

Laravel Rust (`v0.7.0`) provides built-in, type-safe support for session guards, password hashing (`Password` and `PasswordHash`), automatic login throttling (v0.6.0+), and first-party `PersonalAccessToken` support similar to Laravel Sanctum.

## What You Will Learn

- Creating secure User models with `#[derive(Authenticatable)]`, `PasswordHash`, and `RememberToken`.
- Normalizing emails with `#[transform(lowercase)]`, using `auth.attempt(...)`, and `Redirect::intended`.
- Default login throttling (5 attempts/min) and custom `.throttle(Limit::per_minute(3))` in v0.6.0+.
- Using the `Authenticate` middleware, `Authenticated<User>`, and `Option<Authenticated<User>>` extractors.
- Secure logout across all devices using `auth.logout().await?` and Inertia's `clear_history()`.
- API authentication for ERP/Mobile using `PersonalAccessToken::create` and `user.token_can("parcels:create")`.

## Quick Comparison (Laravel PHP vs. Laravel Rust)

| Feature | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| User Model | `extends Authenticatable` + `$hidden` | `#[model] #[derive(Authenticatable)]` + `#[serde(skip)]` |
| Login Attempt | `Auth::attempt($creds, $remember)` | `auth.attempt(&email, &password).remember(remember).await?` |
| Brute-force Protection | Manual `RateLimiter` | Automatic 5/min (or `.throttle(...)`) since v0.6.0 |
| Authenticated User | `$request->user()` (nullable) | `Authenticated(user): Authenticated<User>` (guaranteed) |
| Route Protection | `->middleware('auth')` | `.middleware(Authenticate)` |
| Logout | `Auth::logout()` + manual session/CSRF | `auth.logout().await?` (clears session, CSRF, and remember-me) |
| API Tokens | Sanctum `$user->createToken('erp')` | `PersonalAccessToken::create(&user, "erp").await?` |
| Token Scope Check | `$user->tokenCan('parcels:create')` | `user.token_can("parcels:create")` (always `true` for sessions) |

```php
// Laravel PHP - LoginController.php
public function store(LoginRequest $request): RedirectResponse
{
    if (! Auth::attempt($request->only('email', 'password'), $request->boolean('remember'))) {
        throw ValidationException::withMessages(['email' => __('auth.failed')]);
    }

    $request->session()->regenerate();
    return redirect()->intended(route('dashboard'));
}
```

```rust
// Laravel Rust (v0.7.0) - src/http/handlers/auth.rs
use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::prelude::*;
use laravel::rate_limit::Limit;

use crate::http::handlers::dashboard;
use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct Login {
    #[transform(lowercase)]
    #[validate(required, email)]
    pub email: String,
    #[validate(required)]
    pub password: Password,
    #[serde(default)]
    pub remember: bool,
}

pub async fn login(auth: Auth<User>, Valid(form): Valid<Login>) -> laravel::Result<Redirect> {
    auth.attempt(&form.email, &form.password)
        .remember(form.remember)
        .throttle(Limit::per_minute(5))
        .await?;

    Ok(Redirect::intended(dashboard::show, ()))
}
```

## Session vs. API Token Authentication Lifecycle

```mermaid
flowchart TD
    Req["Incoming Request"] --> Type{"Route Type"}
    Type -->|Web / Inertia| Sess["Session Cookie + CSRF"]
    Type -->|API / Mobile| Tok["Bearer PersonalAccessToken"]
    Sess --> Guard1["Authenticate Middleware /<br/>Authenticated<User>"]
    Tok --> Guard2["Token Guard +<br/>user.token_can('parcels:create')"]
    Guard1 -->|Guest| Redir["302 Redirect to Login<br/>(saves intended URL)"]
    Guard2 -->|Invalid / Missing| Unauth["401 Unauthorized JSON"]
    Guard1 -->|Valid| Handler["Handler + Policy Check"]
    Guard2 -->|Valid| Handler
```

## When to Use Which Mechanism

| Mechanism | When to Use | When to Avoid |
| --- | --- | --- |
| Session Auth (`Auth<User>`) | DeshCourier web dashboard, Inertia apps, and same-site SPAs. | Mobile apps or third-party ERP/webhook integrations. |
| `PersonalAccessToken` | API calls from merchant e-commerce stores or mobile rider apps. | Standard browser dashboards (HttpOnly session cookies are more secure there). |
| `Authenticated<User>` | Handlers where a logged-in user is strictly required. | Mixed public/private pages (use `Option<Authenticated<User>>` instead). |

## Step-by-Step Implementation

### 1. User Model and `Authenticatable` Derivation

In `src/models/user.rs`, use `PasswordHash`, `RememberToken`, and `#[serde(skip)]` to ensure password hashes are never serialized into JSON:

```rust
use laravel::auth::{Authenticatable, RememberToken};
use laravel::hash::PasswordHash;
use laravel::model::model;
use laravel::time::Timestamp;

#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: u64,
    pub name: String,
    pub email: String,
    pub email_verified_at: Option<Timestamp>,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
}
```

### 2. Login, Auto Throttling, and Email Normalization

`auth.attempt(&form.email, &form.password)` finds the user, verifies the password, and regenerates the session upon login. **Starting from v0.6.0**, `attempt` and `validate` allow **5 attempts** per minute per login + client network (IPv4 or IPv6 `/64`) by default. If the limit is exceeded, the client receives a `429 Too Many Requests` JSON response.

> [!TIP]
> Always use `#[transform(lowercase)]` on the `email` field for both sign-up and login forms. Since PostgreSQL and SQLite are case-sensitive, an account created with `Zesan@deshcourier.bd` will fail to log in if the user types `zesan@deshcourier.bd` without this transformation.

### 3. Route Protection and User Extractors

```rust
// src/routes/web.rs
use laravel::auth::Authenticate;
use laravel::prelude::*;

use crate::http::handlers::{dashboard, parcels};

pub fn routes(route: &mut Router) {
    route.middleware(Authenticate).group(|route| {
        route.get("/dashboard", dashboard::show);
        route.get("/parcels", parcels::index);
    });
}
```

By using `Authenticated(user): Authenticated<User>` in your handler, you guarantee that guests cannot access it. Web requests will redirect to the login page (saving the `intended` URL), while JSON requests will receive a `401`. For pages accessible to both guests and users, use `Option<Authenticated<User>>`.

### 4. Secure Logout Across All Devices

```rust
use laravel::auth::Auth;
use laravel::inertia::Inertia;
use laravel::prelude::*;

use crate::models::User;

pub async fn logout(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;

    // Clear browser history in Inertia apps to hide private pages on Back button
    inertia.clear_history();

    Ok(Redirect::to("/"))
}
```

A single call to `auth.logout().await?` clears the session, regenerates the session ID and CSRF token, and invalidates remember-me cookies across all the user's devices.

### 5. `PersonalAccessToken` and Scopes for Merchant ERP Integration

**DeshCourier** merchants can generate API tokens from their account settings to automate parcel booking from WooCommerce or custom stores:

```rust
use laravel::auth::{Authenticated, PersonalAccessToken};
use laravel::inertia;
use laravel::prelude::*;

use crate::models::User;

#[laravel::input]
#[validate(authenticated)]
pub struct CreateApiToken {
    #[validate(required, max_length(100))]
    pub name: String,
}

pub async fn store_token(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<CreateApiToken>,
) -> laravel::Result<Redirect> {
    let token = PersonalAccessToken::create(&user, &form.name).await?;

    // The plain-text token can only be shown once
    inertia::flash("plain_text_token", token.plain_text())?;

    Ok(Redirect::back())
}
```

Use `user.token_can("parcels:create")` in API handlers or policies to verify scopes. Interestingly, `user.token_can(...)` always returns `true` for requests coming from browser sessions, allowing the same policy to work for both the Web UI and the API.

> [!NOTE]
> **v0.4.0 and v0.6.0 Breaking and Behavioral Changes (Verified v0.7.0):**
> 1. **v0.6.0:** Login throttling (5/min) is now built into `attempt` and `validate`. Remove any manual `rate_limit::attempt` code.
> 2. **v0.6.0:** `#[derive(Authenticatable)]` now adds the `token_can` method and reserves the `two_factor` field on the User model. Rename existing methods/fields if they conflict.
> 3. **v0.4.0:** In custom guards, `RequestGuard::user` now takes `&mut Request` instead of `&Request` to allow storing token scopes in `request.extensions_mut()`.

## Production Gotchas and Debugging

1. **Relying only on `token_can` without Policies:** `token_can("parcels:delete")` only confirms the token has that scope; you must still use a `#[policy]` to check if the user actually owns that specific parcel.
2. **Not saving the plain-text token:** `PersonalAccessToken::create` saves a hash in the database. Once you flash `token.plain_text()`, it cannot be recovered again.
3. **Back button after Inertia logout:** If you don't call `inertia.clear_history()`, the cached state of the dashboard might still be visible when the back button is pressed on a shared computer.

> [!WARNING]
> The `Password` input type prevents plain-text leaks in logs or debug outputs. Always use `laravel::hash::Password` instead of `String` in your login and registration structs.

## Try It Yourself

Write a login handler for the **DeshCourier** Rider Portal that:
1. Validates and lowercases the email.
2. Sets a login limit of **3 attempts** per minute (`Limit::per_minute(3)`).
3. Returns `Redirect::intended(rider_dashboard::show, ())` upon successful login.

**Hint:** Use `#[transform(lowercase)]` and the `Password` field in your `Login` struct, and call `auth.attempt(&form.email, &form.password).throttle(Limit::per_minute(3)).await?` in the handler.

## Next Steps

To learn how to confidently test your authentication, validation, middleware, and relationships, read: [Testing in Laravel Rust](/laravel-rust/testing-in-laravel-rust).

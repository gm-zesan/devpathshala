---
id: "api-authentication-and-social-login-in-laravel-rust"
slug: "api-authentication-and-social-login-in-laravel-rust"
locale: "en"
translation_key: "api-authentication-and-social-login-in-laravel-rust"
title_bn: "Laravel Rust-এ API অথেনটিকেশন ও সোশ্যাল লগইন: PersonalAccessToken, RequireScopes ও OAuth"
title_en: "API Authentication and Social Login in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ PersonalAccessToken, টোকেন স্কোপ (RequireScopes), মেয়াদ, রিভোকেশন এবং Google/GitHub/Microsoft OAuth সোশ্যাল লগইন ও অ্যাকাউন্ট লিংকিং শেখো।"
summary_en: "Learn PersonalAccessToken, RequireScopes middleware, expiration, revocation, and built-in Google/GitHub/Microsoft OAuth social login in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "authentication"
tags: ["api-auth", "tokens", "scopes", "oauth", "social-login", "security", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["authentication-in-laravel-rust", "authorization-and-policies-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - API Authentication"
    url: "https://laravel.com/rust/docs/api-authentication"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Social Login"
    url: "https://laravel.com/rust/docs/social-login"
    kind: "official-docs"
---

## What You Will Learn

- Configuring Sanctum-style Personal Access Tokens with `auth.tokens().prefix("dc_")` and `laravel::auth::tokens_table!()`.
- Issuing scoped, expiring tokens with `PersonalAccessToken::create`, enforcing them with `RequireScopes::all/any`, and checking `user.token_can()`.
- Implementing built-in Google, GitHub, and Microsoft OAuth login via `laravel::auth::social` with safe account linking.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP (Sanctum + Socialite) | Laravel Rust (v0.7.0 Built-in) |
|---|---|---|
| Create token | `$user->createToken('erp', ['parcels:read'])->plainTextToken` | `PersonalAccessToken::create(&user, "erp").scopes(["parcels:read"]).await?` |
| Scope middleware | `middleware('abilities:parcels:read')` | `.middleware(RequireScopes::all(["parcels:read"]))` |
| Policy scope check | `$user->tokenCan('parcels:update')` | `user.token_can("parcels:update")` |
| OAuth redirect | `Socialite::driver('google')->redirect()` | `social::redirect(Provider::GOOGLE)` |
| OAuth user | `Socialite::driver('google')->user()` | `social::user(provider).await?` |

## Token & OAuth Authentication Flow

```mermaid
flowchart TD
    A["Client Request"] --> B{"Which flow?"}
    B -->|"Bearer Token (Merchant ERP)"| C["Authenticate + RequireScopes"]
    C --> D["Match SHA-256 hash and load User"]
    D --> E["Handler: user.token_can()"]
    B -->|"OAuth (Google/GitHub/Microsoft)"| F["GET /auth/{provider}/redirect"]
    F --> G["Provider Consent -> /callback"]
    G --> H["social::user(provider) -> link/login via verified_email()"]
```

## When to Use Each Approach

| Method | When to Use | When to Avoid |
|---|---|---|
| `PersonalAccessToken` | Merchant ERP integrations, rider mobile apps, CLI tools | First-party browser Inertia SPAs (session cookies are safer) |
| `RequireScopes::all/any` | Separating read-only tracking keys from full parcel-booking keys | Session-based web routes |
| `laravel::auth::social` | Frictionless signup and enterprise Google/Microsoft SSO | Auto-merging accounts on unverified provider emails |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Configure and Issue Personal Access Tokens

Set a recognizable token prefix in `src/app.rs` (for secret scanning) and create the migration with `laravel::auth::tokens_table!()`:

```rust
// src/app.rs
use laravel::Application;
use laravel::foundation::ApplicationBuilder;
use laravel::model;

use crate::models::User;

pub fn configure() -> ApplicationBuilder {
    Application::configure().with_auth(|auth, _| {
        auth.session::<model::Users<User>>();
        auth.tokens().prefix("dc_");
    })
}
```

Flash `token.plain_text()` once when the merchant creates a key, since only its hash is stored in the database:

```rust
use laravel::auth::PersonalAccessToken;
use laravel::inertia;
use laravel::prelude::*;

use crate::models::User;

#[laravel::input]
#[validate(authenticated)]
pub struct CreateMerchantToken {
    #[validate(required, max_length(255))]
    pub name: String,
    #[validate(
        min_items(1),
        distinct,
        each(one_of(["parcels:read", "parcels:create", "webhooks:manage"])),
    )]
    pub scopes: Vec<String>,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    form: Valid<CreateMerchantToken>,
) -> laravel::Result<Redirect> {
    let token = PersonalAccessToken::create(&user, &form.name)
        .scopes(&form.scopes)
        .expires_in(90.days())
        .await?;

    inertia::flash("plain_text_token", token.plain_text())?;
    Ok(Redirect::back())
}
```

### Step 2: Enforcing Scopes with `RequireScopes`

```rust
use laravel::auth::{Authenticate, RequireScopes};
use laravel::routing::Router;

use crate::http::handlers::api_parcels;

pub fn routes(route: &mut Router) {
    route.prefix("/api/v1").middleware(Authenticate).group(|route| {
        route
            .get("/parcels", api_parcels::index)
            .middleware(RequireScopes::all(["parcels:read"]));

        route
            .post("/parcels", api_parcels::store)
            .middleware(RequireScopes::any(["parcels:create", "parcels:admin"]));
    });
}
```

### Step 3: Google / GitHub / Microsoft Social Login

`Params<Provider>` validates the provider slug at routing time. Always match existing accounts via `profile.verified_email()` to prevent account takeover:

```rust
use laravel::auth::Auth;
use laravel::auth::social::{self, Provider};
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::http::handlers::{dashboard, login};
use crate::models::User;

pub async fn redirect(Params(provider): Params<Provider>) -> laravel::Result<Redirect> {
    social::redirect(provider)
}

pub async fn callback(
    Params(provider): Params<Provider>,
    auth: Auth<User>,
) -> laravel::Result<Redirect> {
    let profile = social::user(provider).await?;

    let linked = User::first_where(
        User::provider.eq(&profile.provider) & User::provider_id.eq(&profile.id),
    )
    .await?;

    let user = if let Some(existing) = linked {
        existing
    } else {
        let Some(email) = profile.verified_email().map(str::to_lowercase) else {
            return Ok(redirect!(login::show).with("status", "Verified email required."));
        };

        if let Some(mut existing) = User::first_where(User::email.eq(&email)).await? {
            if existing.provider.is_none() {
                update!(existing { provider: &profile.provider, provider_id: &profile.id }).await?;
            }
            existing
        } else {
            create!(User {
                name: profile.name.as_deref().unwrap_or(&email),
                email: &email,
                email_verified_at: laravel::now(),
                provider: &profile.provider,
                provider_id: &profile.id,
            })
            .await?
        }
    };

    auth.login(&user).remember(true).await?;
    Ok(Redirect::intended(dashboard::show, ()))
}
```

## Production Gotchas & Debugging

- **Middleware order:** Always attach `RequireScopes` after `Authenticate`; otherwise the token has not been resolved yet.
- **One-time plain-text display:** `token.plain_text()` is only available right after creation and cannot be recovered from the DB later.
- **Account takeover via unverified OAuth email:** Always use `profile.verified_email()` and clear any unverified password (`password: None`) when linking an unverified existing user.

## Mini Challenge

Add a `DELETE /settings/tokens/{id}` handler for DeshCourier that revokes only tokens owned by the authenticated merchant using `PersonalAccessToken::of(&user).await?`, returning 404 if another merchant's token ID is requested.

## Next Steps

- Add 2FA, email verification, and password resets: [Two-Factor, Email Verification, and Password Resets in Laravel Rust](/laravel-rust/two-factor-verification-and-passwords-in-laravel-rust)
- Protect secrets and passwords properly: [Encryption and Hashing in Laravel Rust](/laravel-rust/encryption-and-hashing-in-laravel-rust)

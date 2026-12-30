---
id: "api-authentication-and-social-login-in-laravel-rust"
slug: "api-authentication-and-social-login-in-laravel-rust"
locale: "bn"
translation_key: "api-authentication-and-social-login-in-laravel-rust"
title_bn: "Laravel Rust-এ API অথেনটিকেশন ও সোশ্যাল লগইন: PersonalAccessToken, RequireScopes ও OAuth"
title_en: "API Authentication and Social Login in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ PersonalAccessToken, টোকেন স্কোপ (RequireScopes), মেয়াদ, রিভোকেশন এবং Google/GitHub/Microsoft OAuth সোশ্যাল লগইন ও অ্যাকাউন্ট লিংকিং শেখো।"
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

## কী শিখবে

- `auth.tokens().prefix("dc_")` এবং `laravel::auth::tokens_table!()` দিয়ে Sanctum-ধাঁচের Personal Access Token সেটআপ করা।
- `PersonalAccessToken::create`, `.scopes(...)`, `.expires_in(30.days())` দিয়ে স্কোপড API টোকেন ইস্যু করা এবং `RequireScopes::all/any` ও `user.token_can()` দিয়ে চেক করা।
- Google, GitHub ও Microsoft-এর জন্য বিল্ট-ইন `laravel::auth::social` OAuth ফ্লো ও নিরাপদ অ্যাকাউন্ট লিংকিং ইমপ্লিমেন্ট করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP (Sanctum + Socialite) | Laravel Rust (v0.7.0 বিল্ট-ইন) |
|---|---|---|
| টোকেন তৈরি | `$user->createToken('erp', ['parcels:read'])->plainTextToken` | `PersonalAccessToken::create(&user, "erp").scopes(["parcels:read"]).await?` |
| স্কোপ মিডলওয়্যার | `middleware('abilities:parcels:read')` | `.middleware(RequireScopes::all(["parcels:read"]))` |
| পলিসিতে স্কোপ চেক | `$user->tokenCan('parcels:update')` | `user.token_can("parcels:update")` |
| OAuth রিডাইরেক্ট | `Socialite::driver('google')->redirect()` | `social::redirect(Provider::GOOGLE)` |
| OAuth ইউজার | `Socialite::driver('google')->user()` | `social::user(provider).await?` |

## টোকেন ও OAuth অথেনটিকেশন ফ্লো

```mermaid
flowchart TD
    A["Client Request"] --> B{"কোন ফ্লো?"}
    B -->|"Bearer Token (Merchant ERP)"| C["Authenticate + RequireScopes"]
    C --> D["SHA-256 হ্যাশ মিলিয়ে User লোড"]
    D --> E["Handler: user.token_can()"]
    B -->|"OAuth (Google/GitHub/Microsoft)"| F["GET /auth/{provider}/redirect"]
    F --> G["Provider Consent -> /callback"]
    G --> H["social::user(provider) -> verified_email() দিয়ে লিংক/লগইন"]
```

## কখন ব্যবহার করবে, কখন করবে না

| পদ্ধতি | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `PersonalAccessToken` | DeshCourier-এর মার্চেন্ট ERP ইন্টিগ্রেশন, মোবাইল রাইডার অ্যাপ, CLI টুল | ফার্স্ট-পার্টি ব্রাউজার Inertia SPA (সেখানে সেশন কুকি বেশি নিরাপদ) |
| `RequireScopes::all/any` | মার্চেন্টরা যখন রিড-অনলি ট্র্যাকিং কী আর ফুল-অ্যাক্সেস বুকিং কী আলাদা করতে চায় | সেশন-ভিত্তিক ওয়েব রাউটে |
| `laravel::auth::social` | দ্রুত সাইনআপ ও এন্টারপ্রাইজ Google/Microsoft SSO | ভেরিফাইড নয় এমন ইমেইল দিয়ে অটোমেটিক অ্যাকাউন্ট মার্জ করায় |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: Personal Access Tokens কনফিগার ও ইস্যু করা

`src/app.rs`-এ টোকেন প্রিফিক্স সেট করো (গিট সিক্রেট স্ক্যানার যাতে সহজে শনাক্ত করতে পারে) এবং মাইগ্রেশনে `laravel::auth::tokens_table!()` যোগ করো:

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

মার্চেন্ট যখন নতুন API কী বানাবে, `token.plain_text()` শুধুমাত্র একবারই ফ্ল্যাশ করে দেখাও (ডাটাবেসে শুধু হ্যাশ সেভ থাকে):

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

### ধাপ ২: `RequireScopes` দিয়ে রাউট সুরক্ষা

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

### ধাপ ৩: Google / GitHub / Microsoft সোশ্যাল লগইন

`Params<Provider>` নিজেই ভ্যালিড প্রোভাইডার (`google`, `github`, `microsoft`) যাচাই করে। কলব্যাকে সবসময় `profile.verified_email()` ব্যবহার করো, যাতে আনভেরিফায়েড OAuth ইমেইল দিয়ে কেউ অন্যের অ্যাকাউন্ট দখল করতে না পারে:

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

## প্রোডাকশন গটচা ও ডিবাগিং

- **`RequireScopes` বনাম `Authenticate` ক্রম:** `RequireScopes` সবসময় `Authenticate`-এর পরে থাকতে হবে, নইলে টোকেন লোড হওয়ার আগেই স্কোপ চেক ব্যর্থ হবে।
- **প্লেইনটেক্সট টোকেন হারানো:** `PersonalAccessToken::create`-এর পর `token.plain_text()` শুধু ওই রেসপন্সেই পাওয়া যায়; ডাটাবেস থেকে আর ফিরিয়ে আনা সম্ভব নয়।
- **OAuth-এ আনভেরিফায়েড ইমেইল মার্জ করা:** কখনো `profile.email` সরাসরি না মিলিয়ে `profile.verified_email()` ব্যবহার করো, এবং আগে থেকে থাকা আনভেরিফায়েড অ্যাকাউন্টের পাসওয়ার্ড মুছে দাও (`password: None`)।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর মার্চেন্ট সেটিংসে `DELETE /settings/tokens/{id}` হ্যান্ডলার লেখো যা `PersonalAccessToken::of(&user).await?` দিয়ে শুধু লগইন করা মার্চেন্টের নিজের টোকেন রিভোক করবে (অন্য মার্চেন্টের টোকেন আইডি দিলে 404 দেবে)।

## পরবর্তী ধাপ

- 2FA, ইমেইল ভেরিফিকেশন ও পাসওয়ার্ড রিসেট শিখতে পড়ো: [Laravel Rust-এ 2FA, ইমেইল ভেরিফিকেশন ও পাসওয়ার্ড রিসেট](/laravel-rust/two-factor-verification-and-passwords-in-laravel-rust)
- এনক্রিপশন ও পাসওয়ার্ড হ্যাশিং জানতে পড়ো: [Laravel Rust-এ এনক্রিপশন ও হ্যাশিং](/laravel-rust/encryption-and-hashing-in-laravel-rust)

---
id: "authentication-in-laravel-rust"
slug: "authentication-in-laravel-rust"
locale: "bn"
translation_key: "authentication-in-laravel-rust"
title_bn: "Laravel Rust-এ অথেনটিকেশন: সেশন লগইন, অটো থ্রটলিং, Authenticated<T> ও Personal Access Tokens"
title_en: "Authentication in Laravel Rust for Laravel Developers"
summary_bn: "Laravel Rust (v0.7.0)-এ #[derive(Authenticatable)], PasswordHash, Auth<User>, v0.6.0-এর বিল্ট-ইন লগইন থ্রটলিং, Authenticated<User>, নিরাপদ লগআউট এবং PersonalAccessToken ও token_can স্কোপ শেখো।"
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

# Laravel Rust-এ অথেনটিকেশন: সেশন লগইন, অটো থ্রটলিং, Authenticated<T> ও Personal Access Tokens

অথেনটিকেশন কোডে একটা ছোট ভুল (যেমন পাসওয়ার্ড হ্যাশ JSON-এ লিক হওয়া, ইমেইল কেস-সেন্সিটিভ ডুপ্লিকেট হওয়া, বা লগআউটের পর অন্য ডিভাইসে remember-me কুকি থেকে যাওয়া) বড় সিকিউরিটি বিপদ ডেকে আনে।

Laravel Rust (`v0.7.0`) সেশন গার্ড, পাসওয়ার্ড হ্যাশিং (`Password` ও `PasswordHash`), অটোমেটিক লগইন থ্রটলিং (v0.6.0+) এবং Sanctum-এর মতো ফার্স্ট-পার্টি `PersonalAccessToken` সবই টাইপ-সেফ ডিজাইনে বিল্ট-ইন দেয়।

## কী শিখবে

- `#[derive(Authenticatable)]`, `PasswordHash` ও `RememberToken` দিয়ে নিরাপদ ইউজার মডেল তৈরি
- `#[transform(lowercase)]` দিয়ে ইমেইল নরমালাইজ করে `auth.attempt(...)` লগইন ও `Redirect::intended`
- v0.6.0+ ডিফল্ট ৫ বার/মিনিট লগইন থ্রটলিং ও কাস্টম `.throttle(Limit::per_minute(3))`
- `Authenticate` মিডলওয়্যার, `Authenticated<User>` ও `Option<Authenticated<User>>` এক্সট্র্যাক্টর
- `auth.logout().await?` ও Inertia `clear_history()` দিয়ে সব ডিভাইস থেকে নিরাপদ লগআউট
- `PersonalAccessToken::create` ও `user.token_can("parcels:create")` দিয়ে ERP/মোবাইল API অথেনটিকেশন

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| ইউজার মডেল | `extends Authenticatable` + `$hidden` | `#[model] #[derive(Authenticatable)]` + `#[serde(skip)]` |
| লগইন অ্যাটেম্পট | `Auth::attempt($creds, $remember)` | `auth.attempt(&email, &password).remember(remember).await?` |
| লগইন ব্রুট-ফোর্স সুরক্ষা | ম্যানুয়াল `RateLimiter` | v0.6.0+ অটোমেটিক ৫/মিনিট (অথবা `.throttle(...)`) |
| লগইন করা ইউজার | `$request->user()` (nullable) | `Authenticated(user): Authenticated<User>` (গ্যারান্টিড) |
| রুট প্রোটেকশন | `->middleware('auth')` | `.middleware(Authenticate)` |
| লগআউট | `Auth::logout()` + সেশন + CSRF ম্যানুয়াল | `auth.logout().await?` (সেশন, CSRF ও সব remember-me ক্লিয়ার) |
| API টোকেন | Sanctum `$user->createToken('erp')` | `PersonalAccessToken::create(&user, "erp").await?` |
| টোকেন স্কোপ চেক | `$user->tokenCan('parcels:create')` | `user.token_can("parcels:create")` (সেশনে সবসময় `true`) |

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

## সেশন বনাম API টোকেন অথেনটিকেশন লাইফসাইকেল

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

## কখন ব্যবহার করবে, কখন করবে না

| মেকানিজম | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| Session Auth (`Auth<User>`) | DeshCourier ওয়েব ড্যাশবোর্ড, Inertia অ্যাপ ও সেইম-সাইট SPA | মোবাইল অ্যাপ বা থার্ড-পার্টি ERP/ওয়েবহুক ইন্টিগ্রেশনে |
| `PersonalAccessToken` | মার্চেন্টদের ই-কমার্স স্টোর বা মোবাইল রাইডার অ্যাপ থেকে API কলে | সাধারণ ব্রাউজার ড্যাশবোর্ডে (সেখানে HttpOnly সেশন কুকি বেশি নিরাপদ) |
| `Authenticated<User>` | যে হ্যান্ডলারে লগইন করা ইউজার থাকা বাধ্যতামূলক | পাবলিক+লগইন মিক্সড পেজে (সেখানে `Option<Authenticated<User>>` নাও) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. ইউজার মডেল ও `Authenticatable` ডিরাইভ

`src/models/user.rs`-এ `PasswordHash`, `RememberToken` এবং `#[serde(skip)]` ব্যবহার করো যাতে কোনো অবস্থাতেই পাসওয়ার্ড হ্যাশ JSON-এ সিরিয়ালাইজ না হয়:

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

### ২. লগইন, অটো থ্রটলিং ও ইমেইল নরমালাইজেশন

`auth.attempt(&form.email, &form.password)` ইউজার খোঁজে, পাসওয়ার্ড যাচাই করে এবং সেশন রিজেনারেট করে লগইন করায়। **v0.6.0 থেকে** `attempt` ও `validate` বাই-ডিফল্ট প্রতি লগইন + ক্লায়েন্ট নেটওয়ার্ক (IPv4 বা IPv6 `/64`) প্রতি মিনিটে **৫ বার** চেষ্টা করার অনুমতি দেয়। সীমা পার হলে JSON ক্লায়েন্ট `429 Too Many Requests` পায়।

> [!TIP]
> সাইন-আপ এবং লগইন দুটো ফর্মেরই `email` ফিল্ডে `#[transform(lowercase)]` বসাও। PostgreSQL এবং SQLite কেস-সেন্সিটিভ হওয়ায় এটি ছাড়া `Zesan@deshcourier.bd` দিয়ে অ্যাকাউন্ট খুলে `zesan@deshcourier.bd` দিয়ে লগইন করতে গেলে ফেইল হবে।

### ৩. রাউট প্রোটেকশন ও ইউজার এক্সট্র্যাক্টর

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

হ্যান্ডলারে `Authenticated(user): Authenticated<User>` নিলে লগইন না করা গেস্ট কখনোই হ্যান্ডলারে ঢুকতে পারে না (ওয়েবে লগইন পেজে রিডাইরেক্ট হয় ও `intended` URL সেভ রাখে, JSON-এ `401` দেয়)। গেস্ট ও ইউজার উভয়ের জন্য খোলা পেজে `Option<Authenticated<User>>` ব্যবহার করো।

### ৪. এক কলেই সব ডিভাইস থেকে নিরাপদ লগআউট

```rust
use laravel::auth::Auth;
use laravel::inertia::Inertia;
use laravel::prelude::*;

use crate::models::User;

pub async fn logout(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;

    // Inertia অ্যাপে ব্রাউজারের Back বাটনে পুরোনো প্রাইভেট পেজ লুকাতে
    inertia.clear_history();

    Ok(Redirect::to("/"))
}
```

`auth.logout().await?` একটি মাত্র কলেই সেশন ক্লিয়ার করে, সেশন আইডি ও CSRF টোকেন রিজেনারেট করে, এবং ইউজারের সব ডিভাইসের remember-me কুকি বাতিল করে দেয়।

### ৫. মার্চেন্ট ERP ইন্টিগ্রেশনের জন্য `PersonalAccessToken` ও স্কোপ

**DeshCourier**-এর মার্চেন্টরা তাদের WooCommerce বা কাস্টম স্টোর থেকে অটোমেটিক পার্সেল বুক করার জন্য অ্যাকাউন্ট সেটিংস পেজ থেকে API টোকেন জেনারেট করতে পারে:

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

    // প্লেইন-টেক্সট টোকেনটি শুধু এই একবারই দেখানো যাবে
    inertia::flash("plain_text_token", token.plain_text())?;

    Ok(Redirect::back())
}
```

এপিআই হ্যান্ডলার বা পলিসিতে স্কোপ যাচাই করতে `user.token_can("parcels:create")` ব্যবহার করো। মজার ব্যাপার হলো, ব্রাউজার সেশন থেকে আসা রিকোয়েস্টে `user.token_can(...)` সবসময় `true` রিটার্ন করে, তাই একই পলিসি ওয়েব UI আর API দুটোতেই কাজ করে।

> [!NOTE]
> **v0.4.0 ও v0.6.0 ব্রেকিং ও বিহেভিয়ার চেঞ্জ (যাচাইকৃত v0.7.0):**
> 1. **v0.6.0:** `attempt` ও `validate`-এ ৫/মিনিট লগইন থ্রটলিং এখন বিল্ট-ইন; ম্যানুয়াল `rate_limit::attempt` কোড থাকলে তা সরিয়ে ফেলো।
> 2. **v0.6.0:** `#[derive(Authenticatable)]` এখন ইউজারে `token_can` মেথড যোগ করে এবং `two_factor` ফিল্ড রিজার্ভ করে; আগে থেকে একই নামে মেথড/ফিল্ড থাকলে রিনেম করো।
> 3. **v0.4.0:** কাস্টম গার্ডে `RequestGuard::user` এখন `&Request`-এর বদলে `&mut Request` নেয় যাতে টোকেন স্কোপ `request.extensions_mut()`-এ রাখা যায়।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **পলিসি ছাড়া শুধু `token_can`-এর ওপর ভরসা করা:** `token_can("parcels:delete")` শুধু বলে টোকেনটার এই স্কোপ আছে; ইউজার আসলেই ওই নির্দিষ্ট পার্সেলের মালিক কি না তা অবশ্যই `#[policy]` দিয়ে চেক করতে হবে।
2. **প্লেইন-টেক্সট টোকেন সেভ না করা:** `PersonalAccessToken::create` ডেটাবেসে হ্যাশ সেভ করে; `token.plain_text()` একবার ফ্ল্যাশ করে দেখালেই শেষ, পরে আর উদ্ধার করা যাবে না।
3. **Inertia-তে লগআউটের পর Back বাটন:** `inertia.clear_history()` কল না করলে শেয়ার্ড কম্পিউটারে ব্যাক বাটন চাপে আগের ড্যাশবোর্ডের ক্যাশড স্টেট দেখা যেতে পারে।

> [!WARNING]
> `Password` ইনপুট টাইপটি লগ বা ডিবাগ আউটপুটে প্লেইন টেক্সট লিক হতে দেয় না। তাই লগইন ও রেজিস্ট্রেশন স্ট্রাক্টে কখনো `String` নয়, সবসময় `laravel::hash::Password` ব্যবহার করো।

## নিজে চেষ্টা করো

**DeshCourier**-এর রাইডার পোর্টালের জন্য এমন একটি লগইন হ্যান্ডলার লেখো যা:
1. ইমেইল লোয়ারকেস করে ভ্যালিডেট করবে।
2. মিনিটে সর্বোচ্চ **৩ বার** লগইন চেষ্টার লিমিট (`Limit::per_minute(3)`) বসাবে।
3. লগইন সফল হলে `Redirect::intended(rider_dashboard::show, ())` রিটার্ন করবে।

**সমাধানের ইঙ্গিত:** `Login` স্ট্রাক্টে `#[transform(lowercase)]` ও `Password` ফিল্ড দাও, আর হ্যান্ডলারে `auth.attempt(&form.email, &form.password).throttle(Limit::per_minute(3)).await?` কল করো।

## পরবর্তী ধাপ

অথেনটিকেশন, ভ্যালিডেশন, মিডলওয়্যার ও রিলেশনশিপ সব কিছু আত্মবিশ্বাসের সাথে টেস্ট করতে পড়ো: [Laravel Rust-এ টেস্টিং](/laravel-rust/testing-in-laravel-rust)।

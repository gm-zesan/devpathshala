---
id: "authorization-and-policies-in-laravel-rust"
slug: "authorization-and-policies-in-laravel-rust"
locale: "en"
translation_key: "authorization-and-policies-in-laravel-rust"
title_bn: "Laravel Rust-এ অথরাইজেশন ও পলিসি: #[policy], before(), Access ও হাইডেন রেকর্ড"
title_en: "Authorization and Policies in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ #[policy] ম্যাক্রো, Access::deny_as_not_found(), before() অ্যাডমিন বাইপাস, async ডাটাবেস চেক, গেস্ট অথরাইজেশন এবং Inertia প্রপসে পারমিশন পাঠানো শেখো।"
summary_en: "Learn compile-time safe authorization in Laravel Rust (v0.7.0) with #[policy], Access::deny_as_not_found(), before() admin overrides, async database checks, guest abilities, and Inertia props."
content_type: "guide"
track: "laravel-rust"
category: "authorization"
tags: ["authorization", "policies", "security", "inertia", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["authentication-in-laravel-rust", "typed-models-for-eloquent-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Authorization"
    url: "https://laravel.com/rust/docs/authorization"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/authorization.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/authorization.md"
    kind: "github"
---

## What You'll Learn

- How Laravel PHP's string-based `Gate::authorize('update', $parcel)` compares to Laravel Rust's compile-time checked `user.authorize(ParcelPolicy::update, &parcel).await?`.
- Returning `bool`, `Access::deny(...)`, and `Access::deny_as_not_found()` (404) from `#[policy]` blocks to prevent ID enumeration.
- Using `before()` for admin overrides, `async` database checks inside policies, and `Option<&User>` for guest access.
- Passing permissions to Inertia pages with `user.can(...)` and testing policies with `acting_as`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| Define a policy | `ParcelPolicy` class + auto-discovery | `#[policy]` annotated `impl ParcelPolicy` |
| Authorize an action | `$this->authorize('update', $parcel)` | `user.authorize(ParcelPolicy::update, &parcel).await?` |
| Boolean check | `$user->can('cancel', $parcel)` | `user.can(ParcelPolicy::cancel, &parcel).await?` |
| Hide record (404) | `Response::denyAsNotFound()` | `Access::deny_as_not_found()` |
| Admin bypass | `public function before(User $user, string $ability)` | `fn before(user: &User, ability: &str) -> Option<bool>` |
| Model-less ability | `Gate::authorize('create', Parcel::class)` | `user.authorize(ParcelPolicy::create, ()).await?` |

```mermaid
flowchart LR
    A["Request + Authenticated#lt;User#gt;"] --> B["user.authorize(ParcelPolicy::update, &parcel)"]
    B --> C{"before() returns Some(bool)?"}
    C -->|"Some(true)"| D["Allow -> Run Handler"]
    C -->|"Some(false)"| E["Deny -> 403 Forbidden"]
    C -->|"None"| F["Run ParcelPolicy::update()"]
    F -->|"Access::allow()"| D
    F -->|"Access::deny(msg)"| E
    F -->|"Access::deny_as_not_found()"| G["404 Not Found"]
```

## Step-by-Step Implementation (DeshCourier Domain)

In DeshCourier, a merchant should only view or cancel their own `Parcel`. If another merchant guesses a parcel ID, we want to return a 404 via `Access::deny_as_not_found()` instead of a 403 so we never leak whether that record exists.

### 1. Writing `ParcelPolicy` with `#[policy]`

```rust
// src/policies/parcel.rs
use laravel::auth::{Access, policy};

use crate::models::{Parcel, ShipmentEvent, User};

pub struct ParcelPolicy;

#[policy]
impl ParcelPolicy {
    // Super admin bypass, except irreversible force_delete
    fn before(user: &User, ability: &str) -> Option<bool> {
        if ability == "force_delete" {
            return None;
        }

        user.is_admin.then_some(true)
    }

    // Record-less ability: verified merchants can book parcels
    pub fn create(user: &User) -> bool {
        user.email_verified_at.is_some()
    }

    // Hide another merchant's parcel as 404 instead of 403
    pub fn view(user: &User, parcel: &Parcel) -> Access {
        if user.merchant_id == parcel.merchant_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }

    // Async DB check: cannot cancel once picked up by a rider
    pub async fn cancel(user: &User, parcel: &Parcel) -> laravel::Result<Access> {
        if user.merchant_id != parcel.merchant_id {
            return Ok(Access::deny_as_not_found());
        }

        let picked_up = ShipmentEvent::query()
            .filter(ShipmentEvent::parcel_id.eq(parcel.id))
            .filter(ShipmentEvent::code.eq("PICKED_UP"))
            .exists()
            .await?;

        if picked_up {
            return Ok(Access::deny("Cannot cancel a parcel after rider pickup."));
        }

        Ok(Access::allow())
    }
}

// Helper methods stay in a separate plain impl block
impl ParcelPolicy {
    #[allow(dead_code)]
    fn same_merchant(user: &User, parcel: &Parcel) -> bool {
        user.merchant_id == parcel.merchant_id
    }
}
```

> [!NOTE]
> The `#[policy]` attribute treats every function inside that `impl` block as an ability. Always put private helper functions in a separate plain `impl ParcelPolicy` block.

### 2. Checking Abilities in Handlers and Inertia Pages

Handlers pass the policy method directly as a function item. Misspelled method names or mismatched model types fail at compile time instead of production runtime.

```rust
// src/http/handlers/parcels.rs
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{Parcel, User};
use crate::policies::parcel::ParcelPolicy;

pub async fn show(
    user: Authenticated<User>,
    parcel: Parcel,
) -> laravel::Result<Page> {
    user.authorize(ParcelPolicy::view, &parcel).await?;

    let can_cancel = user.can(ParcelPolicy::cancel, &parcel).await?;

    Ok(inertia::render("Parcels/Show", props! {
        "parcel" => &parcel,
        "canCancel" => can_cancel,
    }))
}

pub async fn create(user: Authenticated<User>) -> laravel::Result<Page> {
    // Pass unit () when the ability does not take a model
    user.authorize(ParcelPolicy::create, ()).await?;

    Ok(inertia::render("Parcels/Create", props! {}))
}
```

### 3. Allowing Guests with `Option<&User>`

On a public tracking page, guests can view parcels marked `is_public = true`, while private parcels remain visible only to their merchant:

```rust
#[policy]
impl ParcelPolicy {
    pub fn track(user: Option<&User>, parcel: &Parcel) -> bool {
        parcel.is_public
            || user.is_some_and(|u| u.merchant_id == parcel.merchant_id)
    }
}
```

### 4. Testing Policies with `acting_as`

```rust
// tests/parcel_authorization.rs
use laravel::model::create;
use laravel::testing::prelude::*;

use app::models::{Parcel, User};

#[laravel::test]
async fn other_merchant_gets_404_not_403(app: Application) -> laravel::Result<()> {
    let owner = create!(User {
        name: "Rahim",
        email: "rahim@deshcourier.test",
        password: "password",
        merchant_id: 10,
    }).await?;

    let intruder = create!(User {
        name: "Karim",
        email: "karim@deshcourier.test",
        password: "password",
        merchant_id: 20,
    }).await?;

    let parcel = create!(Parcel {
        merchant_id: owner.merchant_id,
        tracking_code: "DC-2026-001",
    }).await?;

    app.get(format!("/parcels/{}", parcel.id))
        .acting_as(&intruder)
        .await
        .assert_not_found();

    Ok(())
}
```

## When to Use It, When Not To

| Scenario | What to Use | Why |
| --- | --- | --- |
| Resource ownership and role rules | `#[policy]` + `user.authorize(...)` | Compile-time checked, centralized rules |
| Multi-tenant private records | `Access::deny_as_not_found()` | Prevents ID enumeration and existence leaks |
| Simple "must be logged in" check | `Authenticated<User>` extractor | No policy boilerplate needed |
| API token scope enforcement | `token_can("parcels:write")` middleware | Filters scopes at the route boundary before handlers run |

## Common Mistakes & Production Gotchas

> [!WARNING]
> When `before()` returns `Some(true)`, the underlying `async` policy method is skipped completely. If an invariant must apply even to admins (such as disallowing cancellation after pickup), check `ability` inside `before()` and return `None`.

- **Putting helpers inside `#[policy]`:** Every function inside the annotated block is treated as an ability. Keep shared helpers in a separate plain `impl` block.
- **Returning 404 on `view` but 403 on `delete`:** If an attacker receives 404 on `GET /parcels/99` and 403 on `DELETE /parcels/99`, the ID still leaks. Use `Access::deny_as_not_found()` consistently across every ability for hidden records.
- **Forgetting `()` for model-less abilities:** Abilities like `ParcelPolicy::create` still take `()` as the second argument when calling `user.authorize(ParcelPolicy::create, ())`.

## Try It Yourself (Mini Challenge)

Write a `HubPolicy` for DeshCourier's `Hub` model where:
1. Only the hub's assigned manager (`user.hub_id == Some(hub.id)`) can run `generate_manifest`.
2. Any other manager receives `Access::deny("You can only generate manifests for your own hub.")`.
3. Add a `#[laravel::test]` using `acting_as` that asserts a 403 response and checks the JSON error message.

## Next Steps

- Learn session storage, flash data, and stateless webhook routes: [Sessions and Stateless Routes in Laravel Rust](/laravel-rust/sessions-and-stateless-routes-in-laravel-rust)
- Master typed errors, status codes, and structured logging: [Error Handling and Logging in Laravel Rust](/laravel-rust/error-handling-and-logging-in-laravel-rust)

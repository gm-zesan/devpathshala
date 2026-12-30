---
id: "authorization-and-policies-in-laravel-go"
slug: "authorization-and-policies-in-laravel-go"
translation_key: "authorization-and-policies-in-laravel-go"
title_bn: "Laravel Go-তে অথরাইজেশন ও পলিসি: Typed Ability Functions, GuestAbility ও Form Authorization"
title_en: "Authorization and Policies in Laravel Go: Typed Ability Functions, GuestAbility and Form Authorization"
summary_bn: "Laravel Go (v0.7.0)-এ পলিসি ক্লাসের বদলে টাইপ-সেফ auth.Ability[T] ফাংশন, auth.Authorize, auth.Can, কাস্টম ডিনায়াল স্ট্যাটাস (DenyAsNotFound), orAdmin র‍্যাপার এবং ফর্ম অথরাইজেশন শেখো।"
content_type: "guide"
track: "laravel-go"
category: "authorization"
tags: ["authorization", "policies", "security", "auth", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["authentication-in-laravel-go", "validation-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Authorization"
    url: "https://laravel.com/go/docs/authorization"
    kind: "official-docs"
locale: "en"
summary_en: "Learn type-safe authorization in Laravel Go (v0.7.0) using auth.Ability[T] functions, auth.Authorize, auth.Can, custom denial responses like DenyAsNotFound, composable orAdmin wrappers, and form authorization."
---

## What You Will Learn

- How Laravel Go replaces PHP Gate strings and Policy classes with typed `auth.Ability[T]` functions.
- Returning precise HTTP denial responses with `auth.Allow`, `auth.Deny`, `auth.DenyAsNotFound`, and `auth.DenyWithStatus`.
- Supporting guest checks via `auth.GuestAbility[T]` and building composable `orAdmin` wrappers.
- Enforcing abilities in handlers (`auth.Authorize`, `auth.Can`) and inside validation forms (`Authorize(r *web.Request) error`).

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Concept | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Policy definition | `ParcelPolicy` class and methods | `func UpdateParcel(p *models.Parcel) auth.Ability[models.User]` |
| Enforce action | `Gate::authorize('update', $parcel)` | `auth.Authorize(r, policies.UpdateParcel(&parcel))` |
| Boolean check | `$user->can('delete', $parcel)` | `can, err := auth.Can(r, policies.DeleteParcel(&parcel))` |
| Guest support | Nullable `?User $user` parameter | `auth.GuestAbility[models.User]` (check `user != nil`) |
| Admin bypass | `Policy::before()` method | Composable wrapper function like `orAdmin(ability)` |
| Deny as 404 | `Response::denyAsNotFound()` | `auth.DenyAsNotFound()` |
| Form authorization | `FormRequest::authorize()` | `Authorize(r *web.Request) error` on form struct |

## Authorization Decision Flow

```mermaid
flowchart TD
    A["Request arrives: PUT /parcels/{parcel}"] --> B["Load Parcel via model.FromRoute"]
    B --> C["auth.Authorize(r, policies.UpdateParcel(&parcel))"]
    C --> D{"User logged in?"}
    D -->|"No (Guest)"| E{"GuestAbility?"}
    E -->|"No"| F["403 Forbidden"]
    E -->|"Yes"| G["Run Ability with user=nil"]
    D -->|"Yes"| H["Run Ability with user"]
    G --> I{"Returns nil?"}
    H --> I
    I -->|"Yes"| J["Handler continues"]
    I -->|"Deny / DenyAsNotFound"| K["web.Fail sends matching HTTP status"]
```

## When to Use, When to Avoid

| Pattern | When to Use | When to Avoid |
| --- | --- | --- |
| `auth.Authorize` | Blocking unauthorized mutations in handlers or services | Computing UI boolean flags for buttons |
| `auth.Can` | Passing `canCancel` props to Inertia or views | As the sole guard for an action (easy to forget error branching) |
| `auth.DenyAsNotFound()` | Hiding whether another merchant's private parcel ID exists | When users need an explicit permission error message |
| Form `Authorize` method | When a form is validated across multiple handlers | Simple GET pages with no request form |

## Step-by-Step Implementation

### 1. Writing Typed Ability Functions in `policies`

Laravel Go has no magic ability strings or Gate registry. Each policy is a plain Go function returning `auth.Ability[models.User]`, so the compiler checks model types and argument counts:

```go
// policies/parcel.go
package policies

import (
	"context"

	"go.laravel.com/auth"

	"app/models"
)

func orAdmin(ability auth.Ability[models.User]) auth.Ability[models.User] {
	return func(ctx context.Context, user *models.User) error {
		if user.IsAdmin {
			return nil
		}
		return ability(ctx, user)
	}
}

func ViewParcel(parcel *models.Parcel) auth.Ability[models.User] {
	return orAdmin(func(_ context.Context, user *models.User) error {
		if user.MerchantID != parcel.MerchantID {
			// Return 404 for another merchant's parcel to avoid leaking IDs
			return auth.DenyAsNotFound()
		}
		return nil
	})
}

func CancelParcel(parcel *models.Parcel) auth.Ability[models.User] {
	return orAdmin(func(_ context.Context, user *models.User) error {
		if user.MerchantID != parcel.MerchantID {
			return auth.Deny("You do not own this parcel.")
		}
		if parcel.Status != "pending" {
			return auth.Deny("Only pending parcels can be cancelled.")
		}
		return nil
	})
}

func CreateParcel() auth.Ability[models.User] {
	return func(_ context.Context, user *models.User) error {
		return auth.Allow(user.EmailVerifiedAt != nil)
	}
}
```

### 2. Supporting Public Tracking with `auth.GuestAbility`

When guests can view public tracking pages while only the owning merchant can view private parcels, return `auth.GuestAbility[models.User]`:

```go
func TrackParcel(parcel *models.Parcel) auth.GuestAbility[models.User] {
	return func(_ context.Context, user *models.User) error {
		return auth.Allow(parcel.IsPublic || (user != nil && user.MerchantID == parcel.MerchantID))
	}
}
```

### 3. Checking Abilities in Handlers with `auth.Authorize` and `auth.Can`

```go
package parcels

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

func Show(r *web.Request) *web.Response {
	parcel, err := model.FromRoute[models.Parcel](r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, policies.ViewParcel(&parcel)); err != nil {
		return web.Fail(err)
	}

	canCancel, err := auth.Can(r, policies.CancelParcel(&parcel))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Parcels/Show", inertia.Props{
		"parcel":    parcel,
		"canCancel": canCancel,
	})
}
```

### 4. Authorizing Directly on a Validation Form

Adding `Authorize(r *web.Request) error` to a form struct runs authorization automatically before validation, removing repetitive `auth.Authorize` calls from handlers:

```go
package parcels

import (
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

type CancelParcelForm struct {
	Reason string `json:"reason"`
}

func (CancelParcelForm) Authorize(r *web.Request) error {
	parcel, err := model.FromRoute[models.Parcel](r)
	if err != nil {
		return err
	}
	return auth.Authorize(r, policies.CancelParcel(&parcel))
}

func (f *CancelParcelForm) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Reason, rule.Required, rule.Max(255)))
}
```

## Production Gotchas and Debugging

- **Bypassing invariants with `orAdmin`:** If even admins must not cancel a delivered parcel, do not wrap that ability in `orAdmin`.
- **Ignoring `auth.Can` errors:** A denial returns `false, nil`. A non-nil error means an unexpected failure (such as a failed DB query), so always check `err != nil`.
- **Nil dereference in `GuestAbility`:** In a `GuestAbility`, `user` can be `nil`. Always guard with `user != nil && ...` before reading user fields.

> [!TIP]
> When an ability needs multiple models, pass them directly as typed parameters, e.g. `AssignParcel(parcel *models.Parcel, hub *models.Hub)`. Go's type system enforces argument order at compile time.

## Hands-On Mini Challenge

Write a `ReassignHub(parcel *models.Parcel, hub *models.Hub)` policy for DeshCourier that allows transfers only when `hub.IsActive` is true and the user is an admin or hub manager. Otherwise return `auth.Deny("Target hub is inactive.")`.

## Next Steps

- Write feature tests for your policies and handlers: [Testing, Factories and Seeding in Laravel Go](/laravel-go/testing-in-laravel-go)
- Review session and API token guards: [Authentication in Laravel Go](/laravel-go/authentication-in-laravel-go)

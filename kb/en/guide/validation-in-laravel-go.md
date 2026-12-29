---
id: "validation-in-laravel-go"
slug: "validation-in-laravel-go"
locale: "en"
translation_key: "validation-in-laravel-go"
title_bn: "Laravel Go-তে ভ্যালিডেশন: টাইপড স্ট্রাক্ট, Sometimes, Authorize ও ডাটাবেস রুল"
title_en: "Validation in Laravel Go: Form Requests Become Typed Structs"
summary_bn: "Laravel Go (v0.7.0)-এ Go struct দিয়ে FormRequest লেখা, rule.Field পয়েন্টার সেফটি, validation.Sometimes[T] দিয়ে PATCH আপডেট, Authorize, model.Unique/Exists এবং After হুক শেখো।"
summary_en: "Learn how to write FormRequests using Go structs in Laravel Go (v0.7.0), ensure pointer safety with rule.Field, handle PATCH updates with validation.Sometimes[T], and implement Authorize, model.Unique/Exists, and After hooks."
content_type: "guide"
track: "laravel-go"
category: "validation"
tags: ["validation", "form-requests", "sometimes", "security", "laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 10
prerequisites: ["routing-and-handlers-in-laravel-go"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Validation"
    url: "https://laravel.com/go/docs/validation"
    kind: "official-docs"
  - label: "Laravel Go Official Upgrade Guide (v0.5.0 & v0.6.0)"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Validation in Laravel Go: Form Requests Become Typed Structs

In Laravel PHP, we define validation rules using string arrays within `FormRequest` classes (e.g., `'cod_bdt' => 'required|integer|min:0'`). The downside is that typos in field names are only caught at runtime.

In Laravel Go, every form is a **typed Go struct**. This provides two layers of protection: first, the Go type system parses the input into the correct type (`int64`, `date.Date`, `*string`), and then `validation.For(f, rule.Field(&f.Field, ...))` validates the rules. Because you pass a pointer to the field (e.g., `&f.TrackingCode`), the code won't even compile if you misspell a field name!

## What You Will Learn

- Using `r.Validate[StoreParcel]()` to validate both JSON and HTML forms with a single struct.
- The difference between `string` (non-nullable), `*string` (nullable), and `validation.Sometimes[T]` (for PATCH partial updates).
- Using `Authorize(r *web.Request) error` to check permissions before validation.
- Using `model.Unique[T]()`, `model.Exists[T]()`, and the `After` hook for cross-field business logic.

## Quick Comparison (Laravel PHP vs. Laravel Go)

| Feature | Laravel PHP (`FormRequest`) | Laravel Go (`v0.7.0`) |
| --- | --- | --- |
| Request Class / Struct | `class StoreParcelRequest extends FormRequest` | `type StoreParcel struct { ... }` |
| Rule Definition | `'tracking_code' => ['required', 'max:40', 'unique:parcels']` | `rule.Field(&f.TrackingCode, rule.Required, rule.Max(40), model.Unique[models.Parcel]())` |
| Handler Call | Type-hinted `StoreParcelRequest $request` | `form, err := r.Validate[StoreParcel]()` |
| Authorization | `public function authorize(): bool` | `func (StoreParcel) Authorize(r *web.Request) error` |
| Nullable Fields | `'note' => ['nullable', 'string']` | `Note *string `json:"note"` ` |
| PATCH Partial Updates | `'service_type' => ['sometimes', 'in:standard,express']` | `ServiceType validation.Sometimes[string] `json:"service_type"` ` |
| Input Normalization | `prepareForValidation()` | Struct tag `transform:"lowercase,trim"` |

Compare the code side-by-side:

```php
// Laravel PHP: StoreParcelRequest
public function rules(): array
{
    return [
        'tracking_code' => ['required', 'max:40', 'unique:parcels,tracking_code'],
        'hub_id'        => ['required', 'exists:hubs,id'],
        'service_type'  => ['required', 'in:standard,express,same_day'],
    ];
}
```

```go
// Laravel Go (v0.7.0): handlers/parcels/store.go
package parcels

import (
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreParcel struct {
	TrackingCode   string  `json:"tracking_code" transform:"uppercase,trim"`
	RecipientPhone string  `json:"recipient_phone" transform:"trim"`
	HubID          int64   `json:"hub_id"`
	ServiceType    string  `json:"service_type"`
	Note           *string `json:"note"`
}

func (StoreParcel) Authorize(r *web.Request) error {
	return auth.Authenticated(r)
}

func (f *StoreParcel) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.TrackingCode, rule.Required, rule.Max(40), model.Unique[models.Parcel]()),
		rule.Field(&f.RecipientPhone, rule.Required, rule.Digits(11)),
		rule.Field(&f.HubID, rule.Required, model.Exists[models.Hub]()),
		rule.Field(&f.ServiceType, rule.Required, rule.In("standard", "express", "same_day")),
		rule.Field(&f.Note, rule.Max(500)),
	)
}
```

## Validation Pipeline (5-Step Flow)

```mermaid
flowchart LR
    A[r.Validate StoreParcel] --> B[1. Authorize r -> 403 if denied]
    B --> C[2. Decode JSON/Form + transform tags]
    C --> D[3. Go Type Check: int64, date.Date, *string]
    D --> E[4. Rules: rule.Field + DB Unique/Exists]
    E --> F[5. After Hook: Cross-Field Logic]
    F -->|Error| G[web.Fail err -> 422 JSON / Inertia Flash Redirect]
    F -->|Pass| H[Typed form struct ready to use]
```

## When to Use Which Type

| Field Type | Use When | Avoid When |
| --- | --- | --- |
| `string` / `int64` | POST create forms where the field is always present and non-null | PATCH endpoints where the field might be omitted |
| `*string` / `*int64` | Optional/nullable fields (e.g., delivery `Note`) | When you need to distinguish between `null` and "field not sent" |
| `validation.Sometimes[T]` | PATCH partial updates (only update fields sent by the client) | Standard POST create forms (adds unnecessary complexity) |
| `validation.Sometimes[*T]` | PATCH updates where the field can be omitted or cleared by sending `null` | Standard required fields |

## Step-by-Step Implementation

### 1. Calling Validation in the Handler

```go
func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreParcel]()
	if err != nil {
		return web.Fail(err)
	}

	parcel := models.Parcel{
		TrackingCode:   form.TrackingCode,
		RecipientPhone: form.RecipientPhone,
		HubID:          form.HubID,
		ServiceType:    form.ServiceType,
		Note:           form.Note,
	}
	if err := model.Create(r, &parcel); err != nil {
		return web.Fail(err)
	}

	return web.RedirectRoute("parcels.show", &parcel)
}
```

If validation fails in a JSON/API request, `web.Fail(err)` automatically returns a standard Laravel `422` response:

```json
{
  "message": "The tracking code has already been taken.",
  "errors": {
    "tracking_code": ["The tracking code has already been taken."]
  }
}
```

### 2. Secure PATCH Updates with `validation.Sometimes[T]`

In DeshCourier, when a merchant wants to update only the `service_type` without touching the `note`, use `Sometimes`:

```go
type UpdateParcel struct {
	ServiceType validation.Sometimes[string]  `json:"service_type"`
	Note        validation.Sometimes[*string] `json:"note"`
}

func (f *UpdateParcel) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.ServiceType, rule.Required, rule.In("standard", "express", "same_day")),
		rule.Field(&f.Note, rule.Max(500)),
	)
}

func Update(r *web.Request) *web.Response {
	parcel, err := model.FromRoute[models.Parcel](r)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateParcel]()
	if err != nil {
		return web.Fail(err)
	}

	values := db.Values{}
	if form.ServiceType.Present() {
		values["service_type"] = form.ServiceType.Value()
	}
	if form.Note.Present() {
		values["note"] = form.Note.Value()
	}

	if err := model.Update(r, &parcel, values); err != nil {
		return web.Fail(err)
	}

	return web.JSON(parcel)
}
```

### 3. Request-Aware `Rules` and Cross-Field `After` Hooks

Sometimes rules depend on the user's role (e.g., premium merchants get higher COD limits). Use the `Rules(r *web.Request) (validation.Rules, error)` signature, and use the `After` hook for complex cross-field checks:

```go
func (f *StoreParcel) Rules(r *web.Request) (validation.Rules, error) {
	maxCOD := int64(50000)
	if user := r.User[models.User](); user != nil && user.IsEnterprise {
		maxCOD = 250000
	}

	return validation.For(f,
		rule.Field(&f.TrackingCode, rule.Required, rule.Max(40), model.Unique[models.Parcel]()),
		rule.Field(&f.HubID, rule.Required, model.Exists[models.Hub]()),
		rule.Field(&f.ServiceType, rule.Required, rule.In("standard", "express", "same_day")),
	), nil
}
```

## Production Gotchas and Debugging

1. **`v0.5.0` `Input.Mismatches(ctx)` update**: If you manually call `Mismatches` on `validation.Input`, you must pass the context in `v0.5.0+`: `input.Mismatches(ctx)`, ensuring error messages are returned in the correct locale.
2. **`v0.6.0` Multipart and Upload Limits**: `Limits.Uploads` only applies when Laravel parses the request as a form; if the handler reads the raw multipart body itself, `Limits.Body` is what matters. Also, `big.Int`/`big.Float` fields accept up to 1,000 significant digits.
3. **`Authorize` runs first**: Even if the input is invalid, if the user is unauthorized, `Authorize` will return a `403` immediately. This prevents unauthorized users from enumerating database records via validation errors.
4. **Passing values instead of pointers**: Writing `rule.Field(f.Email, ...)` will not compile; you must always pass the address: `&f.Email`.

## Try It Yourself

**Mini Challenge (7 minutes):**
Write a validation struct named `AssignRider` for DeshCourier's rider assignment, where `RiderID int64` (`model.Exists[models.Rider]()`), `PickupDate date.Date` (required), and `Authorize` only grants permission if `user.IsDispatcher` is true.

> [!TIP]
> **Hint:** In `Authorize(r *web.Request) error`, retrieve the user with `user := r.User[models.User]()` and `return auth.Allow(user != nil && user.IsDispatcher)`.

## Next Steps

Once your input is validated, dive deeper into database models and relationships: [Laravel Go Models and Relationships: Struct Tags, Eager Loading, and the `v0.4.0+` Query API](/learn/laravel-go/models-and-relationships-in-laravel-go).

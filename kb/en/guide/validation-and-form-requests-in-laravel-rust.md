---
id: "validation-and-form-requests-in-laravel-rust"
slug: "validation-and-form-requests-in-laravel-rust"
locale: "en"
translation_key: "validation-and-form-requests-in-laravel-rust"
title_bn: "Laravel Rust-এ ভ্যালিডেশন ও ফর্ম রিকোয়েস্ট: টাইপড ইনপুট, বাধ্যতামূলক অথরাইজেশন ও Sometimes<T>"
title_en: "Validation and Form Requests in Laravel Rust"
summary_bn: "Laravel PHP-এর FormRequest অভিজ্ঞতাকে Laravel Rust (v0.7.0)-এ নিয়ে এসো: #[laravel::input], Valid<T>, বাধ্যতামূলক #[validate(anyone/authenticated)], ValidatesRequest, কাস্টম ValidationRule এবং PATCH ফর্মের জন্য Sometimes<T>।"
summary_en: "Bring your Laravel PHP FormRequest experience to Laravel Rust (v0.7.0): using #[laravel::input], Valid<T>, mandatory #[validate(anyone/authenticated)], ValidatesRequest, custom ValidationRule, and Sometimes<T> for PATCH forms."
content_type: "guide"
track: "laravel-rust"
category: "validation"
tags: ["validation", "form-requests", "sometimes", "laravel-rust", "php-to-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 10
prerequisites: ["getting-started-with-laravel-rust", "routing-for-laravel-developers", "typed-models-for-eloquent-developers"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Validation"
    url: "https://laravel.com/rust/docs/validation"
    kind: "official-docs"
  - label: "Laravel Rust Official Upgrade Guide (v0.4.0 - v0.7.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Validation and Form Requests in Laravel Rust

In Laravel PHP, we create `FormRequest` classes to define `authorize()` and `rules()`. However, a common pain point remains: `$request->validated()` returns an untyped `array`, and forgetting to set `authorize()` to `true` can lead to security vulnerabilities.

In Laravel Rust (`v0.7.0`), the `#[laravel::input]` struct solves both issues at compile-time. Your input data arrives as a fully typed `Valid<T>`, and the project will not compile unless you explicitly define who is authorized to submit the form.

## What You Will Learn

- Writing typed form structs and `Valid<T>` handlers using `#[laravel::input(fills = Parcel)]`.
- Compile-time mandatory authorization: `#[validate(anyone)]`, `#[validate(authenticated)]`, and `ValidatesRequest`.
- Normalizing input before validation using `#[transform(lowercase)]`.
- Writing custom Bangladeshi phone number validators using the `ValidationRule` trait.
- Using `Sometimes<T>` and `Sometimes<Option<T>>` for `PATCH` requests and Inertia partial forms.

## Quick Comparison (Laravel PHP vs. Laravel Rust)

| Feature | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| Form Class / Struct | `StoreParcelRequest extends FormRequest` | `#[laravel::input(fills = Parcel)] pub struct StoreParcel` |
| Authorization Check | `authorize(): bool` (optional) | Mandatory: `#[validate(anyone)]`, `authenticated`, or `ValidatesRequest` |
| String / Number Rules | `'max:255'`, `'integer\|min:1'` | `max_length(255)`, `u32` + `min_value(1)` |
| Option List Rules | `'in:pending,dispatched'` | `one_of(["pending", "dispatched"])` (brackets required since v0.4.0) |
| PATCH Partial Update | `'sometimes\|nullable\|string'` | `Sometimes<Option<String>>` |
| Validated Output | `$request->validated()` (array) | `Valid(form): Valid<StoreParcel>` (typed struct) |
| Custom Rules | `implements ValidationRule` class | `impl ValidationRule for BdPhone` |

```php
// Laravel PHP - app/Http/Requests/StoreParcelRequest.php
class StoreParcelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'tracking_code' => ['required', 'max:32', 'unique:parcels,tracking_code'],
            'delivery_type' => ['required', 'in:home,hub_pickup'],
            'weight_grams' => ['required', 'integer', 'min:50', 'max:30000'],
            'address' => ['required_if:delivery_type,home', 'nullable', 'string'],
        ];
    }
}
```

```rust
// Laravel Rust (v0.7.0) - src/http/handlers/parcels.rs
use laravel::prelude::*;

use crate::models::Parcel;

#[laravel::input(fills = Parcel)]
#[validate(authenticated)]
pub struct StoreParcel {
    #[transform(uppercase)]
    #[validate(required, max_length(32), unique(Parcel::tracking_code))]
    pub tracking_code: String,
    #[validate(required, one_of(["home", "hub_pickup"]))]
    pub delivery_type: String,
    #[validate(required, min_value(50), max_value(30_000))]
    pub weight_grams: u32,
    #[validate(required_if(delivery_type, "home"))]
    pub address: Option<String>,
}
```

## Request Validation Pipeline

```mermaid
flowchart LR
    A["HTTP Request<br/>(Form / JSON)"] --> B["Deserialize +<br/>#35;[transform(...)]"]
    B --> C{"Authorize Check<br/>(anyone / authenticated / ValidatesRequest)"}
    C -->|Denied| D["403 Forbidden /<br/>Redirect to Login"]
    C -->|Allowed| E{"Field & Custom<br/>#35;[validate(...)] Rules"}
    E -->|"Invalid (Web)"| F["302 Redirect Back +<br/>Flashed Errors & Old Input"]
    E -->|"Invalid (JSON)"| G["422 Unprocessable Entity<br/>JSON Error Bag"]
    E -->|Valid| H["Handler receives<br/>Valid(form): Valid#lt;T#gt;"]
```

## When to Use Which Pattern

| Pattern | Use When | Avoid When |
| --- | --- | --- |
| `Valid<T>` Extractor | 90% of standard CRUD, Inertia forms, and REST API endpoints | You need custom HTML fragments or specific status codes on failure |
| `request.validate::<T>().await` | You want to match `ValidationError::Invalid(errors)` to return custom responses (e.g., HTMX fragments) | Simple forms where it adds unnecessary boilerplate |
| `impl ValidatesRequest` | Rules or authorization depend on user tier or database records | Simple static rules (use `#[validate(authenticated)]` instead) |
| `Sometimes<Option<T>>` | JSON `PATCH` or Inertia partial forms where "omitted" vs "sent as null" matters | Full `POST` creation forms (use standard `Option<T>`) |

## Step-by-Step Implementation

### 1. Typed Input, Transforms, and `Valid<T>` Handlers

Consider a form for booking a new parcel in the **DeshCourier** merchant dashboard. You can normalize the tracking code with `#[transform(uppercase)]` and emails with `#[transform(lowercase)]` before validation:

```rust
use laravel::prelude::*;

use crate::models::{Merchant, Parcel};

#[laravel::input(fills = Parcel)]
#[validate(authenticated)]
pub struct StoreParcel {
    #[transform(uppercase)]
    #[validate(required, max_length(32), unique(Parcel::tracking_code))]
    pub tracking_code: String,
    #[validate(required, one_of(["home", "hub_pickup"]))]
    pub delivery_type: String,
    #[validate(required, min_value(50), max_value(30_000))]
    pub weight_grams: u32,
    #[validate(required_if(delivery_type, "home"))]
    pub address: Option<String>,
    #[validate(prohibited_if(delivery_type, "home"))]
    pub pickup_hub_code: Option<String>,
}

pub async fn store(
    Authenticated(merchant): Authenticated<Merchant>,
    Valid(form): Valid<StoreParcel>,
) -> laravel::Result<Redirect> {
    let parcel = merchant.parcels().create(form).await?;

    Ok(redirect!(show, &parcel))
}
```

> [!TIP]
> Rust's native types (`u32`, `bool`, `i64`) handle type-checking automatically, so you don't need explicit `integer` or `string` rules like in PHP. Rules for each field are executed in the order they are defined, from left to right.

### 2. Request-based Authorization and Dynamic Rules (`ValidatesRequest`)

Suppose enterprise merchants in DeshCourier can book parcels up to 30kg, while standard merchants are limited to 10kg. Only active merchants can book. Implement `ValidatesRequest` for this dynamic logic:

```rust
use laravel::prelude::*;
use laravel::validation::{Rule, Rules, ValidatesRequest};

use crate::models::Merchant;

#[laravel::input]
pub struct BookBulkParcel {
    #[validate(required, max_length(32))]
    pub tracking_code: String,
    #[validate(required, min_value(50))]
    pub weight_grams: u32,
}

impl ValidatesRequest for BookBulkParcel {
    async fn authorize(request: &Request) -> laravel::Result<bool> {
        let active = request
            .user::<Merchant>()
            .await?
            .is_some_and(|m| m.is_active);

        Ok(active)
    }

    async fn rules(&self, request: &Request, rules: Rules) -> laravel::Result<Rules> {
        let enterprise = request
            .user::<Merchant>()
            .await?
            .is_some_and(|m| m.is_enterprise);

        let max_weight = if enterprise { 30_000 } else { 10_000 };

        Ok(rules.field("weight_grams", [Rule::max_value(max_weight)]))
    }
}
```

`authorize` is mandatory, while `rules` is optional. Both are executed before the `Valid<BookBulkParcel>` handler.

### 3. Custom Rules (`ValidationRule`) for BD Mobile Numbers

If built-in rules aren't enough, implement `ValidationRule` and use it directly in `#[validate(...)]`. No registration required:

```rust
use laravel::validation::{Field, RuleError, ValidationRule};

pub struct BdPhone;

impl ValidationRule for BdPhone {
    async fn validate(&self, field: &Field<'_>) -> Result<(), RuleError> {
        match field.value.and_then(|v| v.as_str()) {
            Some(v)
                if v.len() == 11
                    && v.starts_with("01")
                    && v.chars().all(|c| c.is_ascii_digit()) =>
            {
                Ok(())
            }
            _ => Err(field.reject("The :attribute must be a valid 11-digit BD mobile number.")),
        }
    }
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateRecipient {
    #[validate(required, BdPhone)]
    pub phone: String,
}
```

You can access other fields in the same struct using `field.get("other_field")` or read the entire request input via `field.input`.

### 4. `Sometimes<T>` and `Sometimes<Option<T>>` for `PATCH` Requests

In JSON `PATCH` or Inertia partial forms, users only send the fields they have changed. A standard `Option<String>` cannot distinguish between "field omitted" and "field sent as null (to delete)". `Sometimes<T>` handles this:

```rust
use laravel::validation::Sometimes;

#[laravel::input(fills = Parcel)]
#[validate(authenticated)]
pub struct PatchParcelNote {
    #[validate(required, max_length(120))]
    pub recipient_name: Sometimes<String>,
    #[validate(max_length(255))]
    pub delivery_note: Sometimes<Option<String>>,
}
```

- If the field is omitted, it becomes `Sometimes::Missing`. No rules are executed (not even `required`), and the database value remains unchanged.
- If the field is sent, it becomes `Sometimes::Present` and all rules are executed. Sending `delivery_note: null` will set the column to `NULL`.

### 5. Manual Validation and Custom Error Responses in Handlers

If you want to bypass the default redirect or 422 JSON response of `Valid<T>`, use `request.validate::<T>().await`:

```rust
use laravel::prelude::*;
use laravel::validation::ValidationError;

pub async fn store_fragment(request: Request) -> laravel::Result<Response> {
    let form = match request.validate::<StoreParcel>().await {
        Ok(form) => form,
        Err(ValidationError::Invalid(errors)) => {
            return Ok(view("parcels.create", data! {})
                .with_errors(errors)
                .with_input(&request)
                .fragment("booking-form")
                .with_status(StatusCode::UNPROCESSABLE_ENTITY)
                .into_response());
        }
        Err(ValidationError::Failed(err)) => return Err(err),
    };

    // Validated form save logic...
    let _ = form;
    Ok(redirect!(index).into_response())
}
```

> [!NOTE]
> **v0.4.0 and v0.6.0 Breaking Changes (Verified for v0.7.0):**
> 1. **v0.4.0:** Options for `one_of`, `not_one_of`, `contains`, and `doesnt_contain` must be passed as an array in brackets, e.g., `one_of(["home", "hub_pickup"])`. The old `one_of("home", "hub_pickup")` will no longer compile.
> 2. **v0.6.0:** Using `#[validate(distinct)]` on a single scalar field is now a compile error. To prevent duplicates in a list, use `#[validate(distinct(tracking_code))]` on the `Vec<T>` field itself.

## Production Gotchas and Debugging

1. **Compile Error: Missing Authorization:** Even for public tracking forms, you must specify `#[validate(anyone)]`, otherwise `Valid<T>` will not compile.
2. **Swallowing `ValidationError::Failed`:** If a `unique(...)` rule fails because the database is down, it returns `Failed(err)`, not `Invalid`. Always use `?` to propagate it to your error handler.
3. **`distinct` in Bulk List Validation:** When a merchant submits 50 parcels at once (`items: Vec<ParcelItem>`), apply `#[validate(distinct(tracking_code))]` to the `items` field, not the `ParcelItem::tracking_code` field.

> [!WARNING]
> Before applying `unique(...)` to fields like email or username, always use `#[transform(lowercase)]`. Otherwise, PostgreSQL and SQLite will treat `Zesan@deshcourier.bd` and `zesan@deshcourier.bd` as distinct strings.

## Try It Yourself

Create a `StoreCodSettlement` input struct for **DeshCourier** where:
1. Only logged-in merchants can submit (`authenticated`).
2. `payout_method` must be `one_of(["bkash", "nagad", "bank"])`.
3. `bank_account_no` is mandatory only when `payout_method` is `"bank"` (`required_if`).
4. The `mobile_wallet` field must pass the `BdPhone` custom rule when `payout_method` is not `"bank"`.

**Hint:** Use `#[validate(required_if(payout_method, "bank"))]` on `bank_account_no: Option<String>`, and `#[validate(required_unless(payout_method, "bank"), BdPhone)]` on `mobile_wallet: Option<String>`.

## Next Steps

To control the request lifecycle more deeply after validation, read: [Middleware in Laravel Rust](/laravel-rust/middleware-in-laravel-rust).

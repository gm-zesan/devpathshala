---
id: "validation-and-form-requests-in-laravel-rust"
slug: "validation-and-form-requests-in-laravel-rust"
locale: "bn"
translation_key: "validation-and-form-requests-in-laravel-rust"
title_bn: "Laravel Rust-এ ভ্যালিডেশন ও ফর্ম রিকোয়েস্ট: টাইপড ইনপুট, বাধ্যতামূলক অথরাইজেশন ও Sometimes<T>"
title_en: "Validation and Form Requests in Laravel Rust"
summary_bn: "Laravel PHP-এর FormRequest অভিজ্ঞতাকে Laravel Rust (v0.7.0)-এ নিয়ে এসো: #[laravel::input], Valid<T>, বাধ্যতামূলক #[validate(anyone/authenticated)], ValidatesRequest, কাস্টম ValidationRule এবং PATCH ফর্মের জন্য Sometimes<T>।"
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

# Laravel Rust-এ ভ্যালিডেশন ও ফর্ম রিকোয়েস্ট: টাইপড ইনপুট, বাধ্যতামূলক অথরাইজেশন ও Sometimes<T>

Laravel PHP-তে আমরা `FormRequest` ক্লাস বানিয়ে `authorize()` আর `rules()` লিখি। কিন্তু একটা সমস্যা থেকেই যায়: `$request->validated()` শেষ পর্যন্ত একটা আনটাইপড `array` দেয়, আর `authorize()` ভুলে `true` রেখে দিলে সিকিউরিটি ফাঁক তৈরি হয়।

Laravel Rust (`v0.7.0`)-এ `#[laravel::input]` স্ট্রাক্ট এই দুটো সমস্যাই কম্পাইল-টাইমে সমাধান করে। তোমার ইনপুট ডেটা আসে পুরোপুরি টাইপড `Valid<T>` হিসেবে, আর কে এই ফর্ম সাবমিট করতে পারবে সেটা না বললে প্রজেক্ট কম্পাইলই হবে না।

## কী শিখবে

- `#[laravel::input(fills = Parcel)]` দিয়ে টাইপড ফর্ম স্ট্রাক্ট ও `Valid<T>` হ্যান্ডলার লেখা
- কম্পাইল-টাইম বাধ্যতামূলক অথরাইজেশন: `#[validate(anyone)]`, `#[validate(authenticated)]` ও `ValidatesRequest`
- `#[transform(lowercase)]` দিয়ে ভ্যালিডেশনের আগেই ইনপুট নরমালাইজ করা
- `ValidationRule` ট্রেইট দিয়ে কাস্টম বাংলাদেশি ফোন নম্বর ভ্যালিডেটর লেখা
- `PATCH` রিকোয়েস্ট ও Inertia পার্শিয়াল ফর্মে `Sometimes<T>` এবং `Sometimes<Option<T>>` ব্যবহার

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| ফর্ম ক্লাস / স্ট্রাক্ট | `StoreParcelRequest extends FormRequest` | `#[laravel::input(fills = Parcel)] pub struct StoreParcel` |
| অথরাইজেশন চেক | `authorize(): bool` (অপশনাল) | বাধ্যতামূলক: `#[validate(anyone)]`, `authenticated`, বা `ValidatesRequest` |
| স্ট্রিং / সংখ্যা রুল | `'max:255'`, `'integer\|min:1'` | `max_length(255)`, `u32` + `min_value(1)` |
| অপশন লিস্ট রুল | `'in:pending,dispatched'` | `one_of(["pending", "dispatched"])` (v0.4.0+ ব্র্যাকেট বাধ্যতামূলক) |
| PATCH পার্শিয়াল আপডেট | `'sometimes\|nullable\|string'` | `Sometimes<Option<String>>` |
| ভ্যালিডেটেড আউটপুট | `$request->validated()` (অ্যারে) | `Valid(form): Valid<StoreParcel>` (টাইপড স্ট্রাক্ট) |
| কাস্টম রুল | `implements ValidationRule` ক্লাস | `impl ValidationRule for BdPhone` |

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

## রিকোয়েস্ট ভ্যালিডেশন পাইপলাইন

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

## কখন ব্যবহার করবে, কখন করবে না

| প্যাটার্ন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `Valid<T>` এক্সট্র্যাক্টর | ৯০% সাধারণ CRUD, Inertia ফর্ম ও REST API এন্ডপয়েন্টে | যখন ভ্যালিডেশন ফেইল হলে কাস্টম HTML ফ্র্যাগমেন্ট বা ভিন্ন স্ট্যাটাস কোড পাঠাতে হবে |
| `request.validate::<T>().await` | যখন `ValidationError::Invalid(errors)` ম্যাচ করে কাস্টম রেসপন্স (যেমন HTMX ফ্র্যাগমেন্ট) দিতে চাও | সাধারণ ফর্মে অযথা বয়লারপ্লেট বাড়াতে |
| `impl ValidatesRequest` | যখন রুল বা অথরাইজেশন লগইন করা ইউজারের টিয়ার বা ডেটাবেস রেকর্ডের ওপর নির্ভর করে | সহজ স্ট্যাটিক রুলের জন্য (`#[validate(authenticated)]` যথেষ্ট) |
| `Sometimes<Option<T>>` | JSON `PATCH` বা Inertia পার্শিয়াল ফর্মে যেখানে "বাদ দেওয়া" আর "`null` পাঠানো" আলাদা | ফুল `POST` ক্রিয়েশন ফর্মে (সেখানে সাধারণ `Option<T>` যথেষ্ট) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. টাইপড ইনপুট, ট্রান্সফর্ম ও `Valid<T>` হ্যান্ডলার

**DeshCourier**-এর মার্চেন্ট ড্যাশবোর্ডে নতুন পার্সেল বুক করার ফর্ম ধরো। `#[transform(uppercase)]` দিয়ে ট্র্যাকিং কোড আর `#[transform(lowercase)]` দিয়ে ইমেইল ভ্যালিডেশনের আগেই নরমালাইজ করা যায়:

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
> Rust-এর নিজস্ব টাইপ (`u32`, `bool`, `i64`) নিজেই টাইপ-চেক করে, তাই PHP-এর মতো আলাদা করে `integer` বা `string` রুল লেখার দরকার নেই। ফর্মের প্রতিটি ফিল্ডের রুল বাম থেকে ডানে যে অর্ডারে লেখা হয়েছে, সেই অর্ডারেই চলে।

### ২. রিকোয়েস্ট-ভিত্তিক অথরাইজেশন ও ডায়নামিক রুল (`ValidatesRequest`)

ধরো DeshCourier-এ ভেরিফায়েড এন্টারপ্রাইজ মার্চেন্টরা ৩০ কেজি পর্যন্ত পার্সেল বুক করতে পারে, কিন্তু সাধারণ মার্চেন্টদের লিমিট ১০ কেজি। শুধু অ্যাক্টিভ মার্চেন্টরাই বুকিং করতে পারবে। এই ধরনের ডায়নামিক লজিকের জন্য `ValidatesRequest` ইমপ্লিমেন্ট করো:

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

`authorize` লেখা বাধ্যতামূলক, আর `rules` অপশনাল। `Valid<BookBulkParcel>` হ্যান্ডলারের আগেই দুটো চালিয়ে নেয়।

### ৩. কাস্টম রুল (`ValidationRule`) দিয়ে বাংলাদেশি মোবাইল নম্বর চেক

বিল্ট-ইন রুল যথেষ্ট না হলে `ValidationRule` ইমপ্লিমেন্ট করে সরাসরি `#[validate(...)]`-এ বসিয়ে দাও। কোথাও আলাদা করে রেজিস্টার করতে হয় না:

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

`Field`-এর ভেতর `field.get("other_field")` দিয়ে একই স্ট্রাক্টের অন্য ফিল্ড পড়া যায়, আর `field.input` দিয়ে পুরো রিকোয়েস্টের ইনপুট পড়া যায়।

### ৪. `PATCH` রিকোয়েস্টে `Sometimes<T>` এবং `Sometimes<Option<T>>`

JSON `PATCH` বা Inertia পার্শিয়াল ফর্মে ইউজার শুধু যে ফিল্ডটা বদলেছে সেটাই পাঠায়। সাধারণ `Option<String>` দিয়ে বোঝা যায় না ফিল্ডটা "পাঠানো হয়নি" নাকি "`null` পাঠানো হয়েছে (মুছে ফেলার জন্য)"। এখানে `Sometimes<T>` কাজে লাগে:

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

- ফিল্ড না পাঠালে সেটি `Sometimes::Missing` হয়, কোনো রুল চলে না (এমনকি `required`-ও না), এবং ডেটাবেসে আগের ভ্যালু অক্ষত থাকে।
- ফিল্ড পাঠালে `Sometimes::Present` হয় ও সব রুল চলে। `delivery_note: null` পাঠালে কলামটি `NULL` হয়ে যায়।

### ৫. হ্যান্ডলারে ম্যানুয়াল ভ্যালিডেশন ও কাস্টম এরর রেসপন্স

যদি `Valid<T>`-এর ডিফল্ট রিডাইরেক্ট বা 422 JSON-এর বদলে নিজে রেসপন্স বানাতে চাও, `request.validate::<T>().await` ব্যবহার করো:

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
> **v0.4.0 ও v0.6.0 ব্রেকিং চেঞ্জ (যাচাইকৃত v0.7.0):**
> 1. **v0.4.0:** `one_of`, `not_one_of`, `contains` এবং `doesnt_contain` রুলে অপশনগুলো ব্র্যাকেটে অ্যারে হিসেবে দিতে হবে, যেমন `one_of(["home", "hub_pickup"])`। পুরোনো `one_of("home", "hub_pickup")` আর কম্পাইল হয় না।
> 2. **v0.6.0:** সিঙ্গেল স্কেলার ফিল্ডে `#[validate(distinct)]` লেখা এখন কম্পাইল এরর। লিস্টের ভেতর ডুপ্লিকেট আটকাতে `Vec<T>` ফিল্ডের ওপর `#[validate(distinct(tracking_code))]` লিখতে হবে।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **কম্পাইল এরর: ইনপুট স্ট্রাক্টে অথরাইজেশন নেই:** পাবলিক ট্র্যাকিং ফর্ম হলেও `#[validate(anyone)]` লিখতে হবে, নইলে `Valid<T>` কম্পাইল হবে না।
2. **`ValidationError::Failed` ভুলে গিলে ফেলা:** ডেটাবেস ডাউন থাকার কারণে `unique(...)` রুল ফেইল করলে সেটি `Invalid` নয়, `Failed(err)` রিটার্ন করে। সবসময় `?` দিয়ে সেটি উপরের এরর হ্যান্ডলারে পাঠাও।
3. **বাল্ক লিস্ট ভ্যালিডেশনে `distinct`:** মার্চেন্ট যখন একসাথে ৫০টি পার্সেল সাবমিট করে (`items: Vec<ParcelItem>`), তখন `ParcelItem::tracking_code`-এর ওপর নয়, বরং `#[validate(distinct(tracking_code))]` দিতে হবে `items` ফিল্ডের ওপর।

> [!WARNING]
> ইমেইল বা ইউজারনেমের মতো ফিল্ডে `unique(...)` রুল দেওয়ার আগে `#[transform(lowercase)]` না দিলে PostgreSQL ও SQLite-এ `Zesan@deshcourier.bd` আর `zesan@deshcourier.bd` দুটো আলাদা স্ট্রিং হিসেবে পাস করে যাবে।

## নিজে চেষ্টা করো

**DeshCourier**-এর জন্য একটি `StoreCodSettlement` ইনপুট স্ট্রাক্ট বানাও যেখানে:
1. শুধু লগইন করা মার্চেন্টরাই সাবমিট করতে পারবে (`authenticated`)।
2. `payout_method` হবে `one_of(["bkash", "nagad", "bank"])`।
3. `bank_account_no` শুধু তখনই বাধ্যতামূলক হবে যখন `payout_method` হবে `"bank"` (`required_if`)।
4. `mobile_wallet` ফিল্ডে `BdPhone` কাস্টম রুল চলবে যখন `payout_method` `"bank"` নয়।

**সমাধানের ইঙ্গিত:** `#[validate(required_if(payout_method, "bank"))]` দাও `bank_account_no: Option<String>`-এর ওপর, আর `#[validate(required_unless(payout_method, "bank"), BdPhone)]` দাও `mobile_wallet: Option<String>`-এর ওপর।

## পরবর্তী ধাপ

ভ্যালিডেশনের পর রিকোয়েস্ট লাইফসাইকেল আরও গভীরভাবে নিয়ন্ত্রণ করতে পড়ো: [Laravel Rust-এ মিডলওয়্যার](/laravel-rust/middleware-in-laravel-rust)।

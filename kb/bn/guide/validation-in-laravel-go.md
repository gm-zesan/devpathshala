---
id: "validation-in-laravel-go"
slug: "validation-in-laravel-go"
locale: "bn"
translation_key: "validation-in-laravel-go"
title_bn: "Laravel Go-তে ভ্যালিডেশন: টাইপড স্ট্রাক্ট, Sometimes, Authorize ও ডাটাবেস রুল"
title_en: "Validation in Laravel Go: Form Requests Become Typed Structs"
summary_bn: "Laravel Go (v0.7.0)-এ Go struct দিয়ে FormRequest লেখা, rule.Field পয়েন্টার সেফটি, validation.Sometimes[T] দিয়ে PATCH আপডেট, Authorize, model.Unique/Exists এবং After হুক শেখো।"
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

# Laravel Go-তে ভ্যালিডেশন: টাইপড স্ট্রাক্ট, `Sometimes», `Authorize» ও ডাটাবেস রুল

Laravel PHP-তে আমরা `FormRequest» ক্লাসে স্ট্রিং অ্যারে দিয়ে ভ্যালিডেশন রুল লিখি (`'cod_bdt' => 'required|integer|min:0'»)। সমস্যা হলো ফিল্ডের নাম বানান ভুল করলে সেটা শুধু রানটাইমে ধরা পড়ে।

Laravel Go-তে প্রতিটি ফর্ম হলো একটি **টাইপড Go স্ট্রাক্ট**। এখানে দুটো স্তরে সুরক্ষা পাওয়া যায়: প্রথমে Go-এর টাইপ সিস্টেম ইনপুটকে সঠিক টাইপে (`int64», `date.Date», `*string») পার্স করে, আর তারপর `validation.For(f, rule.Field(&f.Field, ...))» দিয়ে রুল চেক হয়। যেহেতু ফিল্ডের পয়েন্টার (`&f.TrackingCode») পাস করা হয়, তাই ফিল্ডের নাম ভুল হলে কোড কম্পাইলই হবে না!

## কী শিখবে

- `r.Validate[StoreParcel]()» দিয়ে JSON ও HTML ফর্ম দুটোই এক স্ট্রাক্টে ভ্যালিডেট করা।
- `string» (নন-নাল), `*string» (নালেবল) এবং `validation.Sometimes[T]» (PATCH পার্শিয়াল আপডেট)-এর সঠিক পার্থক্য।
- `Authorize(r *web.Request) error» দিয়ে ভ্যালিডেশনের আগেই পারমিশন চেক করা।
- `model.Unique[T]()», `model.Exists[T]()» ও ক্রস-ফিল্ড বিজনেস লজিকের জন্য `After» হুক ব্যবহার করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| বিষয় | Laravel PHP (`FormRequest») | Laravel Go (`v0.7.0») |
| --- | --- | --- |
| রিকোয়েস্ট ক্লাস / স্ট্রাক্ট | `class StoreParcelRequest extends FormRequest» | `type StoreParcel struct { ... }» |
| রুল ডিফিনিশন | `'tracking_code' => ['required', 'max:40', 'unique:parcels']» | `rule.Field(&f.TrackingCode, rule.Required, rule.Max(40), model.Unique[models.Parcel]())» |
| হ্যান্ডলারে কল | টাইপ-হিন্টেড `StoreParcelRequest $request» | `form, err := r.Validate[StoreParcel]()» |
| অথোরাইজেশন | `public function authorize(): bool» | `func (StoreParcel) Authorize(r *web.Request) error» |
| Nullable ফিল্ড | `'note' => ['nullable', 'string']» | `Note *string `json:"note"»» |
| PATCH পার্শিয়াল আপডেট | `'service_type' => ['sometimes', 'in:standard,express']» | `ServiceType validation.Sometimes[string] `json:"service_type"»» |
| ইনপুট নরমালাইজেশন | `prepareForValidation()» | স্ট্রাক্ট ট্যাগ `transform:"lowercase,trim"» |

পাশাপাশি কোড দেখো:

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
	TrackingCode   string  `json:"tracking_code" transform:"uppercase,trim"»
	RecipientPhone string  `json:"recipient_phone" transform:"trim"»
	HubID          int64   `json:"hub_id"»
	ServiceType    string  `json:"service_type"»
	Note           *string `json:"note"»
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

## ভ্যালিডেশন পাইপলাইন (৫ ধাপের ফ্লো)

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

## কখন ব্যবহার করবে, কখন করবে না

| ফিল্ড টাইপ | কখন ব্যবহার করবে | কখন করবে না |
| --- | --- | --- |
| `string» / `int64» | POST ক্রিয়েট ফর্ম যেখানে ফিল্ডটি সবসময় থাকবে এবং নাল হতে পারবে না | PATCH এন্ডপয়েন্টে যেখানে ফিল্ডটি নাও পাঠানো হতে পারে |
| `*string» / `*int64» | ঐচ্ছিক/নালেবল ফিল্ড (যেমন ডেলিভারি `Note») | যখন `null» আর "ফিল্ড পাঠানো হয়নি"-র পার্থক্য বোঝা জরুরি |
| `validation.Sometimes[T]» | PATCH পার্শিয়াল আপডেট (শুধু যে ফিল্ড ক্লায়েন্ট পাঠিয়েছে সেটাই আপডেট হবে) | সাধারণ POST ক্রিয়েট ফর্মে (অযথা জটিলতা বাড়ায়) |
| `validation.Sometimes[*T]» | PATCH আপডেটে ফিল্ডটি বাদও দেওয়া যেতে পারে আবার `null» পাঠিয়ে ক্লিয়ারও করা যেতে পারে | সাধারণ আবশ্যিক ফিল্ডে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. হ্যান্ডলারে ভ্যালিডেশন কল করা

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

JSON/API রিকোয়েস্টে ভ্যালিডেশন ফেইল করলে `web.Fail(err)» অটোমেটিক স্ট্যান্ডার্ড Laravel `422» রেসপন্স দেয়:

```json
{
  "message": "The tracking code has already been taken.",
  "errors": {
    "tracking_code": ["The tracking code has already been taken."]
  }
}
```

### ২. `validation.Sometimes[T]» দিয়ে নিরাপদ PATCH আপডেট

DeshCourier-এ মার্চেন্ট যখন শুধু `service_type» বদলাতে চায় কিন্তু `note» হাত দিতে চায় না, তখন `Sometimes» ব্যবহার করো:

```go
type UpdateParcel struct {
	ServiceType validation.Sometimes[string]  `json:"service_type"»
	Note        validation.Sometimes[*string] `json:"note"»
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

### ৩. রিকোয়েস্ট-অ্যাওয়্যার `Rules» ও ক্রস-ফিল্ড `After» হুক

কখনো কখনো রুল ইউজারের রোলের ওপর নির্ভর করে (যেমন প্রিমিয়াম মার্চেন্ট বেশি COD লিমিট পাবে)। তখন `Rules(r *web.Request) (validation.Rules, error)» সিগনেচার ব্যবহার করো, আর জটিল ক্রস-ফিল্ড চেকের জন্য `After» হুক:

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

## প্রোডাকশন গটচা ও ডিবাগিং

1. **`v0.5.0» `Input.Mismatches(ctx)» আপডেট**: তুমি যদি ম্যানুয়ালি `validation.Input»-এর ওপর `Mismatches» কল করো, তবে `v0.5.0+»-এ কনটেক্সট পাস করা বাধ্যতামূলক: `input.Mismatches(ctx)», যাতে সঠিক ভাষায় (locale) এরর মেসেজ আসে।
2. **`v0.6.0» মাল্টিপার্ট ও আপলোড লিমিট**: `Limits.Uploads» শুধু তখনই প্রযোজ্য যখন Laravel ফর্ম হিসেবে রিকোয়েস্ট পড়ে; হ্যান্ডলার নিজে র' মাল্টিপার্ট বডি পড়লে `Limits.Body» কার্যকর হয়। আর `big.Int»/`big.Float» ফিল্ড সর্বোচ্চ ১,০০০ সিগনিফিক্যান্ট ডিজিট গ্রহণ করে।
3. **`Authorize» আগে চলে**: ইনপুট ভুল হলেও ইউজার অননুমোদিত হলে `Authorize» সাথে সাথে `403» দেবে, ফলে আনঅথরাইজড ইউজার ভ্যালিডেশন এরর দিয়ে ডাটাবেসে কোন রেকর্ড আছে কি না তা অনুমান (enumeration) করতে পারবে না।
4. **পয়েন্টার ভুলে ভ্যালু পাস করা**: `rule.Field(f.Email, ...)» লিখলে কম্পাইল হবে না; সবসময় অ্যাড্রেস `&f.Email» দিতে হবে।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ (৭ মিনিট):**
DeshCourier-এর রাইডার অ্যাসাইনমেন্টের জন্য `AssignRider» নামে একটি ভ্যালিডেশন স্ট্রাক্ট লেখো, যেখানে `RiderID int64» (`model.Exists[models.Rider]()»), `PickupDate date.Date» (বাধ্যতামূলক), আর `Authorize» শুধু `user.IsDispatcher» হলেই অনুমতি দেবে।

> [!TIP]
> **সমাধানের ইঙ্গিত:** `Authorize(r *web.Request) error»-এ `user := r.User[models.User]()» নিয়ে `return auth.Allow(user != nil && user.IsDispatcher)» রিটার্ন করো।

## পরবর্তী ধাপ

ইনপুট ভ্যালিডেট হয়ে গেলে এবার ডাটাবেস মডেল ও রিলেশনশিপের গভীরতায় যাও: [Laravel Go মডেল ও রিলেশনশিপ: Struct ট্যাগ, Eager Loading ও `v0.4.0+» Query API](/learn/laravel-go/models-and-relationships-in-laravel-go)।

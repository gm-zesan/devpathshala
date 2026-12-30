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
locale: "bn"
---

## কী শিখবে

- Laravel PHP-র Gate ও Policy ক্লাসের বদলে Laravel Go-র টাইপড `auth.Ability[T]` ফাংশন কীভাবে কাজ করে।
- `auth.Allow`, `auth.Deny`, `auth.DenyAsNotFound` এবং `auth.DenyWithStatus` দিয়ে নিখুঁত HTTP রেসপন্স দেওয়া।
- `auth.GuestAbility[T]` দিয়ে গেস্ট ইউজার সাপোর্ট এবং কম্পোজেবল `orAdmin` র‍্যাপার তৈরি।
- হ্যান্ডলারে `auth.Authorize` / `auth.Can` এবং ভ্যালিডেশন ফর্মে `Authorize(r *web.Request) error` ব্যবহার।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| কনসেপ্ট | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| পলিসি সংজ্ঞা | `ParcelPolicy` ক্লাস ও মেথড | `func UpdateParcel(p *models.Parcel) auth.Ability[models.User]` |
| অ্যাকশন অনুমোদন | `Gate::authorize('update', $parcel)` | `auth.Authorize(r, policies.UpdateParcel(&parcel))` |
| বুলিয়ান চেক | `$user->can('delete', $parcel)` | `can, err := auth.Can(r, policies.DeleteParcel(&parcel))` |
| গেস্ট অনুমোদন | `?User $user` নালেবল প্যারামিটার | `auth.GuestAbility[models.User]` (`user != nil` চেক) |
| অ্যাডমিন বাইপাস | `Policy::before()` মেথড | কম্পোজেবল র‍্যাপার ফাংশন যেমন `orAdmin(ability)` |
| 404 হিসেবে ডিনাই | `Response::denyAsNotFound()` | `auth.DenyAsNotFound()` |
| ফর্ম অথরাইজেশন | `FormRequest::authorize()` | ফর্ম স্ট্রাক্টে `Authorize(r *web.Request) error` |

## অথরাইজেশন ডিসিশন ফ্লো

```mermaid
flowchart TD
    A["Request আসে: PUT /parcels/{parcel}"] --> B["model.FromRoute দিয়ে Parcel লোড"]
    B --> C["auth.Authorize(r, policies.UpdateParcel(&parcel))"]
    C --> D{"ইউজার লগইন করা?"}
    D -->|"না (Guest)"| E{"GuestAbility?"}
    E -->|"না"| F["403 Forbidden"]
    E -->|"হ্যাঁ"| G["user=nil সহ Ability চালাও"]
    D -->|"হ্যাঁ"| H["user সহ Ability চালাও"]
    G --> I{"nil রিটার্ন?"}
    H --> I
    I -->|"হ্যাঁ"| J["হ্যান্ডলার এগিয়ে যায়"]
    I -->|"Deny / DenyAsNotFound"| K["web.Fail সঠিক HTTP স্ট্যাটাস দেয়"]
```

## কখন ব্যবহার করবে, কখন করবে না

| প্যাটার্ন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `auth.Authorize` | হ্যান্ডলার বা সার্ভিসে অ্যাকশন ব্লক করতে চাইলে | UI-তে বাটন দেখানো-লুকানোর বুলিয়ান ফ্ল্যাগ হিসেবে |
| `auth.Can` | Inertia প্রপস বা ভিউতে `canCancel` পাঠাতে চাইলে | অ্যাকশন ব্লক করার একমাত্র চেক হিসেবে (এরর হ্যান্ডলিং ভুলে যাওয়ার ঝুঁকি) |
| `auth.DenyAsNotFound()` | অন্য মার্চেন্টের প্রাইভেট পার্সেল ID-র অস্তিত্ব লুকাতে চাইলে | যেখানে ইউজারকে স্পষ্ট পারমিশন মেসেজ দেখানো দরকার |
| ফর্মের `Authorize` মেথড | একই ফর্ম একাধিক হ্যান্ডলারে ভ্যালিডেট হলে | সিম্পল GET পেজ যেখানে কোনো ইনপুট ফর্ম নেই |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. `policies` প্যাকেজে Typed Ability ফাংশন লেখা

Laravel Go-তে কোনো ম্যাজিক স্ট্রিং নেম বা Gate রেজিস্ট্রেশন নেই। প্রতিটি পলিসি হলো সাধারণ Go ফাংশন যা `auth.Ability[models.User]` রিটার্ন করে। কম্পাইলার নিজেই মডেল টাইপ ও আর্গুমেন্ট সংখ্যা চেক করে দেয়:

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
			// অন্য মার্চেন্টের পার্সেল থাকলে 404 দেখাবে, ID লিক করবে না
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

### ২. পাবলিক ট্র্যাকিং পেজের জন্য `auth.GuestAbility`

গেস্ট ইউজাররা যদি পাবলিক ট্র্যাকিং নম্বর দেখতে পারে কিন্তু প্রাইভেট নোট শুধু মালিক দেখে, তবে `auth.GuestAbility[models.User]` ব্যবহার করো:

```go
func TrackParcel(parcel *models.Parcel) auth.GuestAbility[models.User] {
	return func(_ context.Context, user *models.User) error {
		return auth.Allow(parcel.IsPublic || (user != nil && user.MerchantID == parcel.MerchantID))
	}
}
```

### ৩. হ্যান্ডলারে `auth.Authorize` ও `auth.Can` চেক করা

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

### ৪. ভ্যালিডেশন ফর্মে `Authorize` মেথড যুক্ত করা

ফর্ম স্ট্রাক্টে `Authorize(r *web.Request) error` যোগ করলে ভ্যালিডেশনের আগেই অথরাইজেশন চেক হয়ে যায়, ফলে হ্যান্ডলারে আলাদা করে `auth.Authorize` লেখার দরকার পড়ে না:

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

## প্রোডাকশন গটচা ও ডিবাগিং

- **`orAdmin` দিয়ে অডিট রুল বাইপাস হয়ে যাওয়া:** যদি ডেলিভার্ড পার্সেল অ্যাডমিনও ক্যানসেল করতে না পারে, তবে সেই পলিসিতে `orAdmin` র‍্যাপার দিয়ো না।
- **`auth.Can` এর এরর উপেক্ষা করা:** ডিনায়ালের জন্য `auth.Can` কখনো error দেয় না (`false, nil` দেয়)। error আসে শুধু DB বা অপ্রত্যাশিত ফেইলিউরে, তাই `err != nil` চেক করা জরুরি।
- **গেস্টে `user` নিল ডিরেফারেন্স:** `GuestAbility`-তে `user` `nil` হতে পারে। তাই `user != nil && ...` আগে চেক না করলে প্যানিক হবে।

> [!TIP]
> একাধিক মডেল দরকার হলে পলিসি ফাংশনে সরাসরি সব আর্গুমেন্ট পাস করো, যেমন `AssignParcel(parcel *models.Parcel, hub *models.Hub)`। টাইপ সিস্টেম নিজেই অর্ডার নিশ্চিত করবে।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `ReassignHub(parcel *models.Parcel, hub *models.Hub)` পলিসি লেখো যেখানে শুধু সক্রিয় হাব (`hub.IsActive`) হলে এবং ইউজার অ্যাডমিন বা হাব-ম্যানেজার হলেই পার্সেল ট্রান্সফার করা যাবে। অন্যথায় `auth.Deny("Target hub is inactive.")` রিটার্ন করো।

## পরবর্তী ধাপ

- পলিসি ও হ্যান্ডলারের ফিচার টেস্ট লিখতে পড়ো: [Laravel Go-তে টেস্টিং, ফ্যাক্টরি ও সিডিং](/laravel-go/testing-in-laravel-go)
- সেশন ও API টোকেন গার্ডের বিস্তারিত পড়ো: [Laravel Go-তে অথেনটিকেশন](/laravel-go/authentication-in-laravel-go)

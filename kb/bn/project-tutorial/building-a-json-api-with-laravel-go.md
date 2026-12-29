---
id: "building-a-json-api-with-laravel-go"
slug: "building-a-json-api-with-laravel-go"
locale: "bn"
translation_key: "building-a-json-api-with-laravel-go"
title_bn: "প্রজেক্ট টিউটোরিয়াল: Laravel Go দিয়ে DeshCourier Merchant JSON API তৈরি"
title_en: "Building a Production JSON API with Laravel Go: Tokens, Validation, Rate Limiting and Tests"
summary_bn: "Laravel Go (v0.7.0)-এ routes/api.go, কাস্টম APIPrefix (/api/v1), বিল্ট-ইন Personal Access Tokens, পয়েন্টার-ভিত্তিক PATCH আপডেট, টোকেন-বাকেট Rate Limiting ও সম্পূর্ণ ফিচার টেস্টসহ একটি বাস্তব Merchant Parcel JSON API বানাও।"
content_type: "project-tutorial"
track: "laravel-go"
category: "project-tutorial"
tags: ["api", "json", "tokens", "rate-limiting", "project-tutorial", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 14
prerequisites: ["routing-and-handlers-in-laravel-go", "validation-in-laravel-go", "models-and-relationships-in-laravel-go", "authentication-in-laravel-go"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Routing"
    url: "https://laravel.com/go/docs/routing"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - API Authentication"
    url: "https://laravel.com/go/docs/api-authentication"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Rate Limiting"
    url: "https://laravel.com/go/docs/rate-limiting"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Responses"
    url: "https://laravel.com/go/docs/responses"
    kind: "official-docs"
---

# প্রজেক্ট টিউটোরিয়াল: Laravel Go দিয়ে DeshCourier Merchant JSON API তৈরি

এই হ্যান্ডস-অন টিউটোরিয়ালে আমরা **DeshCourier**-এর জন্য একটি প্রোডাকশন-গ্রেড **Merchant Parcel JSON API** তৈরি করব। ই-কমার্স মার্চেন্টরা Bearer API টোকেন দিয়ে পার্সেল লিস্ট দেখতে, নতুন পার্সেল বুক করতে, পার্সিয়াল `PATCH` আপডেট করতে এবং ক্যানসেল করতে পারবে, সাথে থাকবে টোকেন-বাকেট রেট লিমিটিং আর সম্পূর্ণ ফিচার টেস্ট স্যুট!

## কী শিখবে

- `routes/web.go` বনাম স্ট্যাটলেস `routes/api.go` এবং কাস্টম `APIPrefix: "/api/v1"`।
- বিল্ট-ইন Personal Access Tokens (`m.Tokens = true`, `auth.CreateToken`) দিয়ে Bearer টোকেন অথেনটিকেশন।
- টাইপড JSON DTO রেসপন্স (PHP `JsonResource`-এর Go বিকল্প) ও পয়েন্টার ফিল্ড দিয়ে নিরাপদ `PATCH` আপডেট।
- `middleware.ThrottlePerMinute(60)` দিয়ে টোকেন-বাকেট রেট লিমিটিং (IPv6 `/64` নেটওয়ার্ক গ্রুপিংসহ)।
- `curl` স্মোক টেস্ট এবং `feature_test` অটোমেটেড টেস্টিং।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go API)

| Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- |
| `routes/api.php` | `routes/api.go` (স্ট্যাটলেস, সব এরর অটো JSON) |
| Laravel Sanctum | বিল্ট-ইন `m.Tokens = true` + `auth.CreateToken` |
| `JsonResource` | `ParcelResource` struct + `web.JSON(dto)` |
| `response()->json($d, 201)` | `web.JSON(dto).WithStatus(http.StatusCreated)` |
| `response()->noContent()` | `web.NoContent()` (`204`) |
| `middleware('throttle:60,1')` | `.Middleware(middleware.ThrottlePerMinute(60))` |

পাশাপাশি রিসোর্স রেসপন্স দেখো:

```php
// Laravel PHP
return response()->json(new ParcelResource($parcel), 201);
```

```go
// Laravel Go (v0.7.0)
return web.JSON(toParcelDTO(parcel)).WithStatus(http.StatusCreated)
```

## API রিকোয়েস্ট লাইফসাইকেল (Mermaid)

```mermaid
flowchart LR
    C[Merchant App / curl] --> CORS[CORS Middleware]
    CORS --> TH[ThrottlePerMinute 60: Token Bucket]
    TH -->|Quota OK| AU[auth.Authenticate: Bearer Token]
    TH -->|Limit Exceeded| R429[429 JSON Too Many Requests]
    AU -->|Valid Token| H[Handler: r.Validate + DB]
    AU -->|Invalid| R401[401 JSON Unauthenticated]
    H --> RES[200 / 201 / 204 Typed JSON DTO]
```

## কখন ব্যবহার করবে, কখন করবে না

| মানদণ্ড | Laravel PHP API | Laravel Go API (`v0.7.0`) | Laravel Rust API (`v0.7.0`) |
| --- | --- | --- | --- |
| টিম অনবোর্ডিং স্পিড | সবচেয়ে সহজ | খুব দ্রুত (Go শেখা সহজ) | তুলনামূলক কঠিন (Borrow checker) |
| হাই-কনকারেন্সি API থ্রুপুট | Octane লাগবে | **ন্যাটিভ গো-রুটিন**, কম RAM, ফাস্ট JSON | সর্বোচ্চ স্পিড ও সর্বনিম্ন RAM |
| বিল্ট-ইন Sanctum-স্টাইল টোকেন | আলাদা প্যাকেজ লাগে | ফ্রেমওয়ার্কে বিল্ট-ইন | ফ্রেমওয়ার্কে বিল্ট-ইন |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. এন্ডপয়েন্ট ডিজাইন

| মেথড ও পাথ | কাজ | রেসপন্স |
| --- | --- | --- |
| `POST /api/v1/tokens` | ইমেইল/পাসওয়ার্ড দিয়ে API টোকেন নেওয়া | `201` JSON টোকেন |
| `GET /api/v1/parcels` | মার্চেন্টের পার্সেল তালিকা | `200` JSON অ্যারে |
| `POST /api/v1/parcels` | নতুন পার্সেল বুকিং | `201` JSON DTO |
| `PATCH /api/v1/parcels/{parcel}` | পার্সিয়াল আপডেট (ঠিকানা বা COD) | `200` JSON DTO |
| `DELETE /api/v1/parcels/{parcel}` | পার্সেল ক্যানসেল | `204 No Content` |

### ২. `bootstrap/app.go`-এ API প্রিফিক্স ও টোকেন চালু করা

```go
// bootstrap/app.go
Routes: laravel.Routes{
	Web:       routes.Web,
	API:       routes.API,
	APIPrefix: "/api/v1",
},
Middleware: func(m *laravel.Middleware, cfg *config.Config) {
	m.Tokens = true
	m.TokenPrefix = "dsh_"
},
```

> [!NOTE]
> `APIPrefix` যদি `/api` ছাড়া অন্য কিছু দাও (যেমন `/v1`), তবে CORS মিডলওয়্যারের `Paths`-এও সেটি যোগ করতে হবে। `/api/v1` যেহেতু `/api` দিয়ে শুরু, তাই ডিফল্ট CORS কাজ করবে।

### ৩. DTO ও হ্যান্ডলার তৈরি (Create, Partial PATCH, Delete)

`PATCH` রিকোয়েস্টে কোনো ফিল্ড না পাঠালে সেটি যেন শূন্য বা ফাঁকা স্ট্রিং দিয়ে ওভাররাইট না হয়, সেজন্য পয়েন্টার ফিল্ড (`*string`, `*int64`) ব্যবহার করো:

```go
// handlers/api/parcels/parcels.go
package parcels

import (
	"net/http"

	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type ParcelDTO struct {
	ID             int64  `json:"id"`
	TrackingCode   string `json:"tracking_code"`
	RecipientPhone string `json:"recipient_phone"`
	Address        string `json:"address"`
	CodAmount      int64  `json:"cod_amount"`
	Status         string `json:"status"`
}

type StoreParcel struct {
	RecipientPhone string `json:"recipient_phone"`
	Address        string `json:"address"`
	CodAmount      int64  `json:"cod_amount"`
}

func (f *StoreParcel) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.RecipientPhone, rule.Required, rule.Min(11), rule.Max(14)),
		rule.Field(&f.Address, rule.Required, rule.Max(255)),
		rule.Field(&f.CodAmount, rule.Min(0)),
	)
}

func Store(r *web.Request) *web.Response {
	user := r.User[models.User]()
	form, err := r.Validate[StoreParcel]()
	if err != nil {
		return web.Fail(err) // routes/api.go অটোমেটিক 422 JSON রিটার্ন করে!
	}

	parcel := models.Parcel{
		UserID:         user.ID,
		RecipientPhone: form.RecipientPhone,
		Address:        form.Address,
		CodAmount:      form.CodAmount,
		Status:         "pending",
	}
	if err := model.Create(r, &parcel); err != nil {
		return web.Fail(err)
	}

	return web.JSON(toDTO(parcel)).WithStatus(http.StatusCreated)
}

type UpdateParcel struct {
	Address   *string `json:"address"`
	CodAmount *int64  `json:"cod_amount"`
}

func (f *UpdateParcel) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Address, rule.Optional, rule.Max(255)),
		rule.Field(&f.CodAmount, rule.Optional, rule.Min(0)),
	)
}

func Update(r *web.Request) *web.Response {
	user := r.User[models.User]()
	parcel, err := model.FromRoute[models.Parcel](r)
	if err != nil {
		return web.Fail(err)
	}
	if parcel.UserID != user.ID {
		return web.Forbidden()
	}

	form, err := r.Validate[UpdateParcel]()
	if err != nil {
		return web.Fail(err)
	}

	if form.Address != nil {
		parcel.Address = *form.Address
	}
	if form.CodAmount != nil {
		parcel.CodAmount = *form.CodAmount
	}

	if err := model.Save(r, &parcel); err != nil {
		return web.Fail(err)
	}

	return web.JSON(toDTO(parcel))
}

func Destroy(r *web.Request) *web.Response {
	user := r.User[models.User]()
	parcel, err := model.FromRoute[models.Parcel](r)
	if err != nil {
		return web.Fail(err)
	}
	if parcel.UserID != user.ID {
		return web.Forbidden()
	}

	if err := model.Delete(r, &parcel); err != nil {
		return web.Fail(err)
	}

	return web.NoContent()
}

func toDTO(p models.Parcel) ParcelDTO {
	return ParcelDTO{
		ID:             p.ID,
		TrackingCode:   p.TrackingCode,
		RecipientPhone: p.RecipientPhone,
		Address:        p.Address,
		CodAmount:      p.CodAmount,
		Status:         p.Status,
	}
}
```

### ৪. `routes/api.go`-এ রাউট ও টোকেন-বাকেট রেট লিমিটিং

```go
// routes/api.go
package routes

import (
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"

	"app/handlers/api/parcels"
	"app/handlers/api/tokens"
)

func API(route *routing.Router, cfg *config.Config) {
	route.Post("/tokens", tokens.Store) // auth.Attempt নিজেই v0.6.0-এ ৫/মিনিট থ্রটল করে!

	route.Group(func(route *routing.Router) {
		route.Get("/parcels", parcels.Index)
		route.Post("/parcels", parcels.Store)
		route.Patch("/parcels/{parcel}", parcels.Update)
		route.Delete("/parcels/{parcel}", parcels.Destroy)
	}).Middleware(
		auth.Authenticate{},
		middleware.ThrottlePerMinute(60),
	)
}
```

### ৫. `curl` দিয়ে লাইভ টেস্ট

```bash
# ১. Bearer টোকেন নাও
TOKEN=$(curl -s -X POST http://127.0.0.1:8000/api/v1/tokens   -H "Content-Type: application/json"   -d '{"email":"merchant@deshcourier.com","password":"secret","device":"pos"}' | jq -r .token)

# ২. পার্সেল তৈরি করো
curl -s -X POST http://127.0.0.1:8000/api/v1/parcels   -H "Authorization: Bearer $TOKEN"   -H "Content-Type: application/json"   -d '{"recipient_phone":"01711000000","address":"Dhanmondi 27, Dhaka","cod_amount":1250}'
```

### ৬. ফিচার টেস্ট স্যুট

```go
package feature_test

import (
	"testing"

	"app/database/factories"
	"app/tests"
)

func TestMerchantCanCreateAndPatchParcelViaAPI(t *testing.T) {
	client := tests.New(t)
	merchant := client.Create(factories.User)

	res := client.ActingAs(&merchant).PostJSON("/api/v1/parcels", map[string]any{
		"recipient_phone": "01711000000",
		"address":         "Mirpur 10, Dhaka",
		"cod_amount":      950,
	})
	res.AssertCreated()

	// অনুমোদনহীন ইউজার ৪0১ পাবে
	client.GetJSON("/api/v1/parcels").AssertUnauthorized()
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

1. **প্রোডাকশনে `memory` ক্যাশ দিয়ে Rate Limiting কাজ করবে না:** `middleware.ThrottlePerMinute` ডিফল্ট ক্যাশ স্টোরে কাউন্ট রাখে। প্রোডাকশনে অবশ্যই `CACHE_STORE=database` বা `redis` দাও।
2. **v0.5.0+ IPv6 `/64` গ্রুপিং:** গেস্ট রেট লিমিট ও লগইন থ্রটলিং IPv6-এর পুরো `/64` সাবনেট একসাথে গণনা করে; কাস্টম কী বানাতে `r.IPNetwork()` ব্যবহার করো।
3. **v0.7.0 `numeric.Decimal` তুলনা:** COD অ্যামাউন্টে `numeric.Decimal` ব্যবহার করলে কখনো `==` দিয়ে তুলনা করবে না, সবসময় `a.Equal(b)` ব্যবহার করবে!
4. **ডাইরেক্ট মডেল JSON রিটার্ন করা:** মডেলের `PasswordHash` বা ইন্টারনাল ফিল্ড ফাঁস এড়াতে সবসময় আলাদা `ParcelDTO` স্ট্রাক্ট রিটার্ন করো।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ:** `POST /api/v1/parcels` রুটে `auth.WithScopes("parcels:write")` স্কোপ চেক যোগ করো এবং একটি টেস্ট লেখো যাতে রিড-অনলি টোকেন `403 Forbidden` পায়।

> **হিন্ট:** টোকেন তৈরির সময় `auth.CreateToken(r, user, "readonly", auth.WithScopes("parcels:read"))` দাও এবং হ্যান্ডলার/মিডলওয়্যারে স্কোপ যাচাই করো।

## পরবর্তী ধাপ

এবার আমাদের দ্বিতীয় হ্যান্ডস-অন প্রজেক্ট বানাই: সেশন-ফ্রি হাই-স্পিড **SMS Tracking Shortlink Service** (`r.Background` ক্লিক কাউন্টারসহ): [Build a URL Shortener with Laravel Go](/tracks/laravel-go/build-a-url-shortener-with-laravel-go)।

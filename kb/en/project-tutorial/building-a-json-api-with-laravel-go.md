---
id: "building-a-json-api-with-laravel-go"
slug: "building-a-json-api-with-laravel-go"
locale: "en"
translation_key: "building-a-json-api-with-laravel-go"
title_bn: "প্রজেক্ট টিউটোরিয়াল: Laravel Go দিয়ে DeshCourier Merchant JSON API তৈরি"
title_en: "Building a Production JSON API with Laravel Go: Tokens, Validation, Rate Limiting and Tests"
summary_bn: "Laravel Go (v0.7.0)-এ routes/api.go, কাস্টম APIPrefix (/api/v1), বিল্ট-ইন Personal Access Tokens, পয়েন্টার-ভিত্তিক PATCH আপডেট, টোকেন-বাকেট Rate Limiting ও সম্পূর্ণ ফিচার টেস্টসহ একটি বাস্তব Merchant Parcel JSON API বানাও।"
summary_en: "Build a production-ready Merchant Parcel JSON API in Laravel Go (v0.7.0) featuring routes/api.go, custom APIPrefix (/api/v1), built-in Personal Access Tokens, pointer-based PATCH updates, token-bucket rate limiting, and a full feature test suite."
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

# Building a Production JSON API with Laravel Go: Tokens, Validation, Rate Limiting and Tests

In this hands-on tutorial, we will build a production-grade **Merchant Parcel JSON API** for **DeshCourier**. E-commerce merchants will be able to list parcels, book new ones, perform partial `PATCH` updates, and cancel parcels using Bearer API tokens. We will also implement token-bucket rate limiting and a complete feature test suite.

## What You Will Learn

- The difference between `routes/web.go` and stateless `routes/api.go`, and how to configure a custom `APIPrefix: "/api/v1"`.
- Bearer token authentication using built-in Personal Access Tokens (`m.Tokens = true`, `auth.CreateToken`).
- Typed JSON DTO responses (the Go equivalent of PHP `JsonResource`) and using pointer fields for safe `PATCH` updates.
- Token-bucket rate limiting using `middleware.ThrottlePerMinute(60)` (including IPv6 `/64` network grouping).
- `curl` smoke testing and automated `feature_test` suites.

## Quick Comparison (Laravel PHP vs. Laravel Go API)

| Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- |
| `routes/api.php` | `routes/api.go` (stateless, automatic JSON errors) |
| Laravel Sanctum | Built-in `m.Tokens = true` + `auth.CreateToken` |
| `JsonResource` | `ParcelResource` struct + `web.JSON(dto)` |
| `response()->json($d, 201)` | `web.JSON(dto).WithStatus(http.StatusCreated)` |
| `response()->noContent()` | `web.NoContent()` (`204`) |
| `middleware('throttle:60,1')` | `.Middleware(middleware.ThrottlePerMinute(60))` |

Compare the resource responses:

```php
// Laravel PHP
return response()->json(new ParcelResource($parcel), 201);
```

```go
// Laravel Go (v0.7.0)
return web.JSON(toParcelDTO(parcel)).WithStatus(http.StatusCreated)
```

## API Request Lifecycle (Mermaid)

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

## When to Use Which

| Criteria | Laravel PHP API | Laravel Go API (`v0.7.0`) | Laravel Rust API (`v0.7.0`) |
| --- | --- | --- | --- |
| Team Onboarding Speed | Easiest | Very fast (Go is easy to learn) | Relatively hard (Borrow checker) |
| High-Concurrency Throughput | Requires Octane | **Native Goroutines**, low RAM, fast JSON | Maximum speed & lowest RAM |
| Built-in Sanctum-style Tokens | Requires package | Built-in to framework | Built-in to framework |

## Step-by-Step Implementation

### 1. Endpoint Design

| Method & Path | Action | Response |
| --- | --- | --- |
| `POST /api/v1/tokens` | Exchange email/password for API token | `201` JSON token |
| `GET /api/v1/parcels` | List merchant parcels | `200` JSON array |
| `POST /api/v1/parcels` | Book a new parcel | `201` JSON DTO |
| `PATCH /api/v1/parcels/{parcel}` | Partial update (address or COD) | `200` JSON DTO |
| `DELETE /api/v1/parcels/{parcel}` | Cancel parcel | `204 No Content` |

### 2. Enabling API Prefix and Tokens in `bootstrap/app.go`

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
> If you set an `APIPrefix` other than `/api` (e.g., `/v1`), you must add it to the CORS middleware `Paths` configuration. Since `/api/v1` starts with `/api`, the default CORS settings will work automatically.

### 3. Creating DTOs and Handlers (Create, Partial PATCH, Delete)

Use pointer fields (`*string`, `*int64`) in your `PATCH` request DTOs to ensure that missing fields are not overwritten with zero values or empty strings:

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
		return web.Fail(err) // routes/api.go automatically returns 422 JSON!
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

### 4. Defining Routes and Rate Limiting in `routes/api.go`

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
	route.Post("/tokens", tokens.Store) // auth.Attempt throttles to 5/min by default in v0.6.0+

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

### 5. Live Testing with `curl`

```bash
# 1. Get Bearer Token
TOKEN=$(curl -s -X POST http://127.0.0.1:8000/api/v1/tokens   -H "Content-Type: application/json"   -d '{"email":"merchant@deshcourier.com","password":"secret","device":"pos"}' | jq -r .token)

# 2. Create a Parcel
curl -s -X POST http://127.0.0.1:8000/api/v1/parcels   -H "Authorization: Bearer $TOKEN"   -H "Content-Type: application/json"   -d '{"recipient_phone":"01711000000","address":"Dhanmondi 27, Dhaka","cod_amount":1250}'
```

### 6. Feature Test Suite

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

	// Unauthenticated users receive 401
	client.GetJSON("/api/v1/parcels").AssertUnauthorized()
}
```

## Production Gotchas and Debugging

1. **Rate Limiting with `memory` cache:** `middleware.ThrottlePerMinute` uses the default cache store. In production, ensure you set `CACHE_STORE=database` or `redis`.
2. **v0.5.0+ IPv6 `/64` grouping:** Guest rate limiting and login throttling group by the entire `/64` subnet. Use `r.IPNetwork()` if you need to define custom keys.
3. **v0.7.0 `numeric.Decimal` comparison:** Never use `==` to compare `numeric.Decimal` types (like COD amounts); always use `a.Equal(b)`.
4. **Returning Models directly:** Always return a dedicated `ParcelDTO` struct to prevent leaking `PasswordHash` or other internal fields.

## Try It Yourself

**Mini Challenge:** Add `auth.WithScopes("parcels:write")` scope checking to the `POST /api/v1/parcels` route and write a test case to ensure that read-only tokens receive a `403 Forbidden` response.

> **Hint:** When creating the token, use `auth.CreateToken(r, user, "readonly", auth.WithScopes("parcels:read"))` and verify the scopes in your handler or middleware.

## Next Steps

Now, let's build our second hands-on project: a session-free, high-speed **SMS Tracking Shortlink Service** (including `r.Background` click counters): [Build a URL Shortener with Laravel Go](/tracks/laravel-go/build-a-url-shortener-with-laravel-go).

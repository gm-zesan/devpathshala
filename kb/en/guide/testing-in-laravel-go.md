---
id: "testing-in-laravel-go"
slug: "testing-in-laravel-go"
translation_key: "testing-in-laravel-go"
title_bn: "Laravel Go-তে টেস্টিং, ফ্যাক্টরি ও সিডিং: laraveltest, RefreshDatabase, JSON Assertions ও Fakes"
title_en: "Testing, Factories and Seeding in Laravel Go: laraveltest, RefreshDatabase, JSON Assertions and Fakes"
summary_bn: "Laravel Go (v0.7.0)-এ tests.New(t), laraveltest.RefreshDatabase, client.ActingAs, AssertJSONPath, factory.New দিয়ে মডেল ফ্যাক্টরি ও স্টেট এবং laravel.Seeder দিয়ে ডেটাবেস সিডিং শেখো।"
content_type: "guide"
track: "laravel-go"
category: "testing"
tags: ["testing", "factories", "seeding", "laraveltest", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["routing-and-handlers-in-laravel-go", "models-and-relationships-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Testing"
    url: "https://laravel.com/go/docs/testing"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Factories"
    url: "https://laravel.com/go/docs/factories"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Seeding"
    url: "https://laravel.com/go/docs/seeding"
    kind: "official-docs"
locale: "en"
summary_en: "Master testing, factories, and database seeding in Laravel Go (v0.7.0) with tests.New(t), laraveltest.RefreshDatabase, client.ActingAs, JSON path assertions, factory.New states, and idempotent laravel.Seeder."
---

## What You Will Learn

- Running isolated application and database instances per test with `tests.New(t)` and `laraveltest.RefreshDatabase`.
- Writing API feature tests with `client.ActingAs`, `GetJSON`, `PostJSON`, `AssertJSON`, `AssertJSONPath`, and `AssertJSONCount`.
- Building type-safe model factories, parent relations (`.For(Merchant)`), and states with `factory.New`.
- Writing idempotent database seeders with `laravel.Seeder` and `laravel db:seed`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Task | Laravel PHP (Pest/PHPUnit) | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Run tests | `php artisan test` | `go test ./...` |
| Test client | `$this->get('/...')` | `client := tests.New(t)` + `client.Get("/...")` |
| Reset DB | `use RefreshDatabase;` | `laraveltest.RefreshDatabase` option |
| Authenticate user | `$this->actingAs($user)` | `client.ActingAs(&user)` |
| Create via factory | `Parcel::factory()->for($m)->create()` | `client.Create(factories.Parcel.For(m))` |
| JSON path check | `->assertJsonPath('data.0.code', ...)` | `.AssertJSONPath("data.0.code", ...)` |
| Run seeders | `php artisan db:seed` | `laravel db:seed` |

## Feature Test Execution Flow

```mermaid
flowchart LR
    A["go test ./..."] --> B["tests.New(t) boots isolated app"]
    B --> C["RefreshDatabase: clean DB state"]
    C --> D["client.Create(factories.Parcel) inserts fixture"]
    D --> E["client.ActingAs(&user).PostJSON(...)"]
    E --> F["AssertCreated + AssertJSONPath"]
    F --> G["Automatic test cleanup"]
```

## When to Use, When to Avoid

| Test Style | When to Use | When to Avoid |
| --- | --- | --- |
| Plain Go unit tests | Pure delivery fee or COD commission math | Verifying HTTP routing, middleware, or DB queries |
| `tests.New(t)` feature tests | End-to-end routes, validation, authorization, and DB flows | Trivial pure functions where app boot adds unnecessary overhead |
| `factory.New` + states | Generating realistic fixtures in tests and local seeders | Production reference tables (use `InsertOrIgnore` seeders instead) |

## Step-by-Step Implementation

### 1. Configuring `tests/tests.go` Bootstrap

New Laravel Go apps configure `tests.New(t)` with fast, isolated drivers (`memory` cache/session, `log` mail, `sync` queue, `BCRYPT_ROUNDS=4`) so tests stay fast and never touch external services:

```go
package tests

import (
	"testing"

	"go.laravel.com/laraveltest"

	"app/bootstrap"
)

func New(t testing.TB, with ...laraveltest.Option) *laraveltest.Client {
	with = append([]laraveltest.Option{
		laraveltest.Env(map[string]string{
			"APP_ENV":              "testing",
			"APP_DEBUG":            "true",
			"BCRYPT_ROUNDS":        "4",
			"BROADCAST_CONNECTION": "discard",
			"CACHE_STORE":          "memory",
			"MAIL_MAILER":          "log",
			"OTEL_SDK_DISABLED":    "true",
			"QUEUE_CONNECTION":     "sync",
			"SESSION_DRIVER":       "memory",
		}),
		laraveltest.RefreshDatabase,
	}, with...)

	return laraveltest.New(t, bootstrap.Options(), with...)
}
```

### 2. Typed Factories and States for DeshCourier

Define factories in `database/factories/` using `factory.New`. Chaining `.For(Merchant)` auto-creates the parent record, and states are ordinary Go functions:

```go
// database/factories/parcel.go
package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var Merchant = factory.New(func(fake *factory.Faker) models.Merchant {
	return models.Merchant{
		Name:  fake.Name(),
		Email: fake.Unique().Email(),
	}
})

var Parcel = factory.New(func(fake *factory.Faker) models.Parcel {
	return models.Parcel{
		TrackingCode: "DC-" + fake.Unique().String(),
		Status:       "pending",
	}
}).For(Merchant)

// Delivered state marks the parcel as delivered
func Delivered(_ *factory.Faker, parcel *models.Parcel) {
	parcel.Status = "delivered"
}
```

### 3. Feature Tests and JSON Assertions

```go
package feature_test

import (
	"testing"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestMerchantListsOwnParcels(t *testing.T) {
	client := tests.New(t)

	user := client.Create(factories.User, func(u *models.User) {
		u.Email = "merchant@deshcourier.com"
	})
	client.CreateMany(2, factories.Parcel.For(user))

	client.ActingAs(&user).
		GetJSON("/api/parcels").
		AssertOK().
		AssertJSONCount("data", 2).
		AssertJSONPath("data.0.status", "pending").
		AssertJSONMissingPath("data.0.internal_secret")
}
```

### 4. Writing Idempotent Database Seeders

Register seeders in `database/seeders/` using `laravel.Seeder`. Using `InsertOrIgnore` keeps reference tables safe when `laravel db:seed` is run more than once:

```go
// database/seeders/seeders.go
package seeders

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/db"
)

var All = []laravel.Seeder{
	{Name: "hubs", Run: hubs},
}

func hubs(ctx context.Context) error {
	_, err := db.Table("hubs").InsertOrIgnore(ctx,
		db.Values{"code": "DHK-01", "name": "Dhaka Central Hub"},
		db.Values{"code": "CTG-01", "name": "Chattogram Hub"},
		db.Values{"code": "SYL-01", "name": "Sylhet Hub"},
	)
	return err
}
```

## Production Gotchas and Debugging

- **High `BCRYPT_ROUNDS` in tests:** Leaving default bcrypt rounds makes every `factories.User` call burn 100ms+. Keep `BCRYPT_ROUNDS=4` in `tests.New`.
- **Partial matching in `AssertJSON`:** `AssertJSON` checks only the keys you specify and ignores extra keys. Use `AssertJSONMissingPath` to verify sensitive fields are never leaked.
- **Demo data in production seeders:** Separate demo user seeders from production reference seeders so demo credentials never land in production.

> [!TIP]
> Never use `time.Sleep` to test TTLs or scheduled logic; advance the test clock instantly with `client.Travel(2 * time.Hour)`.

## Hands-On Mini Challenge

Write a feature test for DeshCourier's `POST /api/parcels` endpoint: authenticate a user with `ActingAs`, submit a parcel via `PostJSON`, assert `AssertCreated()` and `AssertJSONPath("data.status", "pending")`, and add a second test confirming guests get 401.

## Next Steps

- Learn how errors, structured logs, and traces work together: [Error Handling, Logging and Tracing in Laravel Go](/laravel-go/error-handling-logging-and-tracing-in-laravel-go)
- Go deeper into database queries and pagination: [Database, Query Builder, Pagination and Schema in Laravel Go](/laravel-go/database-queries-pagination-and-schema-in-laravel-go)
